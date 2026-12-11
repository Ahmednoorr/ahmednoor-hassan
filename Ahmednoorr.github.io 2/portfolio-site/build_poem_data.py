"""
build_poem_data.py -- turns my poems (my_poems.txt) into my-poems.js for the website.

For every word in my poems it looks up:
  * syllables     (CMU Pronouncing Dictionary; a simple vowel-counting rule for words it doesn't know)
  * rhyme sound   (the sounds from the last stressed vowel to the end: "power" -> "AW1 ER0")
  * its PART OF SPEECH in that line (noun, verb, ...), using the spaCy language library, which reads
    the whole line so "falls" in "the gavel falls" is tagged as a verb. Used for COMPREHENSION scoring.
  * how common the word is, as a "Zipf" score from the wordfreq library:
        7 = extremely common ("the"),  5 = everyday ("night", "day"),  3 = uncommon ("transcend")
    The random poem generator uses this to prefer rhymes that are NOT everyday basic words.

Run:  python build_poem_data.py   ->  writes my-poems.js
"""

import json
import re
import pronouncing
import spacy

nlp = spacy.load("en_core_web_sm")   # pip install spacy && python -m spacy download en_core_web_sm
from wordfreq import zipf_frequency


def fallback_syllables(word):
    """Count groups of vowels: a rough rule for words the dictionary doesn't know."""
    groups = re.findall(r"[aeiouy]+", word)
    n = len(groups)
    if word.endswith("e") and n > 1 and not word.endswith(("le", "ee")):
        n -= 1
    return max(1, n)


def word_info(word):
    phones = pronouncing.phones_for_word(word)
    if phones:
        return [pronouncing.syllable_count(phones[0]), pronouncing.rhyming_part(phones[0]),
                round(zipf_frequency(word, "en"), 1)]
    # Unknown word: guess syllables; use its last letters as a stand-in rhyme sound.
    m = re.search(r"[aeiouy]+[^aeiouy]*$", word)
    return [fallback_syllables(word), "~" + (m.group(0) if m else word), round(zipf_frequency(word, "en"), 1)]


WORD = re.compile(r"[a-z0-9]+(?:'[a-z]+)?")


def tokens(line):
    """Split a line into lowercase words, keeping apostrophes (don't, i'll)."""
    return WORD.findall(line.lower().replace("\u2019", "'"))


def tagged(line):
    """[[word, part of speech, detailed tag], ...] for one line. spaCy reads the whole line for context,
    so "falls" in "the gavel falls" is tagged VERB."""
    clean = line.replace("\u2019", "'")
    doc = nlp(clean)
    words = list(WORD.finditer(clean.lower()))
    # which word each spaCy token belongs to ("it's" = "it" + "'s" are both inside the word "it's")
    wid = {t.i: next((k for k, m in enumerate(words) if m.start() <= t.idx < m.end()), None) for t in doc}
    out = []
    for k, m in enumerate(words):
        inside = [t for t in doc if wid[t.i] == k]
        # the word's main token: the one whose head is outside the word ("'s" in "it's", "did" in "didn't")
        tok = next((t for t in inside if wid.get(t.head.i) != k or t.head.i == t.i), inside[0] if inside else None)
        has_subj = int(any(t.dep_.startswith("nsubj") and t is not tok for t in inside) or (tok is not None and tok.dep_.startswith("nsubj")))
        # word, part of speech, detailed tag (NN, VBZ...), grammar role (nsubj, dobj...), HEAD word index (-1 = main word)
        h = -1
        if tok is not None and tok.head.i != tok.i and wid.get(tok.head.i) is not None and wid[tok.head.i] != k:
            h = wid[tok.head.i]
        out.append([m.group(0), tok.pos_ if tok else "X", tok.tag_ if tok else "X", tok.dep_ if tok else "X", h,
                    1 if (tok is not None and not tok.dep_.startswith("nsubj") and has_subj) else 0])   # 6th: subject hidden inside ("it's")
    return out


