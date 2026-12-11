# Evolving Haiku with a Parallel Genetic Algorithm 🌸

*DCS 340 – Project III (Choose Your Own Adventure)*

This project uses **evolution** to write poetry. The program starts with random piles of words and,
generation after generation, "breeds" them into **haiku**: three-line poems with **5, 7 and 5 syllables**.
To make it faster and more interesting, the poems live on four separate **islands**, one for each season (winter,
spring, summer, autumn). Each island runs on its own CPU core, and every so often the islands swap their best poems.

```
generation 0  (fitness 0.82)     generation 150  (fitness 0.99)
pale clear fence glimmers   →     frigid cabin blinks
frozen tumbles wide foggy         icy firewood crackles
now alone ripples                 candle through snowman
```

---

## Key words (quick definitions)

| Word | Plain-English meaning |
|---|---|
| **Genetic algorithm (GA)** | A program that solves problems the way evolution does: make many guesses, keep the better ones, mix and tweak them, repeat. |
| **Individual / genome** | One guess. Here it is one haiku, stored as 3 lists of words. |
| **Population** | All the guesses alive at one time (40–150 poems per island). |
| **Generation** | One round of score → select → breed. |
| **Fitness** | A score from 0 to 1 for how good a poem is. |
| **Selection** | Picking which poems get to be parents (better poems are more likely). |
| **Crossover** | Making a child by mixing two parents (here: each line comes from one parent or the other). |
| **Mutation** | A small random change to a child (swap, add or remove one word). |
| **Elitism** | Copying the best 2 poems into the next generation unchanged, so the best work is never lost. |
| **Island model** | Splitting the population into separate groups that evolve on their own. |
| **Migration** | Islands sending copies of their best poems to each other. |
| **Parallel computing** | Running several pieces of work at the same time on different CPU cores. |
| **Speedup** | Time on 1 core ÷ time on N cores. "2x" means twice as fast. |

---

## How it fits the evolutionary computing model

| EC step | What it means in this project | Where in the code |
|---|---|---|
| Representation | A haiku = `[[words line 1], [words line 2], [words line 3]]` | `haiku_ga.py` |
| Initial population | Each line gets 2–5 random words from a 500-word vocabulary | `random_haiku()` |
| Fitness | `0.4 × syllables + 0.3 × grammar + 0.15 × theme + 0.15 × variety` | `fitness()` |
| Selection | **Tournament**: pick 3 random poems, the best one becomes a parent | `tournament_select()` |
| Crossover | For each line, flip a coin: take it from parent A or parent B | `crossover()` |
| Mutation | 30% chance per line to replace, insert or delete one word | `mutate()` |
| Survival | Elitism (top 2 kept) + children fill the rest | `next_generation()` |
| Parallelism | 4–8 islands evolve at the same time with `multiprocessing.Pool` | `islands.py` |
| Migration | Ring: winter → spring → summer → autumn → winter; migrants replace the worst poems | `migrate()` |

### The fitness function, piece by piece

1. **Syllable score**: starts at 1.0 and loses 0.1 for every syllable a line is off from 5-7-5.
2. **Grammar score**: what fraction of word pairs "make sense" (e.g. adjective → noun = *cold snow* ✅,
   determiner → verb = *the falls* ❌), and whether lines start and end with sensible words.
3. **Theme score**: words from the island's theme earn 1 point, general words 0.5, other themes 0.
4. **Variety score**: penalizes repeating words (*snow snow snow*).

Every word's syllable count, part of speech and theme are written by hand in `vocab.py`.

---

## Files

| File | What it does |
|---|---|
| `vocab.py` | The word list: syllables, part of speech, theme for every word |
| `haiku_ga.py` | The genetic algorithm for **one** island. Run it alone to watch a poem evolve |
| `islands.py` | The **parallel island model** and migration, plus the "do they sound the same?" measures |
| `experiments.py` | Runs both research questions and draws every graph |
| `results/` | Numbers (`.csv`) and the evolved poems (`favorite_poems.txt`) |
| `figures/` | Graphs |

### Run it yourself

```bash
pip install matplotlib
python haiku_ga.py      # watch one island evolve (about 1 second)
python islands.py       # four themed islands in parallel
python experiments.py   # both experiments + graphs (about 1–2 minutes)
```

---

## Question 1: How much faster is it with more cores?

**Setup:** the total work stays the same (8 islands × 150 poems × 200 generations). Only the number of cores changes. Each test was run 3 times and averaged.

