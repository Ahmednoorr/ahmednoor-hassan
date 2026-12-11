"""
islands.py -- the ISLAND MODEL: several populations evolving side by side, in parallel.

DEFINITIONS:
    Island     = one separate population of poems with its own theme (winter, spring, summer, autumn).
    Parallel   = running several islands at the same time, each on its own CPU core.
    Migration  = every few generations, each island sends copies of its best poems
                 to the next island in a ring:  winter -> spring -> summer -> autumn -> winter
    Epoch      = the stretch of generations between two migrations.

HOW THE PARALLEL PART WORKS:
    1. The main program hands every island to a "pool" of worker processes (one per core).
    2. Each worker evolves its island for one epoch (see evolve_island in haiku_ga.py).
    3. The workers hand the islands back; the main program does the migration.
    4. Repeat until we reach the total number of generations.

    We use processes (multiprocessing), not threads, because Python's GIL
    (Global Interpreter Lock) only lets one thread run Python code at a time.
"""

import random
import time
from multiprocessing import Pool

from haiku_ga import random_haiku, fitness, best_of, haiku_to_text
from vocab import THEMES, THEME, POS


def migrate(populations, themes, n_migrants):
    """Ring migration: island i sends copies of its best poems to island i+1,
    which replaces its worst poems with them."""
    if n_migrants == 0:
        return populations
    # find everyone's best poems FIRST, so an island doesn't pass along a poem it just received
    outgoing = []
    for pop, theme in zip(populations, themes):
        ranked = sorted(pop, key=lambda h: fitness(h, theme), reverse=True)
        outgoing.append([[list(line) for line in h] for h in ranked[:n_migrants]])

    n = len(populations)
    for i in range(n):
        receiver = (i + 1) % n
        theme = themes[receiver]
        pop = sorted(populations[receiver], key=lambda h: fitness(h, theme), reverse=True)
        populations[receiver] = pop[:-n_migrants] + outgoing[i]
    return populations


def run_islands(n_islands=4, pop_size=100, generations=200,
                migration_interval=20, n_migrants=2, n_cores=4, seed=0):
    """
    Run the whole island model and return the results.
    migration_interval=None means islands NEVER swap poems.
    """
    rng = random.Random(seed)
    themes = [THEMES[i % len(THEMES)] for i in range(n_islands)]
    populations = [[random_haiku(rng) for _ in range(pop_size)] for _ in range(n_islands)]
    histories = [[] for _ in range(n_islands)]

    epoch = migration_interval or generations       # no migration = one long epoch
    start = time.perf_counter()

    pool = Pool(n_cores) if n_cores > 1 else None
    gens_done = 0
    while gens_done < generations:
        steps = min(epoch, generations - gens_done)
        jobs = [(populations[i], themes[i], steps, rng.randrange(10**9)) for i in range(n_islands)]

        if pool:
            results = pool.map(evolve_island_wrapper, jobs)    # <-- islands run in PARALLEL
        else:
            results = [evolve_island_wrapper(j) for j in jobs]  # <-- one at a time (1 core)

        for i, (pop, hist) in enumerate(results):
            populations[i] = pop
            histories[i].extend(hist)
        gens_done += steps

        if migration_interval and gens_done < generations:
            populations = migrate(populations, themes, n_migrants)

    if pool:
        pool.close()
        pool.join()
    elapsed = time.perf_counter() - start

    bests = [best_of(p, t) for p, t in zip(populations, themes)]
    return {
        "themes": themes,
        "populations": populations,
        "bests": bests,
        "best_fitness": [fitness(b, t) for b, t in zip(bests, themes)],
        "histories": histories,
        "seconds": elapsed,
    }


def evolve_island_wrapper(args):
    # imported here so worker processes can find it
    from haiku_ga import evolve_island
    return evolve_island(args)


# ------------------------------------------------------------------
# Ways to measure "do the islands all sound the same?"
# ------------------------------------------------------------------
def content_words(population, top=10, theme=None):
    """The set of describing/thing/action words used by an island's top poems."""
    if theme:
        population = sorted(population, key=lambda h: fitness(h, theme), reverse=True)
    words = set()
    for h in population[:top]:
        words |= {w for line in h for w in line if POS[w] in ("ADJ", "NOUN", "VERB")}
    return words


def similarity_between_islands(result):
    """Average Jaccard similarity between islands' vocabularies.
    Jaccard similarity = (words two islands share) / (all words either one uses).
    0 = completely different words, 1 = exactly the same words."""
    sets = [content_words(p, theme=t) for p, t in zip(result["populations"], result["themes"])]
    sims = []
    for i in range(len(sets)):
        for j in range(i + 1, len(sets)):
            union = sets[i] | sets[j]
            sims.append(len(sets[i] & sets[j]) / len(union) if union else 0)
    return sum(sims) / len(sims)


def theme_purity(result):
    """Of the themed words in each island's top poems, what fraction match that island's own theme?
    1.0 = winter island only uses winter words; lower = borrowed words from other islands."""
    scores = []
    for pop, theme in zip(result["populations"], result["themes"]):
        themed = [w for w in content_words(pop, theme=theme) if THEME[w] != "general"]
        if themed:
            scores.append(sum(THEME[w] == theme for w in themed) / len(themed))
    return sum(scores) / len(scores) if scores else 0


if __name__ == "__main__":
    res = run_islands(n_islands=4, migration_interval=20, n_cores=2, seed=7)
    for theme, poem, fit in zip(res["themes"], res["bests"], res["best_fitness"]):
        print(f"=== {theme} island (fitness {fit:.2f}) ===")
        print(haiku_to_text(poem), "\n")
    print(f"time: {res['seconds']:.2f}s | similarity: {similarity_between_islands(res):.2f}"
          f" | theme purity: {theme_purity(res):.2f}")