# ----------------------------------------------------------------------------------------------
# SENTENCE PARTS for the random poem lab. spaCy finds each line's main verb and the pieces attached
# to it, so every line splits into:   WHO ("the hungry")  +  DOES ("starve")  +  WHAT/WHERE ("in despair")
# The random poem lab builds new lines by mixing these parts from different lines of my poems.
# AGREEMENT: "3s" = he/she/it-type subject or verb ("the gavel falls"); "pl" = the other kind ("they fall");
# "any" = fits both (past tense: "fell").
# ----------------------------------------------------------------------------------------------
SUBJ_DEPS = {"nsubj", "nsubjpass", "expl"}
VERB_DEPS = {"aux", "auxpass", "neg", "prt"}
COMP_DEPS = {"dobj", "prep", "advmod", "attr", "acomp", "xcomp", "ccomp", "advcl", "npadvmod", "dative", "oprd", "agent"}
THIRD_SING = {"he", "she", "it", "this", "that", "one", "everything", "everyone", "nothing", "who"}


def span_part_d(doc, tokens):
    """words, parts of speech (NOUN, ADJ...) and detailed tags (NN, NNS, JJ...) of a piece of a line"""
    toks = sorted(tokens, key=lambda t: t.i)
    words, tags, dtags = [], [], []
    for t in toks:
        w = t.text.lower().replace("\u2019", "'")
        if words and (w == "n't" or w.startswith("'")):      # glue "do" + "n't" back into "don't"
            words[-1] += w
            continue
        if WORD.fullmatch(w):
            words.append(w); tags.append(t.pos_); dtags.append(t.tag_)
    return words, tags, dtags


def span_part(doc, tokens):
    w, t, _ = span_part_d(doc, tokens)
    return w, t


INTRANSITIVE = {"come", "hangs", "falls", "fall", "dissolve", "dies", "die", "sleep", "remain", "remains", "begins", "scream", "pray"}


def comp_kind(c):
    if c.dep_ in ("dobj", "dative") and c.text.lower() in ("time", "times", "day"): return "adv"   # "every time" is WHEN, not WHAT
    if c.dep_ in ("dobj", "dative"): return "obj"
    if c.dep_ in ("attr", "acomp", "oprd"): return "pred"
    if c.dep_ == "xcomp": return "to" if any(t.tag_ == "TO" for t in c.children) else "pred"
    if c.dep_ in ("ccomp", "advcl"): return "clause"
    if c.dep_ in ("prep", "agent"): return "prep"
    return "adv"


