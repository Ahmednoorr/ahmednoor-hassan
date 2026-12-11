"""
haiku_ga.py -- a genetic algorithm (GA) that evolves haiku on ONE island.

THE BIG IDEA (evolution in 6 steps):
    1. Start with a POPULATION of random poems.
    2. Give each poem a FITNESS score (how good is it?).
    3. SELECT good poems to be parents.
    4. CROSSOVER: mix two parents to make a child poem.
    5. MUTATION: make a small random change to the child.
    6. The children become the next GENERATION. Repeat!

HOW A POEM IS STORED (its "genome"):
    A haiku is a list of 3 lines, and each line is a list of words:
        [["the", "cold", "moon"], ["snow", "falls", "softly", "on", "the", "pine"], [...]]
"""

import random
from vocab import WORD_LIST, SYLLABLES, POS, THEME, GOOD_PAIRS, GOOD_STARTS, GOOD_ENDS

TARGET = [5, 7, 5]          # syllables we want in line 1, 2, 3

# Fitness weights: how much each part of the score matters (they add up to 1.0)
W_SYLLABLES = 0.4
W_GRAMMAR = 0.3
W_THEME = 0.15
W_VARIETY = 0.15


# ------------------------------------------------------------------
# STEP 1: random poems
# ------------------------------------------------------------------
def random_line(rng):
    """A line of 2-5 completely random words."""
    return [rng.choice(WORD_LIST) for _ in range(rng.randint(2, 5))]


def random_haiku(rng):
    return [random_line(rng) for _ in range(3)]


def haiku_to_text(haiku):
    """Turn the list-of-lists into a readable poem."""
    return "\n".join(" ".join(line) for line in haiku)


# ------------------------------------------------------------------
# STEP 2: fitness (score from 0.0 = awful to 1.0 = perfect)
# ------------------------------------------------------------------
def syllable_score(haiku):
    """1.0 if the poem is exactly 5-7-5. Loses 0.1 for every syllable it is off by."""
    error = 0
    for line, target in zip(haiku, TARGET):
        count = sum(SYLLABLES[w] for w in line)
        error += abs(count - target)
    return max(0.0, 1.0 - error / 10)


def grammar_score(haiku):
    """Fraction of 'checks' passed: good word pairs, good line starts, good line endings."""
    passed, total = 0, 0
    for line in haiku:
        if not line:
            continue
        # does the line start and end with a sensible kind of word?
        passed += POS[line[0]] in GOOD_STARTS
        passed += POS[line[-1]] in GOOD_ENDS
        total += 2
        # does each neighbouring pair make sense? ("cold snow" yes, "the the" no)
        for a, b in zip(line, line[1:]):
            passed += (POS[a], POS[b]) in GOOD_PAIRS
            total += 1
    return passed / total if total else 0.0


def theme_score(haiku, theme):
    """How 'on theme' the poem is. Theme words = 1 point, general words = 0.5, other themes = 0."""
    content = [w for line in haiku for w in line if POS[w] in ("ADJ", "NOUN", "VERB")]
    if not content:
        return 0.0
    points = 0.0
    for w in content:
        if THEME[w] == theme:
            points += 1.0
        elif THEME[w] == "general":
            points += 0.5
    return points / len(content)


def variety_score(haiku):
    """Fraction of words that are not repeats. Stops poems like 'snow snow snow'.
    Little words (the, a, in, on...) are allowed to repeat."""
    words = [w for line in haiku for w in line if POS[w] in ("ADJ", "NOUN", "VERB", "ADV")]
    return len(set(words)) / len(words) if words else 0.0


def fitness(haiku, theme):
    """Total score = weighted mix of the four scores above."""
    return (W_SYLLABLES * syllable_score(haiku)
            + W_GRAMMAR * grammar_score(haiku)
            + W_THEME * theme_score(haiku, theme)
            + W_VARIETY * variety_score(haiku))


# ------------------------------------------------------------------
# STEP 3: selection (tournament)
# ------------------------------------------------------------------
def tournament_select(population, scores, rng, k=3):
    """Pick k random poems; the one with the best score wins and becomes a parent."""
    contestants = rng.sample(range(len(population)), k)
    winner = max(contestants, key=lambda i: scores[i])
    return population[winner]


# ------------------------------------------------------------------
# STEP 4: crossover
# ------------------------------------------------------------------
def crossover(parent_a, parent_b, rng):
    """For each of the 3 lines, flip a coin: take that line from parent A or parent B."""
    return [list(rng.choice([la, lb])) for la, lb in zip(parent_a, parent_b)]


# ------------------------------------------------------------------
# STEP 5: mutation
# ------------------------------------------------------------------
def mutate(haiku, rng, rate=0.3):
    """Each line has a `rate` chance of one small random change: swap, add, or remove a word."""
    new = [list(line) for line in haiku]
    for line in new:
        if rng.random() < rate:
            action = rng.choice(["replace", "insert", "delete"])
            if action == "replace" and line:
                line[rng.randrange(len(line))] = rng.choice(WORD_LIST)
            elif action == "insert" and len(line) < 7:
                line.insert(rng.randrange(len(line) + 1), rng.choice(WORD_LIST))
            elif action == "delete" and len(line) > 1:
                line.pop(rng.randrange(len(line)))
    return new


# ------------------------------------------------------------------
# STEP 6: one generation -> the next
# ------------------------------------------------------------------
def next_generation(population, theme, rng, elite=2):
    scores = [fitness(h, theme) for h in population]
    # ELITISM: the best `elite` poems are copied over unchanged, so we never lose our best work
    ranked = sorted(range(len(population)), key=lambda i: scores[i], reverse=True)
    new_pop = [population[i] for i in ranked[:elite]]
    while len(new_pop) < len(population):
        mom = tournament_select(population, scores, rng)
        dad = tournament_select(population, scores, rng)
        child = mutate(crossover(mom, dad, rng), rng)
        new_pop.append(child)
    return new_pop


def best_of(population, theme):
    return max(population, key=lambda h: fitness(h, theme))


def evolve_island(args):
    """
    Evolve ONE island for some generations. This is the function each CPU core runs.
    args = (population, theme, n_generations, seed)
    Returns the new population and the best fitness after every generation.
    """
    population, theme, n_generations, seed = args
    rng = random.Random(seed)       # each island gets its own random number generator
    history = []
    for _ in range(n_generations):
        population = next_generation(population, theme, rng)
        history.append(fitness(best_of(population, theme), theme))
    return population, history


# ------------------------------------------------------------------
# Run this file by itself to watch ONE island evolve:  python haiku_ga.py
# ------------------------------------------------------------------
if __name__ == "__main__":
    rng = random.Random(1)
    theme = "winter"
    pop = [random_haiku(rng) for _ in range(100)]
    for gen in range(201):
        if gen % 50 == 0:
            b = best_of(pop, theme)
            print(f"--- generation {gen}  (fitness {fitness(b, theme):.2f}) ---")
            print(haiku_to_text(b), "\n")
        pop = next_generation(pop, theme, rng)