![speedup](figures/speedup.png)

| Cores | Time (s) | Speedup |
|---|---|---|
| 1 | 3.64 | 1.00x |
| 2 | 2.88 | 1.27x |
| 4 | 2.66 | 1.37x |

**What it means:**
- Going from 1 to 2 cores made it **1.27x faster**. That's good, but short of the perfect 2x, because
  some work can't happen in parallel. The main program still has to send islands to the workers,
  collect them back and do the migration one step at a time. (This is **Amdahl's law**: the part that can't run in parallel limits the total speedup.)
- Asking for 4 cores gave **no extra speed** because the test computer only *has* 2 cores.
  The extra workers just take turns. *Run `experiments.py` on a computer with more cores to see the curve keep climbing.*

## Question 2: Does swapping poems make them better, or make them all the same?

**Setup:** 4 islands × 40 poems × 150 generations, 10 random runs per setting.

Two measures of "sounding the same":
- **Theme purity**: of the themed words an island uses, the fraction that match its *own* theme (1.0 = the winter island only uses winter words).
- **Similarity between islands**: Jaccard similarity of the islands' word sets = shared words ÷ all words (0 = no overlap).

### 2a. Swapping more often

![fitness over time](figures/fitness_over_time.png)
![frequency](figures/migration_frequency.png)

Swapping often made poems improve **a little faster at the start**: at generation 20, swapping every generation
was at 0.92 versus 0.91 for never swapping. By the end, every setting landed between **0.976 and 0.980**, so the
differences are about the size of the run-to-run noise. (In an earlier run with fewer words, swapping every generation
finished slightly *lowest*, a sign of **premature convergence**, when everyone chases the same poems. With 500 words
that effect disappeared, so I can't claim it.)

### 2b. Swapping more poems at a time

![size](figures/migration_size.png)

| Poems swapped each generation | Fitness | Theme purity | Similarity between islands |
|---|---|---|---|
| 0 | 0.975 | 0.90 | 0.006 |
| 2 | 0.977 | 0.89 | 0.051 |
| 5 | 0.974 | 0.85 | 0.078 |
| 10 | 0.972 | 0.74 | 0.103 |
| 20 | 0.976 | 0.78 | 0.103 |

**What it means:**
- **Migration did not make the poems better.** Quality stayed at about 0.98 no matter what.
- **Heavy migration DID make islands sound more alike.** Swapping 10 of 40 poems every generation cut
  theme purity from 0.90 to 0.74 and made the islands' vocabularies about 17x more similar.
- **Why?** The theme score acts like an immune system. A summer poem that lands on the winter island scores
  badly there, so it usually dies out. Only a flood of migrants can overpower that.
- **Something the numbers miss:** the islands also copied each other's *sentence shapes*. With migration every generation,
  winter and summer both opened on the same verb (*glassy cabin **cools*** / *salty hammock **cools***), and with migration every
  5 generations three islands wrote the same second-line shape, *"\_\_\_ \_\_\_ with \_\_\_"* (*frozen snowman with snowdrift*,
  *blooming petal with lilac*, *rocky temple with ocean*). The words stayed in season, but the structure spread.

---

## Favorite poems the program wrote

> **winter**: frigid cabin blinks / icy firewood crackles / candle through snowman

> **spring**: this magnolia buds / blooming petal with lilac / each sudden thaw blooms

> **summer**: wild cicada swims / rocky temple with ocean / sunny hammock burns

> **autumn**: crimson lantern bows / above gentle september / crisp foggy raven

> **spring, with a borrowed word** (migration every 20 generations): magnolia opens / crocus among stream *freezes* / sudden wide iris

More in [`results/favorite_poems.txt`](results/favorite_poems.txt).

---

## Limitations and next steps

- The "makes sense" score only checks **grammar patterns**, not meaning. *"candle through snowman"* passes.
  A next step is to score word pairs using a real poetry collection (bigram counts).
- The word list has 500 words. Their syllables come from the CMU Pronouncing Dictionary (via the `pronouncing` library), but
  each word's part of speech and season were chosen by hand, which limits how big the list can grow.
- The fitness gets close to 1.0 quickly, so it's hard to see migration help. A harder fitness function or a bigger vocabulary
  might show a clearer benefit.
- The speedup test should be re-run on a machine with 4–8 cores.

## GenAI disclosure

*(Fill in honestly. For example: "I used Claude to help plan the project structure and draft a reference
implementation. I then read, ran, and modified every file, and I can explain each function.")*