def clause_parts(line, title):
    doc = nlp(line.replace("\u2019", "'"))
    out = {"subj": [], "verb": [], "comp": []}
    for root in [t for t in doc if t.dep_ == "ROOT" and t.pos_ in ("VERB", "AUX")]:
        subj = [c for c in root.children if c.dep_ in SUBJ_DEPS]
        if not subj:
            continue
        s_tokens = list(subj[0].subtree)
        head = subj[0]
        num = "3s" if (head.tag_ in ("NN", "NNP") or head.text.lower() in THIRD_SING) else "pl"
        v_tokens = [root] + [c for c in root.children if c.dep_ in VERB_DEPS]
        vt = " ".join(t.text.lower() for t in v_tokens)
        if root.tag_ == "VBZ" or any(c.text.lower() in ("is", "has", "does") for c in v_tokens):
            vnum = "3s"
        elif root.tag_ in ("VBP", "VB") or any(c.text.lower() in ("are", "have", "do") for c in v_tokens):
            vnum = "pl"
        else:
            vnum = "any"
        if max(t.i for t in s_tokens) > min(t.i for t in v_tokens):
            continue                                   # subject after verb ("have you never...") -> skip
        w, t = span_part(doc, s_tokens)
        if w and not (len(t) > 1 and t[1] == "PART"):        # not "that to flourish"
            out["subj"].append({"words": w, "tags": t, "num": num, "from": title})
        # what KIND of ending each verb took in my line: "sold LIES" (obj), "began TO TAKE SHAPE" (to),
        # "tasted WRONG" (pred), "claim YOU MAY BE" (clause), "rests ON PORCELAIN" (prep), "walked AWAY" (adv)
        after = [c for c in root.children if c.dep_ in COMP_DEPS and c.i > root.i]
        takes = sorted({comp_kind(c) for c in after}) or ["none"]
        finite = any(t.tag_ in ("VBZ", "VBP", "VBD", "MD") for t in v_tokens)
        w, t = span_part(doc, v_tokens)
        # "'ve" in "you've been put" is glued to the subject word, so this DOES would lose it: skip those
        contracted = any(t.text.startswith("'") for t in v_tokens)
        # spaCy reads a few of my verbs as taking an object by mistake ("the gavel falls, justice…"): fix them by hand
        if root.text.lower() in INTRANSITIVE: takes = [k for k in takes if k != "obj"] or ["none"]
        if w and len(w) <= 4 and finite and not contracted and out["subj"] and out["subj"][-1]["words"] == span_part(doc, s_tokens)[0]:
            out["verb"].append({"words": w, "tags": t, "num": vnum, "takes": takes, "from": title,
                                "subj": out["subj"][-1]})          # the WHO that came with this DOES in my line
        for c in after:
            w, t, dt = span_part_d(doc, list(c.subtree))
            # skip endings that are broken on their own ("for", "no one left turn to anymore")
            if w and len(w) <= 7 and t[-1] not in ("ADP", "DET", "PART", "CCONJ", "SCONJ") and not (
                    any(a == "ADP" and b in ("ADV", "PART") for a, b in zip(t, t[1:]))):
                out["comp"].append({"words": w, "tags": t, "dtags": dt, "kind": comp_kind(c), "from": title})
    return out


def ok_ending(t):
    return t and t[-1] not in ("ADP", "DET", "PART", "CCONJ", "SCONJ", "PRON") and not any(a == "ADP" and b in ("ADV", "PART") for a, b in zip(t, t[1:]))


def phrases(line, title):
    """extra WHAT/WHERE endings for the reader's lab: every "down his spine" and "a cracked voice" in my lines"""
    doc = nlp(line.replace("\u2019", "'"))
    out = []
    for t in doc:
        if t.dep_ in ("prep", "agent") and any(c.dep_ == "pobj" for c in t.children):
            w, tg, dt = span_part_d(doc, list(t.subtree))
            if 2 <= len(w) <= 6 and ok_ending(tg) and "VERB" not in tg:
                out.append({"words": w, "tags": tg, "dtags": dt, "kind": "prep", "from": title})
    for ch in doc.noun_chunks:
        if ch.root.pos_ == "NOUN" and ch.root.dep_ in ("dobj", "pobj", "nsubj", "attr", "conj", "appos"):
            w, tg, dt = span_part_d(doc, list(ch))
            if 2 <= len(w) <= 5 and ok_ending(tg) and tg[0] in ("DET", "ADJ", "PRON", "NUM"):
                out.append({"words": w, "tags": tg, "dtags": dt, "kind": "obj", "from": title})
    return out


# THEMES are ideas you can't touch (survival, desperation); IMAGES are things you can see (spine, eyes)
ABSTRACT = {"love", "hope", "faith", "fear", "power", "hunger", "peace", "truth", "time", "life", "death", "grief", "pain",
            "freedom", "justice", "silence", "ease", "hardship", "innocence", "despair", "war", "memory", "soul", "mercy",
            "shame", "pride", "sorrow", "anger", "joy", "desire", "longing", "wealth", "poverty", "greed", "morality",
            "guilt", "salvation", "richness", "ignorance", "suffering", "violence", "corruption", "existence", "crime",
            "luxury", "luxuries", "excess", "warmth", "stillness", "chaos", "fate", "purpose", "nothing", "everything",
            "lies", "honesty", "strength", "beauty", "youth", "trust", "home", "heaven", "patience", "glory", "loss",
            "blessing", "struggle", "change", "darkness", "light", "aftertaste", "witness", "reason", "worth", "dream",
            "dreams", "amends", "worries", "doubt", "weight", "growth", "decay", "shape", "truths", "sin", "prayer"}
