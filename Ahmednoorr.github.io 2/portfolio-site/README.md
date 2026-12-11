# portfolio-site · the website's source files

The live site is one file, [`../index.html`](../index.html). This folder holds the same code split into readable pieces, plus the scripts that turn my poems into data. Start with the [main README](../README.md) for the storyline, tutorial and results.

| File | What it is |
|---|---|
| `poetry-lab.js` | **All the evolutionary code**, in 11 commented parts. Part 1 is the shared genetic algorithm (tournament selection, line crossover, mutation, elitism). Parts 3–5 are the haiku, sonnet and limerick labs, Part 7 the Random poem lab, Part 8 Blackout, Part 9 the judge and form detective, Part 10 the page and **novelty search**, and Part 11 **Your turn** (interactive evolution). |
| `my_poems.txt` | My ten poems: the data and the inspiration for the labs |
| `build_poem_data.py` | Reads my poems with spaCy (part-of-speech tags, grammar roles, sentence parts, word kinds) and writes `my-poems.js` |
| `my-poems.js` | The output of `build_poem_data.py` |
| `build_words.py` | Builds the 500-word vocabularies for haiku, sonnet and limerick (syllables and rhymes from the CMU Pronouncing Dictionary) and writes `words.js` |
| `words.js` | The output of `build_words.py` |
| `style.css` | The site's colors, type and layout (light and dark) |

**Rebuild the data:**
```bash
pip install spacy pronouncing wordfreq
python -m spacy download en_core_web_sm
python build_words.py        # -> words.js
python build_poem_data.py    # -> my-poems.js
```
