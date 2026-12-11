# Ahmednoor Hassan · Portfolio

*DCS 340 Evolutionary Computing · Project III (Choose Your Own Adventure) · Bates College*

**▶ Live site:** https://ahmednoorr.github.io

I'm a poet and a programmer. I write about perspective, **witness** and the impermanence of things, and I perform spoken word as an [ambassador for The Telling Room](https://www.tellingroom.org/ambassadors) in Portland, Maine. This repository holds my portfolio website and my DCS projects. The featured project asks one question:

> Can **evolution**, with nothing but a score, write poems that follow real poetic rules and still make sense? And when the same score reads **my** poems, what does it see?

---

## Contents
1. [The storyline: how this project evolved](#1-the-storyline-how-this-project-evolved)
2. [Tutorial: try it in five minutes](#2-tutorial-try-it-in-five-minutes)
3. [How it works](#3-how-it-works)
4. [What I found](#4-what-i-found)
5. [All my projects](#5-all-my-projects)
6. [Poetry and my chapbook](#6-poetry-and-my-chapbook)
7. [What's in this repository](#7-whats-in-this-repository)
8. [References, packages and resources](#8-references-packages-and-resources)
   - [Me, the class, and the code: connecting ideas](#me-the-class-and-the-code-connecting-ideas)
9. [Reflection: who I am as a learner](#9-reflection-who-i-am-as-a-learner)
10. [GenAI disclosure](#10-genai-disclosure)

---

## 1. The storyline: how this project evolved

| When | What happened |
|---|---|
| **Project I** | I compared five search methods on a bumpy 3D landscape (random search, bisection, hill climbing, random restarts, simulated annealing) and watched hill climbing get stuck on small hills. |
| **Project II** | I split a genetic algorithm across processors (manager & workers, islands, a cellular grid) to solve the 8-Queens puzzle. |
| **Dec 2 · proposal** | Could the same tools write poetry? A haiku has rules a computer can check (5-7-5), so it was my first target. I built a Python version with four **season islands** on separate CPU cores. |
| **Dec 3 · show and tell** | I presented the haiku lab and parallel results, then added sonnet and limerick labs. |
| **Professor feedback** | More words (now **500 per form**), themes for every form, poems built from **my own writing**, tests on my own poems, and a famous example for each form. This became the Random poem lab, the scorecard and the form detective. |
| **Making it make sense** | Early random poems hit the top score while reading as nonsense. I taught the program grammar learned from my own poems (spaCy part-of-speech tags, subject–verb agreement). I did the same for the Blackout lab after its first version scored 1.00 with lines like “think i haggle”. |
| **Dec 9 · grammar from the tree** | I read every result line by line. Blackout now **repairs grammar while it evolves** using spaCy's dependency tree (which word hangs on which), and Random poem keeps each *who + does* exactly as I wrote it and only accepts endings the verb can take. I ran each poem 30 times and chose a checked gallery of ten blackouts. |
| **Me vs. machine** | One judge scores my poems and the machine's, and readers vote. The judge usually prefers the machine; readers don't. |

## 2. Tutorial: try it in five minutes

Open the live site → **Projects** → **Evolving Poems**. It opens like a paper: title, abstract and key numbers, then a jump bar to every lab and section (Gallery, Findings, Storyline, References). It ends with **Your turn**, an *interactive evolution* lab where you are the fitness function: click words in my poems that stay with you (sorted into themes, images and describing words), and evolution grows four different forms around them: a haiku, a limerick, free verse that rhymes ABAB, and a cento made of my own lines. Choose one, keep the lines you love, evolve again, and save your poem as a card.

1. **Haiku:** pick a season and press **Evolve**. Generation 0 is random words; watch the score bars fill as it becomes a 5-7-5 poem.
2. **Sonnet / Limerick:** pick a theme. The sonnet looks for ABAB CDCD EFEF GG; the limerick for AABBA and its bouncy 8-8-5-5-8 rhythm.
3. **Random poem:** press **Evolve**, then **click any word to keep it** (it turns gold) and press **Evolve again**. Kept words stay; everything else evolves around them.
4. **Blackout:** choose one of my 10 poems. Evolution decides which words to black out so the words left over read as a new poem.
5. **Me vs. machine:** choose my poem, let the machine write against it, compare the judge's scores, then cast your vote.
6. **My poems, tested:** press **Run the tests** to see how the judge reads each of my poems and which form it guesses.
7. **Your turn:** click words in my poems that stay with you, pick one of four forms grown from them, keep lines, and evolve again. You are the fitness function.

**Run the Python version yourself:**
```bash
cd haiku-ga
pip install pronouncing matplotlib
python haiku_ga.py        # one island
python experiments.py     # all experiments → figures/ and results/
```

## 3. How it works

Every lab uses the **same** genetic algorithm (`GA`, Part 1 of `poetry-lab.js`). Only three things change per lab: what a random poem looks like, how it's scored, and how it mutates.

| EC idea | Plain-English meaning | In my code |
|---|---|---|
| Individual / genome | one guess | a poem: lines of words (Blackout: one bit per word) |
| Population | all guesses at once | 16–100 poems |
| Fitness | a score from 0 to 1 | each lab's `score()` |
| Selection | choosing parents | tournament: pick 3 at random, the best is a parent |
| Crossover | mixing two parents | each line comes from one parent or the other |
| Mutation | a small random change | swap a word for one of the same part of speech, rhyme-seeking swaps, flip bits |
| Elitism | never lose the best | the best 2 poems are copied unchanged |

| Lab | What it rewards |
|---|---|
| Haiku | 5-7-5 syllables · grammar · season words · no repeats |
| Sonnet | 10 syllables · rhyme scheme · makes sense · theme · no repeats |
| Limerick | 8-8-5-5-8 · AABBA · makes sense · theme · no repeats |
| Random poem | 35% fresh rhyme · 20% comprehension · 15% fit (agreement + an ending the verb can take) · 10% length · 20% new |
| Your turn | **you** choose (interactive evolution). The computer grows a haiku, limerick and ABAB free verse from your words plus each lab's 500-word vocabulary, and a cento from my lines; it only keeps lines grammatical and works your words in |
| Blackout | 50% full sentences (subject + real verb, one connected piece, no run-ons, nothing dangling) · 20% shape & arc · 15% real erasure · 15% meaning words |

**Novelty search (every lab).** A strong fitness function has only a few best poems, so the same settings used to give the same poem every run. Each lab now keeps an archive of your finished poems, and a new meter, *new vs. your last runs*, rewards a poem for sharing less than half its words with them (fitness = 85% the lab's score + 15% novelty). Blackout also erases a different 14-line page of a long poem each run, and in Random poem the rhyme pattern is re-chosen around the phrases you keep, so kept endings can still rhyme.

**Grammar repair (Blackout).** Every word of my poems carries its spaCy grammar role and the word it hangs on. After each mutation, a line is repaired: keep a word → keep the word it hangs on ("the" keeps "teapot", "teapot" keeps "shattered") and the parts it can't live without (subject, object, "to" in "to recall", "does" in "does not know"). Words never move, so a blackout always reads in my poem's original order.

**Endings that fit (Random poem).** A verb only gets an ending of a kind it took in my writing: an object ("sold *lies*"), a to-phrase ("began *to take shape*"), a describing word ("tasted *wrong*"), a clause ("wonder *what I was grieving*") or a place/time phrase.

**Techniques I added, and why:** partial credit for grammar (so evolution can climb step by step), seeding with sentence shapes, same-part-of-speech mutation, rhyme-seeking mutation, everyday rhymes earn less than fresh ones, and click-to-keep locks so a reader can steer evolution.

## 4. What I found

- **Syllables and rhyme are easy for evolution; meaning is hard.** Every lab reaches perfect lengths and rhyme schemes quickly. Grammar only improved when I changed how it was scored.
- **A perfect score can still be nonsense.** Twice (Random poem and Blackout) the program reached 1.00 with lines that made no sense. Each time the fix was a stricter definition of a sentence. Before: *think i haggle / it was nothing / figs rests* (1.00). After: *The man holds a fig / We locked eyes for a second / Two lives that should never meet / I walked away* (1.00).
- **The form detective recognized all 10 of my poems:** the repeated end words of my ghazal, the woven lines of the pantoum “Sigil”, the single rhyme of “Unbroken”, the refrain of “Dear Mama”, and the couplets of “Wanting”.
- **Ten checked blackouts.** I ran Blackout 30 times on each poem and read every result; the site's Gallery shows one per poem.
- **Python island model (500 words per season):** 2 cores ran **1.27×** faster than one (3.64 s → 2.88 s), not 2×, because of the serial migration step (Amdahl's law). Asking for 4 cores gave 1.37×, because the test computer only has 2. Migration did not raise quality (final fitness 0.976–0.980), but heavy migration blended the seasons: theme purity fell from **0.90 to 0.74**, and the islands' word lists became about **17× more similar** (Jaccard 0.006 → 0.103).

**Limitations:** it checks grammar patterns, not meaning; it counts syllables but not stress; rhymes are exact dictionary matches, so it can't hear slant rhyme.

## 5. All my projects

| Project | Course | Where |
|---|---|---|
| **Project I: Searching a 3D Landscape** (random search, bisection, hill climbing, restarts, simulated annealing) | DCS 340 | [`Python tests`](Python%20tests) |
| **Project II: Parallel Evolutionary Algorithms** on 8-Queens | DCS 340 | [`parallel-evolutionary-algorithms/`](parallel-evolutionary-algorithms) |
| **Project III: Evolving Poems** (this project) | DCS 340 | `index.html`, [`portfolio-site/`](portfolio-site), [`haiku-ga/`](haiku-ga) |
| **Desire from Freedom** (my chapbook, 7 poems) | poetry | [`Desire_from_Freedom.pdf`](Desire_from_Freedom.pdf) · also on the site's Poetry page |
| **Ranked-Choice Voting** | DCS 109 | [`Ahmed_dcs109_final_rcv.ipynb`](Ahmed_dcs109_final_rcv.ipynb) |

## 6. Poetry and my chapbook

The Poetry page explains nine poetic forms with a famous example of each, the two poets who inspire me (Ladan Osman, *The Kitchen-Dweller's Testimony*; John Murillo, *Kontemporary Amerikan Poetry*), and my chapbook **Desire from Freedom** (seven poems, readable on the site; [PDF](Desire_from_Freedom.pdf)).

## 7. What's in this repository

| Path | What it is |
|---|---|
| **`index.html`** | My whole website in one file. Pages: Home · Projects · Poetry · About, plus Evolving Poems and 8-Queens. Search for **PART 1** to find the shared genetic algorithm. |
| `Desire_from_Freedom.pdf` | My chapbook |
| `portfolio-site/` | The same site in separate, readable files: `poetry-lab.js` (all evolutionary code, in 11 commented parts), `words.js`, `my-poems.js`, `style.css`, and the Python scripts that build the word lists (`build_words.py`, `build_poem_data.py`) |
| `haiku-ga/` | The Python parallel island model, experiments, graphs and results (own README) |
| `parallel-evolutionary-algorithms/` | Project II notebooks |
| `Python tests` | Project I |
| `Ahmed_dcs109_final_rcv.ipynb` | DCS 109 final project |

## 8. References, packages and resources

**Packages and data**
- [CMU Pronouncing Dictionary](http://www.speech.cs.cmu.edu/cgi-bin/cmudict): syllables and rhymes
- [pronouncing](https://pronouncing.readthedocs.io/): Python interface to the CMU dictionary
- [wordfreq](https://pypi.org/project/wordfreq/): how common a word is
- [spaCy](https://spacy.io/usage/linguistic-features#pos-tagging) (`en_core_web_sm`): part-of-speech tags for my poems
- [multiprocessing](https://docs.python.org/3/library/multiprocessing.html), [matplotlib](https://matplotlib.org/)

**Ideas and math**
- [Genetic algorithm](https://en.wikipedia.org/wiki/Genetic_algorithm), [tournament selection](https://en.wikipedia.org/wiki/Tournament_selection)
- [Amdahl's law](https://en.wikipedia.org/wiki/Amdahl%27s_law), [Jaccard similarity](https://en.wikipedia.org/wiki/Jaccard_index)
- [Erasure (blackout) poetry](https://en.wikipedia.org/wiki/Erasure_poetry), [poets.org glossary of forms](https://poets.org/glossary)

**Class resources and further study**
- DCS 340 lectures, class discussions and notebooks on genetic algorithms, selection and parallel computing
- My Project I (hill climbing, simulated annealing) and Project II (islands, manager & workers, cellular grid), which this project builds on
- A. E. Eiben & J. E. Smith, *Introduction to Evolutionary Computing* (Springer)
- [Advanced NLP with spaCy](https://course.spacy.io/) (free course): part-of-speech tags and dependency trees

**Poets**
- Ladan Osman, *The Kitchen-Dweller's Testimony* (2015)
- John Murillo, *Kontemporary Amerikan Poetry* (2017)

### Me, the class, and the code: connecting ideas

This project is a conversation between what we did in class, what I tried in my notebooks, and what I built. Each row is one idea traced through all three.

| Idea from class | Where I tried it first | Where it shows up in Project III | What I learned |
|---|---|---|---|
| **A population beats a single climber** | Project I: hill climbing got stuck on small hills; random restarts and simulated annealing helped (`Python tests`) | Every lab keeps a population and uses tournament selection (k = 3), so weaker poems still sometimes become parents (`poetry-lab.js`, Part 1) | A population is how evolution avoids getting stuck on the first decent poem |
| **The genome is a design choice** | Project II: an 8-Queens board as a list of positions (`parallel-evolutionary-algorithms/`) | A poem is a list of lines, so crossover swaps whole lines; Blackout uses a binary genome, one bit per word (Parts 1 and 8) | The genome decides what "a small change" means. Swapping whole lines keeps poems readable |
| **Fitness is where your values live** | Project II: 28 non-attacking pairs = perfect | Syllables, rhyme, grammar, theme, and after the "think i haggle" failure, full sentences (Findings 01) | The algorithm did exactly what I asked. When the poems were nonsense, the fitness function was what needed fixing |
| **Constraints: penalize or repair** | 8-Queens: boards that break a rule score lower | Blackout *repairs* grammar after every mutation using spaCy's dependency tree (Part 8) | Penalties alone still scored 1.00 on nonsense; repairing the genome worked |
| **Islands and migration** | Notebook 02: islands kept diversity 0.27 vs 0.17; no migration solved 16-Queens 6/6 | Four season islands in `haiku-ga/`; heavy migration dropped theme purity 0.90 → 0.74 | The same trade-off, but in words: too much sharing and winter starts saying "crocus" |
| **Amdahl's Law** | Notebook 01 (F2): solving for how much of the program is parallel | 1.27× faster on 2 cores, not 2× | The serial migration step caps the speedup |
| **Keeping different solutions alive** | Notebook 03: one grid held 11 different 8-Queens solutions | "Your turn" offers four different forms, not four copies of the best poem | Variety is what gives a person a real choice |
| **Diversity vs. convergence** | Notebook 02: too much migration made every island the same | Labs gave the same poem every run, so I added **novelty search**: an archive of past poems, and credit for being different | Fitness alone converges; you have to ask for difference on purpose |
| **Who is the fitness function?** | Every lab in class used a formula | "Your turn" is **interactive evolution**: the reader chooses, keeps lines, and evolves again | A score can measure shape; only a reader can decide what a poem means |

Each Project II notebook now ends with a **Connection to Project III** cell that points back here.

## 9. Reflection: who I am as a learner


This is probably the most unique project I've ever done. When I wrote the proposal I honestly wasn't sure a computer could write a poem at all, let alone one I'd want to read. The idea came from putting two parts of my life in the same room: the poetry I've been writing and performing for years, and the evolutionary algorithms we'd been building all semester. I used my own poems as the examples and the inspiration, so every time the program got something wrong, it was getting *me* wrong. That made me care about fixing it.

I learn by building something and watching it break. The first versions scored a perfect 1.00 on lines like "think i haggle," and figuring out why taught me more about grammar, and about my own writing, than a definition ever could. Writing a fitness function forced me to say out loud what I actually value in a poem. The biggest lesson: a score is not the same as quality. The judge can count rhymes; it can't feel a line.

I wanted this to be educational and fun: something a classmate could open, press Evolve, and learn from while they play. This class taught me a lot about different ways to connect ideas: a hill climber getting stuck in Project I, islands trading answers in Project II, and a grammar tree from linguistics fixing a blackout poem in Project III. Moving forward, I want to use that in more of my work: take something I love and something I'm learning, and see what happens when they meet.

## 10. GenAI disclosure

I used Claude, an AI assistant made by Anthropic, all through this project, and it helped a lot. It wrote much of the code and built the website itself: the JavaScript labs, the page design, and the Python scripts that turn my poems into data.

It was never "type one prompt and get a project." We spent days trying different prompts, debugging, and making everything fit and connect: labs that scored a perfect 1.00 on nonsense, rhymes that didn't rhyme, a GitHub upload that only showed raw code, poems that lost their stanza breaks. I tested every version, read what it wrote, said what was wrong, and decided what to change.

The poetry genetic algorithm was my idea. The poems are mine: the ten in the labs and the seven in *Desire from Freedom* are the examples, the data and the inspiration for the whole thing. I chose the forms, the themes, and what a good poem should score for.