SUFFIX = ("tion", "sion", "ness", "ity", "ment", "ance", "ence", "dom", "ship", "hood", "ism", "ival", "ery")


ABSTRACT |= {"hardships", "struggles", "remorse", "history", "help", "threat", "thoughts", "promise", "logic", "conclusions",
             "efforts", "actions", "recollections", "hypocrisy", "virtue", "secrets", "cost", "taste", "ache", "safety", "majesty",
             "genius", "fantasy", "sense", "nature", "patterns", "dispute", "oppositions", "trace", "surprise", "guarantee"}
CONCRETE = {"city"}                                   # ends in "-ity" but you can see it
SKIP = {"none", "one", "ones", "thing", "things", "way", "day", "today", "hour", "times", "end", "ends", "means", "turn", "move",
        "sings", "painting", "disappear", "witnessing", "clings", "defend", "condemns", "returns", "relentless", "powerless",
        "daughter's", "same", "only", "own", "more", "ours", "entire", "final", "right", "past", "present", "mass", "siphon",
        "adhan", "pretend", "excess", "lengths", "examples", "affairs", "region", "charge", "wrong", "trend", "highness", "move",
        "checks", "orders", "sale", "prices", "teeth", "one", "help", "none", "will", "figure", "generation", "question", "ruling"}


def word_kind(word, pos):
    if word in SKIP or len(word) < 3: return None
    if pos == "ADJ": return "describe"
    if pos != "NOUN": return None
    return "theme" if ((word in ABSTRACT or word.endswith(SUFFIX)) and word not in CONCRETE) else "image"


parts = {"subj": [], "verb": [], "comp": [], "phrase": []}
kinds = {}
poems, info = [], {}
for block in open("my_poems.txt").read().split("=== ")[1:]:
    header, *lines = block.strip().split("\n")
    title, form = [x.strip() for x in header.split("|")]
    poems.append({"title": title, "form": form, "lines": lines, "tagged": [tagged(l) for l in lines]})
    for l in lines:
        for k, v in clause_parts(l, title).items():
            parts[k] += v
        parts["phrase"] += phrases(l, title)
    for tl in poems[-1]["tagged"]:
        for w in tl:
            k = word_kind(w[0], w[1])
            if k and w[0] not in kinds:
                kinds[w[0]] = [k, w[2]]          # kind, detailed tag (NN / NNS / JJ)
    for line in lines:
        for w in tokens(line):
            if w not in info:
                info[w] = word_info(w)

with open("my-poems.js", "w") as f:
    f.write("// my-poems.js -- made by build_poem_data.py from my_poems.txt (my own poems).\n")
    f.write("// MY_POEMS: the poems, plus every line as [word, part of speech] pairs.  WORD_INFO: word -> [syllables, rhyme sound, how common (Zipf 0-8)]\n")
    f.write("const MY_POEMS = " + json.dumps(poems, ensure_ascii=False) + ";\n")
    f.write("const WORD_INFO = " + json.dumps(info, separators=(",", ":")) + ";\n")
    f.write("// SENTENCE_PARTS: who / does / what-where pieces of my lines, for the random poem lab\n")
    f.write("const SENTENCE_PARTS = " + json.dumps(parts, separators=(",", ":")) + ";\n")
    f.write("// WORD_KIND: word -> [theme | image | describe, detailed tag], for the reader's lab (Your turn)\n")
    f.write("const WORD_KIND = " + json.dumps(kinds, separators=(",", ":")) + ";\n")
print(f"{len(poems)} poems, {len(info)} different words, sentence parts: " + ", ".join(f"{k} {len(v)}" for k, v in parts.items()) + " -> my-poems.js")
