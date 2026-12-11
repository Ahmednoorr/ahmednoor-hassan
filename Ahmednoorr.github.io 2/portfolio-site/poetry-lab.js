/* =====================================================================================
   poetry-lab.js  --  every evolutionary algorithm on my website
   Ahmednoor Hassan · DCS 340 Project III

   One GENETIC ALGORITHM ENGINE (Part 1) is shared by five "labs". Each lab only decides:
     - what a random poem looks like            (the starting population)
     - how to score a poem from 0 to 1          (the FITNESS function)
     - how to make a small random change        (MUTATION)
   The engine does the rest: tournament selection, crossover, elitism, repeat.

   PART 0  Small helpers (random numbers, rhyme checks)
   PART 1  The shared genetic algorithm engine
   PART 2  Word tables (from words.js) and the grammar checks
   PART 3  Haiku lab        5-7-5, four seasons
   PART 4  Sonnet lab       14 lines, ABAB CDCD EFEF GG, four themes
   PART 5  Limerick lab     AABBA, four themes, "makes sense" scoring
   PART 6  Comprehension    does a line make grammatical sense? (learned from my own poems)
   PART 7  Random poem lab  3-6 lines evolved from phrases in MY poems, with click-to-keep words
   PART 8  Blackout lab     erase words from one of my poems until a new poem appears (a binary genome)
   PART 9  Scorecard + Me vs. the machine   the same judge scores my poems and evolved poems
   PART 10 Drawing the labs on the page (and the home-page demo)
   PART 11 Your turn        interactive evolution: the reader is the fitness function
   ===================================================================================== */


/* ===================================== PART 0: helpers ===================================== */

const rand = n => Math.floor(Math.random() * n);            // whole number from 0 to n-1
const pick = arr => arr[rand(arr.length)];                  // random item from a list
const clamp01 = x => Math.max(0, Math.min(1, x));
const last = arr => arr[arr.length - 1];

// Two rhyme sounds "rhyme" if they are the same from the last stressed vowel to the end
// (night = "AY1 T", delight = "AY1 T"). The sounds come from the CMU Pronouncing Dictionary.
function perfectRhyme(soundA, soundB) { return !!soundA && soundA === soundB && !soundA.startsWith("~"); }
// A near ("slant") rhyme: the same once a final s / z / d / t is ignored (power ~ flowers, region ~ legions).
function slantRhyme(soundA, soundB) {
  const trim = s => (s || "").replace(/( (S|Z|D|T))+$/, "");
  return !!soundA && !!soundB && trim(soundA) === trim(soundB);
}
// How many vowel sounds a rhyme has: "AY1 T" = 1 (night), "AY1 AH0 N S" = 2 (defiance). 2+ is a richer rhyme.
const rhymeVowels = sound => (sound.match(/[0-2]/g) || []).length;


/* =============================== PART 1: the genetic algorithm =============================== */
/* A poem is always a LIST OF LINES, and each line is a LIST OF PIECES (words, or phrases).
   That is the "genome" that gets selected, crossed over and mutated.

   CONNECTION TO CLASS
   - This is the same loop we built in class: a population, a fitness function, selection,
     crossover, mutation, repeat. Only the genome is new: words instead of numbers or queens.
   - Project I showed hill climbing getting stuck on the first small hill. A population plus
     tournament selection is the fix: weaker poems still sometimes become parents, so the search
     doesn't lock onto the first decent poem it finds.
   - Project II's 8-Queens genome was a list of positions. Here it is a list of lines, so crossover
     swaps whole lines: a child poem keeps complete lines from each parent instead of broken halves.
   - The fitness function is where the poetry lives. Every lab below is the same engine with a
     different answer to "what makes this a good poem?" */

const GA = {
  // TOURNAMENT SELECTION: pick 3 poems at random; the one with the best score becomes a parent.
  // Better poems win more often, but weaker ones sometimes get through, which keeps variety.
  tournament(pop, fits, k = 3) {
    let best = rand(pop.length);
    for (let i = 1; i < k; i++) { const c = rand(pop.length); if (fits[c] > fits[best]) best = c; }
    return pop[best];
  },

  // CROSSOVER: the child takes each line from one parent or the other, like a coin flip.
  crossover(a, b) { return a.map((line, i) => [...(Math.random() < 0.5 ? line : b[i])]); },

  // ONE GENERATION: score everyone, keep the best 2 unchanged (ELITISM), then fill the
  // rest of the new population with mutated children of tournament winners.
  step(pop, score, mutate, elite = 2) {
    const fits = pop.map(p => score(p).fit);
    const order = [...pop.keys()].sort((i, j) => fits[j] - fits[i]);
    const next = order.slice(0, elite).map(i => pop[i]);
    while (next.length < pop.length) {
      const child = GA.crossover(GA.tournament(pop, fits), GA.tournament(pop, fits));
      next.push(mutate(child));
    }
    return next;
  },

  best(pop, score) {
    let b = pop[0], bf = score(b).fit;
    for (const p of pop) { const f = score(p).fit; if (f > bf) { b = p; bf = f; } }
    return b;
  },
};


/* ===================== PART 2: word tables (from words.js) and grammar ===================== */

// For one poem type and one theme, build the word table: word -> {syl, pos, theme, rhyme}.
// Only general words + the chosen theme's words are allowed, so every word fits the poem.
function wordTable(type, theme) {
  const table = {}, byPos = {}, byRhyme = {};
  for (const [w, [syl, pos, th, rhyme]] of Object.entries(WORD_DATA[type].words)) {
    if (th !== "g" && th !== theme) continue;
    table[w] = { syl, pos, theme: th, rhyme };
    (byPos[pos] ||= []).push(w);
    (byRhyme[pos + " " + rhyme] ||= []).push(w);             // e.g. "NOUN AY1 T" -> night, light, delight
  }
  return { table, byPos, byRhyme, all: Object.keys(table) };
}

// GRAMMAR BY WORD PAIRS (haiku): which part of speech can come right after which.
// "cold snow" = ADJ -> NOUN (good), "the falls" = DET -> VERB (bad).
const GOOD_PAIRS = new Set(["DET>ADJ", "DET>NOUN", "ADJ>NOUN", "ADJ>ADJ", "NOUN>VERB", "NOUN>PREP", "VERB>PREP",
  "VERB>ADV", "ADV>VERB", "ADV>PREP", "PREP>DET", "PREP>ADJ", "PREP>NOUN"]);
const GOOD_STARTS = new Set(["DET", "ADJ", "NOUN", "PREP", "ADV"]);
const GOOD_ENDS = new Set(["NOUN", "VERB", "ADV"]);

function pairGrammar(lines, T) {
  let pass = 0, total = 0;
  for (const l of lines) {
    pass += GOOD_STARTS.has(T[l[0]].pos) + GOOD_ENDS.has(T[last(l)].pos); total += 2;
    for (let i = 0; i < l.length - 1; i++) { pass += GOOD_PAIRS.has(T[l[i]].pos + ">" + T[l[i + 1]].pos); total++; }
  }
  return total ? pass / total : 0;
}

// GRAMMAR BY SENTENCES (sonnet and limerick): a line "makes sense" if it reads like a little sentence:
//     WHO  +  DID  +  (WHAT or WHERE)        "the hungry cat" + "sat" + "on the mat"
// The line earns credit for each part, read left to right, so it can improve ONE STEP AT A TIME.
// (Without partial credit a line has to jump from nonsense straight to a full sentence, which almost never happens.)
function sentenceSense(l, T) {
  const t = l.map(w => T[w].pos);
  let i = 0, score = 0;
  const nounPhrase = (subject = false) => {                    // "the (big) (silly) cat", or "she" (only as the WHO)
    if (t[i] === "PRON") { if (subject) { i++; return true; } return false; }
    if (t[i] !== "DET") return false;
    if (l[i] === "a" && l[i + 1] && /^[aeiou]/.test(l[i + 1])) return false;   // "a old" is wrong
    let j = i + 1;
    while (t[j] === "ADJ" && j - i <= 2) j++;
    if (t[j] !== "NOUN") return false;
    i = j + 1; return true;
  };
  if (t[i] === "CONJ" || t[i] === "ADV") i++;                  // "and ...", "then ..."
  if (!nounPhrase(true)) return 0.1 * (i > 0);                 // no WHO
  score += 0.35;
  if (t[i] === "ADV") i++;                                     // "the cat once sat"
  if (t[i] !== "VERB") return score;                           // no DID
  i++; score += 0.3;
  const restStart = i, restLen = l.length - i;
  if (restLen === 0) return 1;                                 // "the cat sat" is complete
  if (t[i] === "DET") nounPhrase();                            // WHAT: "ate the bread"
  if (t[i] === "PREP") { i++; nounPhrase(); }                  // WHERE: "on the mat"
  else if (t[i] === "ADV") i++;                                // HOW: "softly"
  return i === l.length ? 1 : score + 0.175 * (i - restStart) / restLen;
}

// THEME: words from the chosen theme = 1 point, general words = 0.5. Little words (the, in) don't count.
function themeScore(lines, T, theme) {
  const content = lines.flat().filter(w => ["ADJ", "NOUN", "VERB"].includes(T[w].pos));
  if (!content.length) return 0;
  return content.reduce((p, w) => p + (T[w].theme === theme ? 1 : 0.5), 0) / content.length;
}

// VARIETY: the fraction of describing / naming / action words that are not repeats.
function varietyScore(lines, T) {
  const w = lines.flat().filter(x => ["ADJ", "NOUN", "VERB", "ADV"].includes(T[x].pos));
  return w.length ? new Set(w).size / w.length : 0;
}

const syllables = (line, T) => line.reduce((s, w) => s + T[w].syl, 0);

// SEEDING (sonnet and limerick): instead of pure word soup, each starting line is a random SENTENCE SHAPE
// filled with random words, e.g.  DET ADJ NOUN VERB PREP DET NOUN  ->  "the salty gull sleeps beneath a moon".
// The shape gives evolution a head start on "makes sense"; it still has to discover the right syllables,
// rhymes and theme, and mutation can still break or repair the grammar.
function sentenceLine(W) {
  const has = pos => W.byPos[pos] && W.byPos[pos].length;
  const w = pos => pick(W.byPos[pos]);
  const nounPhrase = () => [w("DET"), ...(Math.random() < 0.6 ? [w("ADJ")] : []), w("NOUN")];
  const line = [];
  if (has("CONJ") && Math.random() < 0.25) line.push(w("CONJ"));
  line.push(...(has("PRON") && Math.random() < 0.3 ? [w("PRON")] : nounPhrase()));
  line.push(w("VERB"));
  const x = Math.random();
  if (x < 0.5) line.push(w("PREP"), ...nounPhrase());
  else if (x < 0.75) line.push(w("ADV"));
  else if (x < 0.9) line.push(...nounPhrase());
  return line;
}

// Rhyme scheme check: for every pair of lines that share a letter (A with A, B with B),
// do their last words rhyme (and are they different words)?
function rhymePairs(scheme) {
  const pairs = [];
  for (let i = 0; i < scheme.length; i++)
    for (let j = i + 1; j < scheme.length; j++)
      if (scheme[i] === scheme[j] && scheme[i] !== "x") pairs.push([i, j]);
  return pairs;
}

// MUTATION for word-based poems: each line has a `rate` chance of one small change.
//   * swap a word for another word of the SAME TYPE (noun for noun) -> keeps grammar while exploring
//   * swap a word for ANY word
//   * insert a word, or delete a word -> lets the syllable count move up or down
//   * (rhyming poems) RHYME-SEEKING: swap a line's last word for a word of the same type that rhymes
//     with its partner line, e.g. partner ends in "night" -> this line's last noun becomes "delight"
function wordMutation(W, rate, maxLen, samePosShare, newSentenceRate = 0, scheme = null) {
  const pairs = scheme ? rhymePairs(scheme) : [];
  return poem => {
    if (Math.random() < newSentenceRate) poem[rand(poem.length)] = sentenceLine(W);   // rarely: a whole new sentence-shaped line
    if (pairs.length && Math.random() < 0.3) {
      const [a, b] = pick(pairs), [mine, partner] = Math.random() < 0.5 ? [a, b] : [b, a];
      const end = last(poem[mine]), pos = W.table[end].pos;
      const options = (W.byRhyme[pos + " " + W.table[last(poem[partner])].rhyme] || []).filter(x => x !== last(poem[partner]));
      if (options.length) poem[mine][poem[mine].length - 1] = pick(options);
    }
    for (const l of poem) {
      if (Math.random() >= rate) continue;
      const x = Math.random(), i = rand(l.length);
      if (x < samePosShare) l[i] = pick(W.byPos[W.table[l[i]].pos]);
      else if (x < samePosShare + 0.2) l[i] = pick(W.all);
      else if (x < samePosShare + 0.6 && l.length < maxLen) l.splice(rand(l.length + 1), 0, pick(W.all));
      else if (l.length > 2) l.splice(i, 1);
    }
    return poem;
  };
}


/* ===================================== PART 3: HAIKU ===================================== */
// 3 lines, 5-7-5 syllables. Same fitness as my Python project (haiku_ga.py).
const HAIKU = {
  name: "haiku", targets: [5, 7, 5], scheme: null, popSize: 60, gensPerFrame: 1, maxGens: 400,
  setup(theme) { this.W = wordTable("haiku", theme); this.theme = theme; },
  random() { return this.targets.map(() => Array.from({ length: 2 + rand(4) }, () => pick(this.W.all))); },
  score(p) {
    const T = this.W.table;
    const err = p.reduce((e, l, i) => e + Math.abs(syllables(l, T) - this.targets[i]), 0);
    const s = clamp01(1 - err / 10);                       // lose 0.1 per syllable off
    const g = pairGrammar(p, T), t = themeScore(p, T, this.theme), v = varietyScore(p, T);
    return { syllables: s, grammar: g, theme: t, variety: v, fit: 0.4 * s + 0.3 * g + 0.15 * t + 0.15 * v };
  },
  mutate(p) { return (this._m ||= wordMutation(this.W, 0.3, 7, 0.3))(p); },
  meters: [["syllables", "5-7-5 syllables"], ["grammar", "grammar"], ["theme", "season"], ["variety", "variety"]],
};


/* ===================================== PART 4: SONNET ===================================== */
// 14 lines of 10 syllables, rhyming ABAB CDCD EFEF GG (Shakespeare's pattern).
const SONNET = {
  name: "sonnet", targets: Array(14).fill(10), scheme: "ababcdcdefefgg", popSize: 80, gensPerFrame: 3, maxGens: 1500,
  setup(theme) { this.W = wordTable("sonnet", theme); this.theme = theme; this._m = null; },
  random() { return this.targets.map(() => sentenceLine(this.W)); },                 // seeded with sentence shapes
  score(p) {
    const T = this.W.table;
    const err = p.reduce((e, l, i) => e + Math.abs(syllables(l, T) - this.targets[i]), 0);
    const s = clamp01(1 - err / 40);
    const pairs = rhymePairs(this.scheme);
    const r = pairs.filter(([i, j]) => last(p[i]) !== last(p[j]) && perfectRhyme(T[last(p[i])].rhyme, T[last(p[j])].rhyme)).length / pairs.length;
    const sense = p.reduce((a, l) => a + sentenceSense(l, T), 0) / p.length;
    const t = themeScore(p, T, this.theme), v = varietyScore(p, T);
    return { syllables: s, rhyme: r, sense, theme: t, variety: v, fit: 0.25 * s + 0.25 * r + 0.3 * sense + 0.1 * t + 0.1 * v };
  },
  mutate(p) { return (this._m ||= wordMutation(this.W, 0.15, 10, 0.6, 0.1, this.scheme))(p); },
  meters: [["syllables", "10 syllables"], ["rhyme", "rhyme scheme"], ["sense", "makes sense"], ["theme", "theme"], ["variety", "variety"]],
};


/* ==================================== PART 5: LIMERICK ==================================== */
// 5 lines: long, long, short, short, long (8-8-5-5-8 syllables), rhyming AABBA.
const LIMERICK = {
  name: "limerick", targets: [8, 8, 5, 5, 8], scheme: "aabba", popSize: 80, gensPerFrame: 2, maxGens: 1200,
  setup(theme) { this.W = wordTable("limerick", theme); this.theme = theme; this._m = null; },
  random() { return this.targets.map(() => sentenceLine(this.W)); },                 // seeded with sentence shapes
  score(p) {
    const T = this.W.table;
    const err = p.reduce((e, l, i) => e + Math.abs(syllables(l, T) - this.targets[i]), 0);
    const s = clamp01(1 - err / 20);
    const pairs = rhymePairs(this.scheme);
    let hits = pairs.filter(([i, j]) => last(p[i]) !== last(p[j]) && perfectRhyme(T[last(p[i])].rhyme, T[last(p[j])].rhyme)).length;
    if (perfectRhyme(T[last(p[2])].rhyme, T[last(p[0])].rhyme)) hits = Math.max(0, hits - 1);   // B must sound different from A
    const r = hits / pairs.length;
    const sense = p.reduce((a, l) => a + sentenceSense(l, T), 0) / p.length;
    const t = themeScore(p, T, this.theme), v = varietyScore(p, T);
    return { syllables: s, rhyme: r, sense, theme: t, variety: v, fit: 0.25 * s + 0.25 * r + 0.3 * sense + 0.1 * t + 0.1 * v };
  },
  mutate(p) { return (this._m ||= wordMutation(this.W, 0.35, 9, 0.6, 0.1, this.scheme))(p); },
  meters: [["syllables", "line lengths"], ["rhyme", "rhyme (AABBA)"], ["sense", "makes sense"], ["theme", "theme"], ["variety", "variety"]],
};


/* ================================ PART 6: COMPREHENSION ================================ */
/* Does a line make grammatical sense? Every word in my poems was tagged with its part of speech by the
   spaCy language library (build_poem_data.py), reading each whole line for context. A line scores:
     35%  WHO DOES SOMETHING: a noun or pronoun comes before a verb      ("the gavel falls")
     25%  ENDS CLEANLY: not on "the", "of", "and", "while"...             ("...louder than truth" ok, "...in the" not)
     40%  NATURAL WORD ORDER: each neighboring pair of word types (DET->NOUN, NOUN->VERB...) appears
          at least twice somewhere in my own poems, so the program learns "normal" English from me.      */

const POS_PAIRS = {};
for (const poem of MY_POEMS) for (const line of poem.tagged)
  for (let i = 0; i < line.length - 1; i++) { const k = line[i][1] + ">" + line[i + 1][1]; POS_PAIRS[k] = (POS_PAIRS[k] || 0) + 1; }
const GOOD_END_TAGS = new Set(["NOUN", "PROPN", "PRON", "VERB", "ADJ", "ADV", "NUM"]);
const CONTENT_TAGS = new Set(["NOUN", "PROPN", "VERB", "ADJ", "ADV"]);

function comprehension(tl) {                       // tl = [[word, part of speech], ...]
  if (!tl.length) return 0;
  const t = tl.map(x => x[1]);
  const isVerb = p => p === "VERB" || p === "AUX";
  const v = t.findIndex((p, i) => isVerb(p) && t.slice(0, i).some(q => q === "NOUN" || q === "PROPN" || q === "PRON"));
  const clause = v >= 0 ? 1 : t.some(isVerb) ? 0.5 : 0;
  const end = GOOD_END_TAGS.has(last(t)) ? 1 : 0;
  let ok = 0;
  for (let i = 0; i < t.length - 1; i++) ok += (POS_PAIRS[t[i] + ">" + t[i + 1]] || 0) >= 2;
  const order = t.length > 1 ? ok / (t.length - 1) : 1;
  return 0.35 * clause + 0.25 * end + 0.4 * order;
}


/* ============================= PART 7: RANDOM POEM FROM MY POEMS ============================= */
/* The building blocks are SENTENCE PARTS cut from my own poems by the spaCy language library
   (build_poem_data.py):   WHO ("the hungry", "the gavel")   DOES ("starve", "falls")   WHAT / WHERE ("in despair")
   Every new line is   WHO + DOES (+ WHAT/WHERE).  WHO + DOES always stay together exactly as I wrote them
   ("the night sold", "the gavel falls"); evolution chooses a new WHAT/WHERE from a different line or poem.
   An ending only FITS a verb if that verb took the same KIND of ending in my poems:
     object ("sold LIES")   to-phrase ("began TO TAKE SHAPE")   describing word ("tasted WRONG")
     clause ("wonder WHAT I WAS GRIEVING")   place / time ("rests ON PORCELAIN", "EVERY TIME")
   Each new poem gets a random length (3-6 lines) and rhyme pattern.

   FITNESS
     rhyme          35%  lines with the same letter rhyme. Perfect rhyme = 1, near rhyme = 0.8.
                         A rhyme between two EVERYDAY words (me / see, day / way) only gets half credit,
                         so evolution goes looking for fresher rhymes (compliance / defiance).
     comprehension  20%  each line makes grammatical sense (Part 6)
     fit            15%  subject and verb agree, and the ending fits the verb ("i invited ON THE AIR" fails)
     length         10%  each line 5-11 syllables
     new            20%  no repeated words, and no line copied whole from my poems

   CLICK-TO-KEEP: click a word to keep its part. "Evolve again" starts a fresh population where those parts
   are LOCKED in place, and evolution must build the rest of the poem around them. */

function makeRandomPoemModel() {
  // a one-word WHAT/WHERE that is a bare verb or adjective ("disappear", "clear") rarely reads well: leave those out
  const P = { subj: SENTENCE_PARTS.subj, verb: SENTENCE_PARTS.verb,
              comp: SENTENCE_PARTS.comp.filter(c => !(c.words.length === 1 && (c.tags[0] === "VERB" || c.tags[0] === "ADJ" || c.words[0] === "disappear")) &&
                // an ending with its own verb must be a real clause ("what I was grieving"), not "with hardship comes ease"
                !(c.kind === "clause" && (["ADP", "VERB", "AUX"].includes(c.tags[0]) || c.words[0] === "with")) &&   // a clause starts with who/what/that/if or a subject
                !(c.kind !== "clause" && c.kind !== "to" && c.tags.some((t, i) => t === "VERB" && i > 0 && ["NOUN", "PRON"].includes(c.tags[i - 1]) && c.tags[0] === "ADP"))) };
  P.verb = P.verb.filter(v => !(v.subj.words.length === 1 && v.subj.tags[0] === "PRON" && /^(your|my|his|her|their|our)$/.test(v.subj.words[0])));
  const originalLines = new Set();
  for (const poem of MY_POEMS) for (const tl of poem.tagged) originalLines.add(tl.map(x => x[0]).join(" "));
  const info = w => WORD_INFO[w] || [1, "~" + w, 3];
  const trim = s => s.replace(/( (S|Z|D|T))+$/, "");
  // AGREEMENT: "3s" verbs need he/she/it-type subjects, "pl" verbs need the others; forms of "to be" have their own rules
  function agrees(subj, verb) {
    const who = subj.words.join(" "), be = verb.words[0];
    if (be === "am") return who === "i";
    if (be === "are" || be === "were") return subj.num === "pl" && who !== "i";
    if (be === "was") return who === "i" || subj.num === "3s";
    if (who === "i" && (be === "is" || be === "has" || be === "does")) return false;
    return verb.num === "any" || subj.num === verb.num;
  }
  // possible line ENDINGS grouped by rhyme sound: a "does" part (line ends on the verb) or a "what/where" part
  const bySound = {};
  for (const role of ["verb", "comp"]) for (const part of P[role]) {
    const snd = info(last(part.words))[1];
    if (!snd.startsWith("~")) (bySound[trim(snd)] ||= []).push({ role, part });
  }
  const goodSounds = Object.keys(bySound).filter(s => new Set(bySound[s].map(e => last(e.part.words))).size >= 2);
  const SCHEMES = { 3: ["axa", "aab", "aba"], 4: ["abab", "aabb", "xaxa", "abba"], 5: ["aabba", "ababx", "abaab"], 6: ["ababcc", "aabbcc", "xaxbxb"] };
  const lineWords = line => line.flatMap(pt => pt.words);
  const lineTagged = line => line.flatMap(pt => pt.words.map((w, i) => [w, pt.tags[i]]));
  const endWord = line => last(last(line).words);
  const verbFor = subj => { const ok = P.verb.filter(v => agrees(subj, v)); return pick(ok.length ? ok : P.verb); };
  // FIT: a verb only gets an ending of a kind it had in my poems. "sold" took an object ("sold lies"), so it can end on
  // another object ("sold a guarantee"); "tasted" took a describing word ("tasted wrong"). Place/time phrases
  // ("on the brink", "every time") fit any verb that wasn't strictly followed by an object.
  const fits = (verb, comp) => {
    if (!comp) return verb.takes.includes("none");                     // ending on the verb: only verbs that ended a line in my poems
    // a describing NOUN ("a crime") only after is/was/remain/become; a describing word ("strange") after any linking verb
    if (comp.kind === "pred" && ["DET", "NOUN", "PRON", "PROPN"].includes(comp.tags[0]))
      return verb.takes.includes("pred") && /^(is|was|are|were|am|be|remain|remains|became|become|'s)$/.test(last(verb.words));
    if (comp.kind === "pred" && comp.tags[0] === "VERB")  // "breathing without me" only after "is / was"
      return verb.takes.includes("pred") && /^(is|was|are|were|am)$/.test(last(verb.words));
    if (comp.kind === "pred")                              // "strange" after sounded / tasted / seemed / is …, not after "kept"
      return verb.takes.includes("pred") && /^(is|was|are|were|am|be|remain|remains|became|become|seem|seemed|sounded|tasted|felt|grew|'s)$/.test(last(verb.words));
    if (comp.kind === "prep" || comp.kind === "adv")       // "invited ON THE AIR" fails: "invited" needs an object first
      return !verb.takes.includes("obj") && verb.takes.some(k => ["prep", "adv", "none"].includes(k));
    return verb.takes.includes(comp.kind);
  };
  const compFor = verb => { const ok = P.comp.filter(c => fits(verb, c)); return ok.length ? pick(ok) : null; };
  const subjFor = verb => { const ok = P.subj.filter(s => agrees(s, verb)); return pick(ok.length ? ok : P.subj); };

  function rhymeCredit(a, b) {
    if (a === b) return 0;
    const [, ra, za] = info(a), [, rb, zb] = info(b);
    const c = perfectRhyme(ra, rb) ? 1 : (!ra.startsWith("~") && slantRhyme(ra, rb)) ? 0.8 : 0;
    return (za >= 5 && zb >= 5) ? c * 0.5 : c;               // two everyday words: half credit
  }
  const groups = scheme => {
    const g = {};
    scheme.split("").forEach((ch, i) => { if (ch !== "x") (g[ch] ||= []).push(i); });
    return Object.values(g).filter(x => x.length > 1);
  };
  // end a line on a given ending: either "... DOES" or "... DOES WHAT/WHERE"
  const endOn = (line, e) => e.role === "verb" ? [e.part.subj, e.part] : [line[0], line[1], e.part];

  return {
    name: "random", popSize: 120, gensPerFrame: 3, maxGens: 900, locks: [],
    setup(_, opts = {}) {
      if (!opts.keep || !this.scheme) {
        const n = opts.lines || 3 + rand(4);
        this.scheme = opts.scheme || pick(SCHEMES[n]);
        this.locks = [];
      } else if (this.locks.length) this.scheme = this.schemeForLocks(this.scheme.length);
      this.targets = Array(this.scheme.length).fill(8);
    },
    // for novelty, only the parts the reader did NOT keep count (kept phrases are supposed to repeat)
    signature(p) { return p.flatMap((line, l) => line.filter((pt, pi) => !this.locks.some(k => k.l === l && k.p === pi)).flatMap(pt => pt.words)); },
    // KEPT ENDINGS + RHYME: a kept WHAT/WHERE fixes that line's last word. Choose the rhyme pattern (same length)
    // where every kept ending can still find partners: two kept endings in one rhyme group must already rhyme,
    // and a kept ending's sound needs enough other endings in my poems. Otherwise rhyme could never reach 1.00.
    schemeForLocks(n) {
      const fixed = {};
      for (const k of this.locks) if (k.p === 2) fixed[k.l] = trim(info(last(k.pt.words))[1]);
      const cost = sch => {
        let c = 0;
        for (const g of groups(sch)) {
          const snds = [...new Set(g.filter(i => i in fixed).map(i => fixed[i]))];
          if (snds.length > 1 || snds.some(s => s.startsWith("~"))) c += 2;
          else if (snds.length === 1 && new Set((bySound[snds[0]] || []).map(e => last(e.part.words))).size < g.length) c += 1;
        }
        return c + Math.random() * 0.1;                      // ties broken at random
      };
      return SCHEMES[n].map(s => [cost(s), s]).sort((a, b) => a[0] - b[0])[0][1];
    },
    randomLine() {                                     // WHO + DOES stay together exactly as I wrote them ("the night sold");
      const verb = pick(P.verb);                       // generation 0 gives them random endings, evolution finds ones that fit
      return Math.random() < 0.75 ? [verb.subj, verb, pick(P.comp)] : [verb.subj, verb];
    },
    random() { return this.applyLocks(this.scheme.split("").map(() => this.randomLine())); },
    applyLocks(p) {
      for (const k of this.locks) { const line = p[k.l]; while (line.length <= k.p) line.push(pick(P.comp)); line[k.p] = k.pt; }
      // WHO + DOES stay the pair I wrote: a kept DOES brings its own WHO; a kept WHO gets a DOES that was written with it
      const same = (a, b) => a.words.join(" ") === b.words.join(" ");
      const isLocked = (l, pi) => this.locks.some(k => k.l === l && k.p === pi);
      p.forEach((line, l) => {
        if (isLocked(l, 1) && !isLocked(l, 0)) line[0] = line[1].subj;
        else if (isLocked(l, 0) && !isLocked(l, 1) && !same(line[1].subj, line[0])) {
          const ok = P.verb.filter(v => same(v.subj, line[0]));
          if (ok.length) line[1] = pick(ok);
        }
      });
      return p;
    },
    score(p) {
      const pairs = rhymePairs(this.scheme);
      let rhyme = pairs.length ? pairs.reduce((a, [i, j]) => a + rhymeCredit(endWord(p[i]), endWord(p[j])), 0) / pairs.length : 1;
      for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++)                 // A and B shouldn't share a sound
        if (this.scheme[i] !== this.scheme[j] && trim(info(endWord(p[i]))[1]) === trim(info(endWord(p[j]))[1])) rhyme -= 0.25;
      rhyme = Math.max(0, rhyme);
      const comp = p.reduce((a, l) => a + comprehension(lineTagged(l)), 0) / p.length;
      const agree = p.reduce((a, l) => a + 0.5 * agrees(l[0], l[1]) + 0.5 * fits(l[1], l[2]), 0) / p.length;
      const length = p.reduce((a, l) => { const s = lineWords(l).reduce((x, w) => x + info(w)[0], 0); return a + (s >= 5 && s <= 11 ? 1 : Math.max(0, 1 - Math.abs(s - 8) / 8)); }, 0) / p.length;
      const words = p.flatMap(lineWords).filter(w => w.length > 3);
      const unique = words.length ? new Set(words).size / words.length : 1;
      const fresh = p.filter(l => !originalLines.has(lineWords(l).join(" "))).length / p.length;
      const novelty = 0.5 * unique + 0.5 * fresh;
      return { rhyme, comp, agree, length, novelty, fit: 0.35 * rhyme + 0.2 * comp + 0.15 * agree + 0.1 * length + 0.2 * novelty };
    },
    mutate(p) {
      const pairs = rhymePairs(this.scheme);
      // RHYME RESET: pick a rhyme sound that has 2+ different words, and end a whole letter-group on it
      if (Math.random() < 0.15) {
        const gs = groups(this.scheme);
        if (gs.length) {
          const g = pick(gs), pool = bySound[pick(goodSounds)], used = new Set();
          for (const i of g) {
            const choices = pool.filter(e => !used.has(last(e.part.words)) &&
              (e.role === "comp" ? fits(p[i][1], e.part) : fits(e.part, null)));
            if (!choices.length) break;
            const e = pick(choices); used.add(last(e.part.words));
            p[i] = endOn(p[i], e);
          }
        }
      }
      p.forEach((line, i) => {
        if (Math.random() >= 0.35) return;
        const x = Math.random();
        if (x < 0.4) { const v = pick(P.verb); line[0] = v.subj; line[1] = v; }      // a new WHO + DOES pair from my poems
        else if (x < 0.55) { const c = compFor(line[1]); if (c) { if (line.length > 2) line[2] = c; else line.push(c); } }   // new WHAT/WHERE that fits
        else if (x < 0.62 && line.length > 2 && fits(line[1], null)) line.pop();       // drop the WHAT/WHERE (if the verb can end a line)
        else if (x < 0.85) {                                                           // RHYME-SEEKING: rhyme with my partner line
          const pr = pairs.find(([a, b]) => a === i || b === i);
          if (pr) {
            const other = p[pr[0] === i ? pr[1] : pr[0]], pool = bySound[trim(info(endWord(other))[1])];
            const choices = pool ? pool.filter(e => last(e.part.words) !== endWord(other) &&
              (e.role === "comp" ? fits(line[1], e.part) : fits(e.part, null))) : [];
            if (choices.length) p[i] = endOn(line, pick(choices));
          }
        }
        else p[i] = this.randomLine();                                                 // a whole new line
      });
      return this.applyLocks(p);
    },
    render(line, li) {
      return line.map((pt, pi) => {
        const locked = this.locks.some(k => k.l === li && k.p === pi && k.pt === pt);
        return `<span class="ph${locked ? " locked" : ""}" data-l="${li}" data-p="${pi}" title="from “${pt.from}”">${pt.words.join(" ")}</span>`;
      }).join(" ");
    },
    toggleLock(best, l, pi) {
      const i = this.locks.findIndex(k => k.l === l && k.p === pi);
      if (i >= 0) this.locks.splice(i, 1); else this.locks.push({ l, p: pi, pt: best[l][pi] });
    },
    sources(p) { return [...new Set(p.flat().map(pt => pt.from))]; },
    tagged(p) { return p.map(lineTagged); },
    endWord,
    // shared with PART 11 (the reader's lab): the parts and the grammar rules for which ending fits which verb
    parts: P, fits, agrees, rhymeCredit,
    meters: [["rhyme", "fresh rhymes"], ["comp", "comprehension"], ["agree", "who · does · what fit"], ["length", "line length"], ["novelty", "new, not copied"]],
  };
}
const RANDOM_POEM = makeRandomPoemModel();


/* ================================ PART 8: BLACKOUT POEM LAB ================================ */
/* Blackout (or "erasure") poetry: take a page of writing and black out most of the words.
   The words left behind, read in order, become a new poem. Words never move: the new poem
   always follows the original order, left to right, top to bottom.
   GENOME: BINARY, one bit per word of my poem (1 = keep, 0 = black out). Crossover swaps whole lines.
   Generation 0 keeps random scattered words, so it starts as nonsense.

   CONNECTION TO CLASS: in class, a genome that broke a rule (like two queens attacking each other) either got a
   penalty in the fitness or was fixed by the operator. The first Blackout version only used penalties
   and still reached 1.00 on nonsense, so this version FIXES the genome instead ("repair"), and the
   fitness only has to judge poems that are already grammatical.

   GRAMMAR FROM spaCy: every word knows its role (subject, object, ...) and which word it hangs on.
   The mutation operator REPAIRS each line it touches (see BLACKOUT.repair), so kept words come with
   what they need: a verb with its subject, "the" with its noun, "to" with its verb, "does" with "not know".

   FITNESS
     full sentences  50%  every kept line is a whole clause: a subject + a real (finite) verb, ending cleanly,
                          in ONE connected piece, with no run-ons, dangling "if/like/that" openers,
                          or verbs left hanging ("the nights tasted" → needs "like freedom")
     shape & arc     20%  8-20 words, 3-6 lines of about 4+ words, starting early in the poem and ending late
     real erasure    15%  no long untouched runs (just copying), no repeated lines, at most 40% kept
     meaning words   15%  at least half the kept words are nouns, verbs, adjectives or adverbs */

const SING_SUBJ = new Set(["he", "she", "it", "this", "that", "everything", "everyone", "nothing", "one", "who"]);
const PLUR_SUBJ = new Set(["i", "you", "we", "they", "these", "those"]);
function sentenceShape(tl) {                         // tl = [[word, part of speech, detailed tag], ...]
  if (!tl.length) return 0;
  const t = tl.map(x => x[1]), tag = tl.map(x => x[2]);
  const v = t.findIndex(p => p === "VERB" || p === "AUX");
  let subjOk = 0, finite = 0, agree = 0;
  if (v > 0) {
    let s = v - 1;
    while (s > 0 && (t[s] === "ADV" || t[s] === "PART")) s--;          // "he never sold", "it does not"
    if (["NOUN", "PROPN", "PRON"].includes(t[s]) && tag[s] !== "PRP$") {
      // everything before the subject must belong to it: "the old fig", "my mother", "and i"
      // (so "the flow nature the truth remains" or "me hardship comes" do not count as a subject)
      let k = 0;
      if (["CCONJ", "SCONJ", "ADV", "INTJ"].includes(t[0]) && s > 0) k = 1;
      if (k < s && (t[k] === "DET" || tag[k] === "PRP$")) k++;
      while (k < s && ["ADJ", "NUM", "NOUN", "PROPN"].includes(t[k])) k++;
      const leadOk = s === 0 || (s === 1 && ["CCONJ", "SCONJ", "ADV", "INTJ"].includes(t[0]));   // "i", "and i"
      const isQuestionWord = ["WDT", "WP", "WP$"].includes(tag[s]);                            // "that", "who", "what"
      subjOk = k === s && (t[s] !== "PRON" || leadOk) && !isQuestionWord ? 1 : 0.3;
      let e = v;                                                     // the verb group: "has been taken", "will go"
      while (e + 1 < t.length && ["AUX", "VERB", "PART", "ADV"].includes(t[e + 1])) e++;
      const fv = [...Array(e - v + 1).keys()].map(k => v + k).find(k => ["VBZ", "VBP", "VBD", "MD"].includes(tag[k]));
      // the verb group itself must be grammatical: one finite verb ("it's cannot" fails),
      // a plain verb after can/must/will ("could ends" fails), no two main verbs in a row ("envy inherit" fails)
      const group = [...Array(e - v + 1).keys()].map(k => v + k);
      const finites = group.filter(k => ["VBZ", "VBP", "VBD", "MD"].includes(tag[k])).length;
      let groupOk = finites === 1;
      for (const k of group) {
        if (tag[k] === "MD") {
          let n = k + 1;
          while (n <= e && (t[n] === "ADV" || (t[n] === "PART" && tag[n] !== "TO"))) n++;
          if (n <= e && tag[n] !== "VB") groupOk = false;
        }
        if (k > v && t[k] === "VERB" && t[k - 1] === "VERB") groupOk = false;
      }
      if (fv !== undefined) {
        finite = groupOk ? 1 : 0.3;
        const word = tl[s][0], stag = tag[s], vtag = tag[fv];
        const singular = SING_SUBJ.has(word) || stag === "NN" || stag === "NNP";
        const plural = PLUR_SUBJ.has(word) || stag === "NNS" || stag === "NNPS";
        agree = vtag === "VBZ" ? +singular : vtag === "VBP" ? +plural : 1;
      }
    }
  }
  let end = GOOD_END_TAGS.has(last(t)) && !["PRP$", "DT", "WDT", "TO", "MD", "IN", "CC"].includes(last(tag)) ? 1 : 0;
  // a second "i / we / they / he / she" after the verb starts a new sentence in the middle ("i think i", "must you remain")
  const NOM = new Set(["i", "we", "they", "he", "she"]);
  if (v >= 0) for (let k = v + 1; k < tl.length; k++)
    if ((NOM.has(tl[k][0].toLowerCase()) || (t[k - 1] === "AUX" && tl[k][0] === "you")) && !["CCONJ", "SCONJ"].includes(t[k - 1])) end = 0;
  let ok = 0;
  for (let i = 0; i < t.length - 1; i++) ok += (POS_PAIRS[t[i] + ">" + t[i + 1]] || 0) >= 2;
  const order = t.length > 1 ? ok / (t.length - 1) : 1;
  const score = 0.25 * subjOk + 0.15 * finite + 0.15 * agree + 0.15 * end + 0.3 * order;
  return tl.length === 1 ? score / 2 : tl.length === 2 ? score * 0.85 : score;   // short lines can't say much
}


/* BLACKOUT, version 2: grammar-safe erasure.
   Every word of my poem knows its grammar role and which word it hangs on (its HEAD), from spaCy.
   A "repair" step runs after every random change, so a blackout can only keep words in a way that stays grammatical:
     1. keep a word  →  keep the word it hangs on   ("teapot" keeps "shattered"; "the" keeps "teapot")
     2. keep a word  →  keep the parts it can't live without: its subject, its object, the noun after a preposition,
                         "the"/"his" before a noun, the "to" of "to break", the particle of "look out"
     3. a clause with its own subject ("i bought …", "that should never meet") can stand alone, so rule 1 stops there.
   The words still read in the poem's original order, left to right, top to bottom: a blackout never moves a word. */
const NEEDS = new Set(["nsubj", "nsubjpass", "expl", "dobj", "pobj", "attr", "acomp", "det", "poss", "case", "prt", "neg",
                       "auxpass", "xcomp", "ccomp", "quantmod"]);   // "been put", "began TO TAKE SHAPE", "they claim YOU MAY BE"
const CLAUSE_DEPS = new Set(["ccomp", "advcl", "conj", "parataxis"]);   // NOT "relcl": "who dies" needs its "he"
const FINITE = new Set(["VBZ", "VBP", "VBD", "MD"]);
const LINKING = /^(tast|sound|seem|smell|felt|feel|became|become|appear|grew|grow)/;

const BLACKOUT = {
  name: "blackout", popSize: 80, gensPerFrame: 2, maxGens: 600, scheme: null,
  setup(poemIndex) {
    const poem = MY_POEMS[+poemIndex || 0];
    const all = poem.tagged.filter(l => l.length);
    // THE PAGE: 14 lines of the poem. A long poem (like "Power") gets a different page each run, so each run
    // erases different writing; opts.first keeps the opening page (used to build the gallery)
    this.offset = all.length > 14 && !(arguments[1] && arguments[1].first) ? rand(all.length - 13) : 0;
    this.src = all.slice(this.offset, this.offset + 14);
    this.pageNote = all.length > 14 ? `lines ${this.offset + 1}–${this.offset + this.src.length} of ${all.length}` : "the whole poem";
    this.title = poem.title;
    // for each line: children lists, and which words may stand alone (the main word, or a clause with its own subject)
    this.kids = this.src.map(l => l.map((_, i) => l.map((w, j) => j).filter(j => l[j][4] === i)));
    this.free = this.src.map((l, li) => l.map((w, i) => w[4] < 0 ||
      (CLAUSE_DEPS.has(w[3]) && (w[1] === "VERB" || w[1] === "AUX") &&
       this.kids[li][i].some(j => l[j][3].startsWith("nsubj") && !["WDT", "WP"].includes(l[j][2])))));   // "that felt real" can't stand alone
    this.endsQ = poem.lines.filter(x => x.trim()).slice(this.offset, this.offset + 14).map(x => x.trim().endsWith("?"));
  },
  repair(bits, li) {                                  // make one line grammatical (rules 1-3 above)
    const l = this.src[li], kids = this.kids[li], free = this.free[li];
    let changed = true;
    while (changed) {
      changed = false;
      l.forEach((w, i) => {
        if (!bits[i]) return;
        if (!free[i] && w[4] >= 0 && !bits[w[4]]) { bits[w[4]] = 1; changed = true; }                 // rule 1
        for (const j of kids[i]) {
          const subjAt = kids[i].find(k => l[k][3].startsWith("nsubj"));
          const need = NEEDS.has(l[j][3]) || (l[j][3] === "aux" && (l[j][2] === "TO" || l[j][2] === "MD")) ||   // rule 2: "to", "may", "could"
                       (l[j][3].startsWith("aux") && subjAt !== undefined && j < subjAt) ||                     // "does" in "does time pass?"
                       l[j][2] === "WRB" ||                                                                     // how / why / where
                       (l[j][3] === "aux" && l[i][2] === "VB" && FINITE.has(l[j][2])) ||                       // "does not KNOW", "didn't HAGGLE"
                       (l[j][3] === "mark" && (!free[i] || (l[i][4] >= 0 && bits[l[i][4]]))) ||                 // "I wonder IF you…"
                       (l[j][3] === "cc" && kids[i].some(k => bits[k] && l[k][3] === "conj"));        // "and" when a 2nd item is kept
          if (need && !bits[j] && (!free[j] || ["ccomp", "xcomp"].includes(l[j][3]))) { bits[j] = 1; changed = true; }
        }
      });
    }
    return bits;
  },
  erase(bits, li, i) {                                // black out a word, its whole branch, and anything that needed it
    const l = this.src[li];
    while (!this.free[li][i] && l[i][4] >= 0 && (NEEDS.has(l[i][3]) || (l[i][3] === "aux" && l[i][2] === "TO"))) i = l[i][4];
    const stack = [i];
    while (stack.length) { const k = stack.pop(); bits[k] = 0; for (const c of this.kids[li][k]) if (!this.free[li][c]) stack.push(c); }
    return bits;
  },
  random() {                                          // generation 0: scattered random words, like a first messy try
    return this.src.map(l => l.map(() => (Math.random() < 0.25 ? 1 : 0)));
  },
  isClosed(bits, li) { const c = this.repair([...bits], li); return c.every((b, i) => b === bits[i]); },
  kept(p) { return p.map((bits, li) => this.src[li].filter((_, wi) => bits[wi])).filter(l => l.length); },
  lineSense(tl, closed) {                             // 1 = a full clause: a subject and a real (finite) verb, ending cleanly
    const contraction = w => /'(ve|ll|m|re|d|s)$/.test(w[0]);
    const hasSubj = tl.some(w => w[3].startsWith("nsubj") || w[3] === "expl" || w[5]);
    const finite = tl.some(w => FINITE.has(w[2]) || (contraction(w) && w[1] === "PRON"));
    const lastDep = last(tl)[3];
    const endOk = !["det", "poss", "cc", "mark", "prep", "aux", "case"].includes(lastDep) &&
                  !(last(tl)[1] === "AUX" && tl.length > 1 && last(tl)[3] === "ROOT");    // "everything is" stops too soon
    let s = (hasSubj ? 0.4 : 0) + (finite ? 0.4 : 0) + (endOk ? 0.2 : 0);
    if (tl.length === 1) s *= 0.4; else if (tl.length === 2) s *= 0.8;   // one or two words can't say much
    // ONE piece: every kept word except the top one must hang on another kept word ("failed … who I am" is two pieces glued)
    const tops = tl.filter(w => w[4] < 0 || !tl.includes(this.cur[w[4]])).length;
    if (tops > 1) s *= 0.5;
    // a piece cut out of the middle of a sentence that starts with who/what/which reads as a fragment ("who I am")
    const top = tl.find(w => w[4] < 0 || !tl.includes(this.cur[w[4]]));
    if (top && top[3] !== "ROOT" && ["WP", "WDT"].includes(tl[0][2]) && tl[0] !== top) s *= 0.5;
    // run-on: two subjects with their own verbs and nothing to join them ("this fig rests I never washed")
    const subjects = tl.filter(w => w[3].startsWith("nsubj") || w[5]).length;
    const joiners = tl.some(w => ["cc", "mark"].includes(w[3]) || ["WRB", "WP", "WDT"].includes(w[2]));
    if (subjects > 1 && !joiners) s *= 0.6;
    // a noun tacked onto a verb as if it were a second verb ("the bygones dissolve wisps")
    if (tl.some(w => w[3] === "conj" && w[1] === "NOUN" && tl.includes(this.cur[w[4]]) && ["VERB", "AUX"].includes(this.cur[w[4]][1]))) s *= 0.5;
    // a flipped question ("do I sink") must start with its question word or helper: "How much further do I sink?"
    const sIdx = tl.findIndex(w => w[3].startsWith("nsubj"));
    const inverted = sIdx > 0 && tl.slice(0, sIdx).some(w => w[3].startsWith("aux") && FINITE.has(w[2]) || (w[1] === "AUX" && w[3] === "ROOT"));
    if (inverted && !(tl[0][1] === "AUX" || ["WRB", "WP", "WDT"].includes(tl[0][2]) || tl[0][3] === "advcl" || tl[0][1] === "CCONJ")) s *= 0.5;
    // a line can't open with a joining word straight into a new subject ("For I belonged", "Like it was nothing")
    if (tl.length > 1 && ["IN"].includes(tl[0][2]) && tl[1][3].startsWith("nsubj")) s *= 0.6;
    // every kept verb that tells the tense needs its own subject ("…the thing WAS love" has none); a 2nd verb may share one
    for (const w of tl) {
      if (!FINITE.has(w[2]) || w[3].startsWith("aux") || w[5]) continue;
      if (w[3] === "conj" && tl.includes(this.cur[w[4]])) continue;
      if (!tl.some(k => this.cur[k[4]] === w && (k[3].startsWith("nsubj") || k[3] === "expl" || k[5]))) { s *= 0.5; break; }
    }
    // ending on "be / is / was" with nothing after it ("You may be")
    if (tl.length > 1 && last(tl)[1] === "AUX" && last(tl)[3] !== "aux" && !tl.some(w => ["acomp", "attr"].includes(w[3]))) s *= 0.6;
    // linking verbs need what comes after them: "the nights tasted" → "the nights tasted LIKE FREEDOM"
    if (tl.some(w => LINKING.test(w[0]) && w[1] === "VERB" && !tl.some(k => this.cur[k[4]] === w && tl.indexOf(k) > tl.indexOf(w)))) s *= 0.6;
    // no dangling opener: "if you resent…", "like it was nothing", "that longing was…" start a sentence that never finishes
    if (tl.some(w => w[3] === "mark" && tl.includes(this.cur[w[4]]) && this.cur[w[4]][4] >= 0 && !tl.includes(this.cur[this.cur[w[4]][4]]))) s *= 0.6;
    return closed ? s : s * 0.3;                         // broken grammar (a word kept without what it needs) scores low
  },
  score(p) {
    const K = this.kept(p), words = K.flat(), n = words.length, total = this.src.flat().length;
    const idx = p.map((b, li) => b.some(x => x) ? li : -1).filter(x => x >= 0);
    const comp = idx.length ? idx.reduce((a, li) => { this.cur = this.src[li];
      return a + this.lineSense(this.src[li].filter((_, wi) => p[li][wi]), this.isClosed(p[li], li)); }, 0) / idx.length : 0;
    // an arc: the kept lines travel through the poem, from its first third to its last third
    const arc = idx.length ? ((idx[0] < this.src.length / 3) + (last(idx) >= (2 * this.src.length) / 3)) / 2 : 0;
    const rich = K.length ? Math.min(1, (n / K.length) / 4) : 0;            // about 4+ words a line
    const length = n >= 8 && n <= 20 ? 1 : Math.max(0, 1 - Math.abs(n - 14) / 14);
    const lines = K.length >= 3 && K.length <= 6 ? 1 : K.length === 2 ? 0.6 : K.length > 6 ? 0.7 : 0.2;
    let copied = 0;                                    // a real erasure: no long untouched runs, no repeated lines
    for (const bits of p) { let run = 0; for (const b of bits) { run = b ? run + 1 : 0; if (run > 8) copied++; } }
    const unique = new Set(K.map(l => l.map(w => w[0]).join(" "))).size / (K.length || 1);
    const erasure = n ? (1 - copied / n) * unique * (n / total <= 0.4 ? 1 : 0.5) : 0;
    const content = n ? Math.min(1, (words.filter(w => CONTENT_TAGS.has(w[1])).length / n) / 0.5) : 0;
    const shape = 0.3 * length + 0.25 * lines + 0.25 * arc + 0.2 * rich;
    return { comp, shape, erasure, content, fit: 0.5 * comp + 0.2 * shape + 0.15 * erasure + 0.15 * content };
  },
  mutate(p) {
    p.forEach((bits, li) => {
      if (Math.random() >= 0.3 || !bits.length) return;
      const x = Math.random(), i = rand(bits.length);
      if (x < 0.45) bits[i] = 1;                       // uncover a word (and what it needs)
      else if (x < 0.85) this.erase(bits, li, i);      // black out a word and its branch
      else bits.fill(0);                               // black out the whole line
      this.repair(bits, li);
    });
    return p;
  },
  show(words) { return words.map(w => (w[0] === "i" ? "I" : w[0].replace(/^i'/, "I'"))); },
  read(p) {                                           // the finished poem: capital letter, and "?" where my line asked a question
    return p.map((bits, li) => {
      const ws = this.src[li].filter((_, wi) => bits[wi]); if (!ws.length) return null;
      const t = this.show(ws); t[0] = t[0][0].toUpperCase() + t[0].slice(1);
      const asks = this.endsQ[li] && (["AUX"].includes(ws[0][1]) || ws[0][2] === "WRB" || ws[0][2] === "WP");
      return t.join(" ") + (asks ? "?" : "");
    }).filter(Boolean);
  },
  renderPoem(best) {
    const page = this.src.map((l, li) => this.show(l).map((w, wi) => best[li][wi] ? `<span class="kw">${w}</span>` : `<span class="bo">${w}</span>`).join(" ")).join("<br>");
    const poem = this.read(best).join("<br>");
    return `<div class="page-note">this run’s page: ${this.pageNote}</div><div class="page-text">${page}</div><div class="bo-result"><span class="label">the blackout poem reads</span>${poem || "…"}</div>`;
  },
  signature(p) { return p.flatMap((bits, li) => bits.map((b, wi) => (b ? (this.offset + li) + ":" + wi : null)).filter(Boolean)); },   // for novelty
  meters: [["comp", "full sentences"], ["shape", "shape & arc"], ["erasure", "a real erasure"], ["content", "meaning words"]],
};


/* =================== PART 9: SCORECARD and ME VS. THE MACHINE (the same judge) =================== */
/* JUDGE: one set of measurements used on my poems AND on evolved poems:
     rhyme          how often a line's last word rhymes (perfect or near) with one of the next 3 lines
     fresh rhymes   of those rhymes, how many use at least one uncommon word
     comprehension  Part 6, averaged over the lines
     word variety   different words / all words
     uncommon words longer words that are rare in everyday English
     steady length  1 = every line has the same number of syllables */

function judge(lines) {                              // lines = [[[word, tag], ...], ...]
  lines = lines.filter(l => l.length);
  const info = w => WORD_INFO[w] || [1, "~" + w, 3];
  const ends = lines.map(l => last(l)[0]);
  const syl = lines.map(l => l.reduce((s, w) => s + info(w[0])[0], 0));
  const avg = syl.reduce((a, b) => a + b, 0) / syl.length;
  const sd = Math.sqrt(syl.reduce((a, b) => a + (b - avg) ** 2, 0) / syl.length);
  let rhyming = 0, fresh = 0;
  ends.forEach((w, i) => {
    for (let j = i + 1; j <= i + 3 && j < ends.length; j++) {
      const a = info(w), b = info(ends[j]);
      if (w !== ends[j] && (perfectRhyme(a[1], b[1]) || slantRhyme(a[1], b[1]))) { rhyming++; if (a[2] < 5 || b[2] < 5) fresh++; break; }
    }
  });
  const words = lines.flat().map(w => w[0]);
  const content = words.filter(w => w.length > 3);
  return {
    rhyme: rhyming / Math.max(1, ends.length - 1),
    freshRhyme: rhyming ? fresh / rhyming : 0,
    comp: lines.reduce((a, l) => a + comprehension(l), 0) / lines.length,
    variety: new Set(words).size / words.length,
    freshWords: content.filter(w => info(w)[2] < 4).length / Math.max(1, content.length),
    steady: clamp01(1 - sd / avg),
    avgSyllables: avg,
  };
}
const JUDGE_LABELS = [["rhyme", "rhyme"], ["freshRhyme", "fresh rhymes"], ["comp", "comprehension"], ["variety", "word variety"], ["freshWords", "uncommon words"], ["steady", "steady line length"]];

function scorePoem(poem) {
  const lines = poem.tagged.filter(l => l.length), words = lines.map(l => l.map(w => w[0]));
  const scores = judge(lines);
  const ends = words.map(l => last(l));
  const lineCounts = {}; words.forEach(l => { const k = l.join(" "); lineCounts[k] = (lineCounts[k] || 0) + 1; });
  scores.repetition = words.filter(l => lineCounts[l.join(" ")] > 1).length / words.length;
  const endCounts = {}; ends.forEach(w => endCounts[w] = (endCounts[w] || 0) + 1);
  const [topEnd, topEndCount] = Object.entries(endCounts).sort((a, b) => b[1] - a[1])[0];
  const info = w => WORD_INFO[w] || [1, "~" + w, 3];
  const soundCounts = {}; ends.forEach(w => { const s = info(w)[1].replace(/( (S|Z|D|T))+$/, ""); soundCounts[s] = (soundCounts[s] || 0) + 1; });
  const topSound = Math.max(...Object.values(soundCounts));
  // FORM DETECTIVE: recognize forms from their patterns alone
  let form = "free verse";
  const L = words.map(l => l.join(" "));
  const pantoumHits = L.length >= 8 ? [...Array(Math.floor(L.length / 4) - 1).keys()].filter(b => L[b * 4 + 1] === L[b * 4 + 4] && L[b * 4 + 3] === L[b * 4 + 6]).length : 0;
  const evenEnds = ends.filter((w, i) => i % 2 === 1);
  let couplets = 0;                                  // lines 1-2, 3-4, 5-6... rhyming with each other
  for (let i = 0; i + 1 < ends.length; i += 2) { const a = info(ends[i])[1], b = info(ends[i + 1])[1]; couplets += perfectRhyme(a, b) || slantRhyme(a, b); }
  const coupletShare = couplets / Math.floor(ends.length / 2);
  if (pantoumHits >= 2) form = "pantoum";
  else if (topEndCount >= 4 && evenEnds.filter(w => w === topEnd).length >= evenEnds.length * 0.6) form = "ghazal";
  else if (Object.values(lineCounts).some(c => c >= 4)) form = "spoken word with a refrain";
  else if (topSound >= L.length * 0.4) form = "monorhyme";
  else if (coupletShare >= 0.6) form = "rhyming couplets";
  else if (scores.rhyme > 0.3) form = "spoken word";
  else if (scores.rhyme > 0.15) form = "free verse with rhyme";
  return { lines: L.length, avgSyllables: scores.avgSyllables, scores, form, radif: topEndCount >= 4 ? topEnd : null, topEndCount };
}


/* ===================== PART 10: drawing the labs on the page, and the home demo ===================== */

/* NOVELTY SEARCH: without it, the same poem and the same settings converge to (almost) the same answer every run,
   because a strong fitness function has only a few best poems. Each lab keeps an ARCHIVE of your finished poems,
   and a new poem earns "novelty" for being different from them (sharing under half of its words = full credit).
   fitness = 85% the lab's own score + 15% novelty. On a first run the archive is empty, so nothing changes. */
const ARCHIVE = {};
function makeLab(id, model, themeSelect) {
  const $ = s => document.getElementById(id + "-" + s);
  if (!$("go")) return null;
  let pop, gen = 0, timer = null, bestSoFar = 0, log = [], best = null, lastFit = 0;
  const akey = () => model.name + "|" + (themeSelect ? themeSelect.value : "");
  const sig = p => new Set((model.signature ? model.signature(p) : p.flat().flatMap(x => (x && x.words ? x.words : [x]))).map(String));
  function novelty(p) {
    const arc = ARCHIVE[akey()] || [];
    if (!arc.length) return 1;
    const s = sig(p);
    let most = 0;
    for (const a of arc) { let both = 0; for (const w of s) if (a.has(w)) both++; most = Math.max(most, both / ((s.size + a.size - both) || 1)); }
    return clamp01((1 - most) / 0.5);                       // Jaccard similarity: shares less than half -> fully new
  }
  const S = p => { const s = model.score(p), n = novelty(p); return { ...s, novel: n, fit: 0.85 * s.fit + 0.15 * n }; };
  function remember() {                                    // put the finished poem in the archive (keep the last 8)
    if (!best || gen === 0) return;
    (ARCHIVE[akey()] ||= []).push(sig(best));
    if (ARCHIVE[akey()].length > 8) ARCHIVE[akey()].shift();
  }

  function reset(opts = {}) {
    stop();
    remember();
    model.setup(themeSelect ? themeSelect.value : null, opts);
    model._m = null;
    pop = Array.from({ length: model.popSize }, () => model.random());
    gen = 0; bestSoFar = 0; log = [];
    $("log").innerHTML = "<b>improvement log</b><div>press Evolve to start</div>";
    draw();
  }

  function draw() {
    const score = S;
    best = GA.best(pop, score);
    const sc = score(best);
    if (model.renderPoem) $("poem").innerHTML = model.renderPoem(best);
    else {
      const scheme = model.scheme, ok = new Set();
      if (scheme) {
        const end = model.endWord || (l => last(l));
        for (const [i, j] of rhymePairs(scheme)) {
          const a = end(best[i]), b = end(best[j]);
          const ra = model.W ? model.W.table[a].rhyme : (WORD_INFO[a] || [])[1];
          const rb = model.W ? model.W.table[b].rhyme : (WORD_INFO[b] || [])[1];
          if (a !== b && (perfectRhyme(ra, rb) || (!model.W && slantRhyme(ra, rb)))) { ok.add(i); ok.add(j); }
        }
      }
      let html = "";
      best.forEach((line, i) => {
        if (model.name === "sonnet" && i % 4 === 0) html += i ? '</div><div class="quatrain">' : '<div class="quatrain">';
        const words = model.render ? model.render(line, i) : line.join(" ");
        const letter = scheme ? `<span class="rl ${ok.has(i) ? "ok" : ""}">${scheme[i] === "x" ? "·" : scheme[i].toUpperCase()}</span>` : "";
        let count = "";
        if (model.W) { const n = syllables(line, model.W.table), t = model.targets[i]; count = `<span class="syl ${n === t ? "ok" : ""}">${n}/${t}</span>`; }
        const indent = model.name === "limerick" && (i === 2 || i === 3) ? " b" : "";
        html += `<div class="line${indent}"><span>${letter}${words}</span>${count}</div>`;
      });
      if (model.name === "sonnet") html += "</div>";
      $("poem").innerHTML = html;
    }
    if (model.sources && $("sources")) $("sources").textContent = "phrases from: " + model.sources(best).join(" · ");
    $("gen").textContent = gen;
    for (const [key] of [...model.meters, ["novel"]]) {
      if (!$("m-" + key)) continue;
      $("m-" + key).style.width = (sc[key] * 100) + "%"; $("v-" + key).textContent = sc[key].toFixed(2);
    }
    $("m-fit").style.width = (sc.fit * 100) + "%";
    $("v-fit").textContent = sc.fit.toFixed(2);
    if (sc.fit > bestSoFar + 0.004) {
      bestSoFar = sc.fit;
      const parts = model.meters.slice(0, 3).map(([k, label]) => `${label} ${sc[k].toFixed(2)}`).join(" · ");
      log.unshift(`gen ${gen}: <span class="up">fitness ${sc.fit.toFixed(2)}</span> · ${parts}`);
      log = log.slice(0, 6);
      $("log").innerHTML = "<b>improvement log</b>" + log.map(x => `<div>${x}</div>`).join("");
    }
    lastFit = sc.fit;
    return sc.fit;
  }

  function stop() { clearInterval(timer); timer = null; $("go").textContent = "▶ Evolve"; }
  function run() {
    if (timer) return stop();
    if (gen > 0 && (lastFit >= 0.99 || gen >= model.maxGens)) reset();   // finished? start a NEW run, pushed away from this one
    $("go").textContent = "❚❚ Pause";
    const score = S, mutate = p => model.mutate(p);
    timer = setInterval(() => {
      for (let k = 0; k < model.gensPerFrame; k++) { pop = GA.step(pop, score, mutate); gen++; }
      if (draw() >= 0.99 || gen >= model.maxGens) stop();
    }, 40);
  }

  $("go").onclick = run;
  $("reset").onclick = () => reset();
  if (themeSelect) themeSelect.onchange = () => reset();
  reset();
  return { reset, run, stop, getBest: () => best, redraw: draw };
}

function drawScorecard() {
  const box = document.getElementById("scorecard-results");
  const labels = JUDGE_LABELS.slice(0, 3).concat([["repetition", "repetition"]], JUDGE_LABELS.slice(3));
  box.innerHTML = MY_POEMS.map(poem => {
    const r = scorePoem(poem);
    const match = poem.form.startsWith(r.form) || poem.form === r.form;
    return `<article class="score-card">
      <div class="score-top"><h3>${poem.title}</h3><span class="pill">${r.lines} lines · ${r.avgSyllables.toFixed(1)} syllables/line</span></div>
      <p class="detect">The program’s guess: <b>${r.form}</b> ${match ? '<span class="match">✓ matches what I call it</span>' : `<span class="nomatch">I call it ${poem.form}</span>`}
      ${r.radif ? `<br><span class="note">ends on “${r.radif}” ${r.topEndCount} times</span>` : ""}</p>
      ${labels.map(([k, label]) => `<div class="meter"><div class="top"><span>${label}</span><span>${r.scores[k].toFixed(2)}</span></div><div class="track"><div class="fill" style="width:${r.scores[k] * 100}%"></div></div></div>`).join("")}
    </article>`;
  }).join("");
}

// ---------- ME VS. THE MACHINE ----------
function setupCompete() {
  const sel = document.getElementById("c-poem");
  if (!sel) return;
  sel.innerHTML = MY_POEMS.map((p, i) => `<option value="${i}">${p.title}</option>`).join("");
  let start = 0, mine = [];
  const machine = makeRandomPoemModel();
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  function pickExcerpt(randomStart) {
    const lines = MY_POEMS[+sel.value].lines.filter(l => l.trim());
    const tagged = MY_POEMS[+sel.value].tagged.filter(l => l.length);
    start = randomStart ? rand(Math.max(1, lines.length - 3)) : 0;
    mine = tagged.slice(start, start + 4);
    document.getElementById("c-mine").innerHTML = lines.slice(start, start + 4).map(esc).join("<br>");
    document.getElementById("c-machine").innerHTML = '<span class="note">press “Let the machine write” →</span>';
    document.getElementById("c-results").innerHTML = "";
  }
  function fight() {
    const btn = document.getElementById("c-fight");
    btn.disabled = true;
    machine.setup(null, { lines: 4, scheme: pick(["abab", "aabb", "abba"]) });
    let pop = Array.from({ length: machine.popSize }, () => machine.random()), gen = 0;
    const score = p => machine.score(p), mutate = p => machine.mutate(p);
    const tick = () => {
      for (let k = 0; k < 15; k++) { pop = GA.step(pop, score, mutate); gen++; }
      const best = GA.best(pop, score);
      document.getElementById("c-machine").innerHTML = best.map(l => l.flatMap(ph => ph.words).join(" ")).join("<br>") + `<br><span class="note">generation ${gen}</span>`;
      if (score(best).fit < 0.99 && gen < 600) return setTimeout(tick, 16);
      btn.disabled = false;
      const a = judge(mine), b = judge(machine.tagged(best));
      let me = 0, it = 0;
      const rows = JUDGE_LABELS.map(([k, label]) => {
        const win = Math.abs(a[k] - b[k]) < 0.02 ? "tie" : a[k] > b[k] ? "me" : "machine";
        if (win === "me") me++; if (win === "machine") it++;
        return `<tr><td>${label}</td><td class="${win === "me" ? "win" : ""}">${a[k].toFixed(2)}</td><td class="${win === "machine" ? "win" : ""}">${b[k].toFixed(2)}</td><td>${win === "tie" ? "tie" : win === "me" ? "me ✓" : "machine ✓"}</td></tr>`;
      }).join("");
      document.getElementById("c-results").innerHTML = `<table class="labs vs"><tr><th>the judge measures</th><th>my lines</th><th>the machine</th><th>winner</th></tr>${rows}</table>
        <p class="tally"><b>The judge: me ${me} · machine ${it}.</b> The machine was evolved to please exactly this judge, so it usually wins on numbers. But the judge can count rhymes and grammar, not what a line <i>means</i> or how it feels.</p>
        <div class="reader"><b>Final round, the reader’s vote:</b> which one moves you more?
          <div class="controls"><button class="primary" data-vote="me">My lines</button><button data-vote="machine">The machine’s poem</button></div>
          <p class="note" id="c-vote"></p></div>`;
      for (const v of document.querySelectorAll("[data-vote]")) v.onclick = () => {
        const mine = v.dataset.vote === "me";
        document.getElementById("c-vote").innerHTML = `Reader’s vote: <b>${mine ? "my lines" : "the machine"}</b>. Final score: <b>me ${me + mine} · machine ${it + !mine}</b>${mine ? ". Meaning still wins." : ". The machine takes this round."}`;
        for (const x of document.querySelectorAll("[data-vote]")) x.disabled = true;
      };
    };
    tick();
  }
  sel.onchange = () => pickExcerpt(false);
  document.getElementById("c-excerpt").onclick = () => pickExcerpt(true);
  document.getElementById("c-fight").onclick = fight;
  pickExcerpt(false);
}

// ---------- HOME PAGE DEMO: a real haiku run, shown every 25 generations ----------
function setupHomeDemo() {
  const box = document.getElementById("home-poem");
  if (!box) return;
  const demo = Object.create(HAIKU);
  demo.popSize = 16;
  // start much WORSE than the lab: lines of 8-13 random words, so the first poems are far from 5-7-5,
  // and a small population, so the climb from word soup to haiku is slow enough to watch
  demo.random = function () { return this.targets.map(() => Array.from({ length: 8 + rand(6) }, () => pick(this.W.all))); };
  let frames = [], i = 0, timer = null;
  function runSeason(season) {
    demo.setup(season); demo._m = null;
    let pop = Array.from({ length: demo.popSize }, () => demo.random());
    const score = p => demo.score(p), mutate = p => demo.mutate(p);
    frames = [];
    for (let gen = 0; gen <= 400; gen++) {
      if (gen % 25 === 0) {                                  // a snapshot every 25 generations...
        const b = GA.best(pop, score), f = score(b).fit, text = b.map(l => l.join(" ")).join("<br>");
        if (!frames.length || last(frames)[2] !== text) frames.push([gen, f, text]);   // ...if the poem changed
        if (f >= 0.99) break;
      }
      pop = GA.step(pop, score, mutate);
    }
    i = 0; clearInterval(timer); show(); setPaused(false);
  }
  // pause / play: freeze on the current generation so it can be read (or talked through in a presentation)
  let paused = false;
  const pauseBtn = document.getElementById("home-pause");
  function setPaused(p) {
    paused = p; clearInterval(timer);
    if (!p) timer = setInterval(show, 1700);
    if (pauseBtn) { pauseBtn.textContent = p ? "▶ play" : "❚❚ pause"; pauseBtn.setAttribute("aria-pressed", p); }
  }
  if (pauseBtn) pauseBtn.onclick = () => setPaused(!paused);
  function show() {
    const [gen, fit, text] = frames[i];
    box.style.opacity = 0;
    setTimeout(() => {
      box.innerHTML = text;
      document.getElementById("home-gen").textContent = "generation " + gen;
      document.getElementById("home-fit").textContent = "fitness " + fit.toFixed(2);
      document.getElementById("home-bar").style.width = fit * 100 + "%";
      box.style.opacity = 1;
    }, 380);
    i = i + 1 < frames.length ? i + 1 : 0;
  }
  for (const b of document.querySelectorAll(".season-btn")) b.onclick = () => {
    for (const x of document.querySelectorAll(".season-btn")) x.setAttribute("aria-pressed", x === b);
    runSeason(b.dataset.season);
  };
  runSeason("winter");
}

/* ============================ PART 11: YOUR TURN (interactive evolution of a cento) ============================ */
/* A CENTO is a poem made out of lines from other poems. Here the lines come from my ten poems. */
/* In every other lab a fitness function decides what is good. Here the READER does.
   This is INTERACTIVE EVOLUTION: the person is the fitness function.
     1. The reader clicks words in my poems that resonate with them. Each word is sorted into
        THEMES (ideas: survival, desperation), IMAGES (things you can see: spine, eyes) or DESCRIBING words.
     2. The computer grows 4 poems out of my own sentence parts that use those words.
     3. The reader chooses the one they like (SELECTION) and can lock lines to keep them.
     4. The computer makes 200 children of that poem (MUTATION) and shows the 4 that use the
        reader's words best. Repeat for as many rounds as the reader wants.
   The computer has only two jobs: keep every line a real sentence (the same who + does + what rules
   as the Random poem lab), and work the reader's words in. What the poem means is up to the reader. */
const READER = (() => {
  const R = RANDOM_POEM, P = R.parts;
  // endings: the WHAT/WHERE parts of my lines, plus every phrase like "down his spine" or "a cracked voice"
  const seen = new Set(), ENDS = [];
  for (const e of [...P.comp, ...SENTENCE_PARTS.phrase]) {
    const k = e.words.join(" ");
    if (!seen.has(k) && e.dtags) { seen.add(k); ENDS.push(e); }
  }
  // whole lines of my poems, exactly as I wrote them: the building blocks of a CENTO
  const LINES = [];
  MY_POEMS.forEach(p => p.tagged.forEach(tl => {
    if (tl.length >= 3 && tl.length <= 12) LINES.push({ type: "orig", words: tl.map(w => w[0]), tags: tl.map(w => w[1]), dtags: tl.map(w => w[2]),
                                                         deps: tl.map(w => w[3]), from: p.title });
  }));
  const text = l => l.type === "orig" ? l.words : [...l.v.subj.words, ...l.v.words, ...(l.end ? l.end.words : [])];
  const has = (words, w) => words.includes(w);
  const POSSESSIVE = /^(his|her|my|your|their|our|its)$/;

  // put a chosen word in place of a word of the same kind: singular noun for singular noun ("down his SPINE"),
  // plural for plural ("locked EYES"), adjective for adjective. Ideas (themes) only go where no "a / the" sits
  // in front, so we get "their desperation", never "a survival" or "the love".
  function plant(piece, w) {
    const [kind, tag] = WORD_KIND[w];
    const spots = piece.words.map((x, j) => j).filter(j => {
      if (piece.words[j] === w || piece.words.includes(w)) return false;
      if (kind === "describe") return piece.dtags[j] === "JJ" && piece.tags[j + 1] === "NOUN";
      if (piece.tags[j] !== "NOUN" || piece.dtags[j] !== tag) return false;
      if (piece.deps && !["dobj", "pobj"].includes(piece.deps[j])) return false;   // only objects: "down his ___", "saw ___", never the subject
      const before = piece.words[j - 1] || "";
      if (kind === "theme") return POSSESSIVE.test(before) || ["ADP", "VERB"].includes(piece.tags[j - 1]);
      // one thing you can see needs a word in front of it: "his spine", "a fig", never "mistaking spine"
      if (tag === "NN") return POSSESSIVE.test(before) || ["DET", "ADJ", "NUM"].includes(piece.tags[j - 1]);
      return true;
    });
    if (!spots.length) return null;
    const j = pick(spots), words = [...piece.words];
    words[j] = w;
    if (j > 0 && /^(a|an)$/.test(words[j - 1])) words[j - 1] = /^[aeiou]/.test(w) ? "an" : "a";
    return { ...piece, words, planted: w };
  }
  function endingFor(v, w) {
    const fit = ENDS.filter(e => R.fits(v, e));
    if (!fit.length) return null;
    if (w) {
      const native = fit.filter(e => has(e.words, w));
      if (native.length) return pick(native);
      for (let t = 0; t < 12; t++) { const p = plant(pick(fit), w); if (p) return p; }
    }
    return pick(fit);
  }
  function mixLine(w) {                                // a remixed line: my WHO + DOES with an ending from elsewhere
    const v = pick(P.verb);
    const end = endingFor(v, w);
    return end || R.fits(v, null) ? { type: "mix", v, end } : mixLine(w);
  }
  function origLine(w) {                               // one of my own lines that holds the word, if there is one
    const own = LINES.filter(l => has(l.words, w));
    return own.length ? pick(own) : null;
  }
  function newLine(w) {
    if (Math.random() < 0.85) { const o = origLine(w); if (o) return o; }
    if (Math.random() < 0.85) { for (let t = 0; t < 30; t++) { const p = plant(pick(LINES), w); if (p) return p; } }
    return mixLine(w);                                 // a remix only when nothing of mine can carry the word
  }
  function randomPoem(words) {
    const n = 4 + (Math.random() < 0.35 ? 1 : 0), order = [...words].sort(() => Math.random() - 0.5);
    return Array.from({ length: n }, (_, i) => newLine(order[i % Math.max(1, order.length)]));
  }
  // the computer's only opinion: does the poem use the reader's words, mostly in my own lines, without repeating itself?
  function score(p, words) {
    const all = p.map(text), flat = all.flat();
    const used = words.filter(w => flat.includes(w));
    const coverage = words.length ? Math.min(1, used.length / Math.min(words.length, p.length + 2)) : 0;
    const linesWith = all.filter(l => words.some(w => l.includes(w))).length / p.length;
    const mine = p.filter(l => l.type === "orig" && !l.planted).length / p.length;
    const keys = all.map(l => l.join(" "));
    const dup = new Set(keys).size < keys.length;
    const overused = words.some(w => flat.filter(x => x === w).length > 2);
    const sourcesN = new Set(p.map(l => l.type === "orig" ? l.from : l.v.from)).size;
    let sound = 0;
    for (let i = 0; i + 1 < all.length; i++) sound = Math.max(sound, R.rhymeCredit(last(all[i]), last(all[i + 1])));
    return coverage * 0.4 + linesWith * 0.25 + mine * 0.15 + Math.min(1, sourcesN / 3) * 0.1 + sound * 0.1 - (dup ? 0.6 : 0) - (overused ? 0.2 : 0);
  }
  function mutate(parent, words, locks) {
    const child = [...parent];
    const unused = words.filter(w => !child.map(text).flat().includes(w));
    let changed = false;
    child.forEach((l, i) => {
      if (locks.has(i) || Math.random() > 0.4) return;
      const x = Math.random(), w = unused.length && Math.random() < 0.7 ? pick(unused) : pick(words);
      if (x < 0.4) { const o = origLine(w); if (o) { child[i] = o; changed = true; } }          // another of my lines with a chosen word
      else if (x < 0.6) {                                                                        // swap a chosen word into this line
        if (l.type === "orig") { const p = plant(l, w); if (p) { child[i] = p; changed = true; } }
        else if (l.end) { const e = plant(l.end, w); if (e) { child[i] = { ...l, end: e }; changed = true; } }
      }
      else if (x < 0.75 && l.type === "mix") { const e = endingFor(l.v, w); if (e) { child[i] = { ...l, end: e }; changed = true; } }
      else if (x < 0.8) { child[i] = mixLine(w); changed = true; }                              // a remixed line (rarely)
    });
    const free = child.map((_, i) => i).filter(i => !locks.has(i));
    if (Math.random() < 0.2 && free.length > 1) {                                               // reorder two lines
      const [a, b] = [pick(free), pick(free)];
      if (a !== b) { [child[a], child[b]] = [child[b], child[a]]; changed = true; }
    }
    if (Math.random() < 0.12 && child.length < 6) { child.push(newLine(pick(words))); changed = true; }
    else if (Math.random() < 0.12 && child.length > 3 && free.length) { child.splice(pick(free), 1); changed = true; }
    return changed ? child : mutate(parent, words, locks);
  }
  const key = p => p.map(l => text(l).join(" ")).join("/");
  function bestDistinct(pool, words, n, avoid) {
    const out = [], keys = new Set(avoid ? [key(avoid)] : []);
    pool.map(p => [score(p, words), p]).sort((a, b) => b[0] - a[0]).forEach(([, p]) => {
      const k = key(p), mine = new Set(p.map(l => text(l).join(" ")));
      const tooClose = out.some(o => o.filter(l => mine.has(text(l).join(" "))).length > Math.min(o.length, p.length) - 2);
      if (out.length < n && !keys.has(k) && !tooClose) { keys.add(k); out.push(p); }
    });
    if (out.length < n) pool.forEach(p => { const k = key(p); if (out.length < n && !keys.has(k)) { keys.add(k); out.push(p); } });
    return out;
  }
  return {
    first: words => bestDistinct(Array.from({ length: 300 }, () => randomPoem(words)), words, 4),
    next: (parent, words, locks) => bestDistinct(Array.from({ length: 200 }, () => mutate(parent, words, locks)), words, 4, parent),
    lines: p => p.map(l => { const t = text(l).map(w => (w === "i" ? "I" : w.replace(/^i'/, "I'"))); t[0] = t[0][0].toUpperCase() + t[0].slice(1); return t; }),
    sources: p => [...new Set(p.flatMap(l => l.type === "orig" ? [l.from] : [l.v.from, l.end && l.end.from]).filter(Boolean))],
    kindOf: l => l.type === "orig" ? (l.planted ? "changed" : "mine") : "remix",
    score,
  };
})();

/* The four versions are four different FORMS, so the reader gets a real choice:
     A  haiku              5-7-5, built on the haiku lab (PART 3)
     B  limerick           AABBA, 8-8-5-5-8, built on the limerick lab (PART 5)
     C  free verse, ABAB   four lines of any length that rhyme ABAB, built on the sonnet lab's grammar (PART 4)
     D  cento              lines from my own poems (READER above)
   For A-C the vocabulary is that form's 500 words PLUS the reader's words. The reader's words get their own
   "theme" called "you", so the theme score from the labs now rewards using them. */
const GROW = (() => {
  const POS = { NN: "NOUN", NNS: "NOUN", JJ: "ADJ" };
  const SKIP = new Set(["kid", "kids"]);                       // words that read badly next to these themes
  const ONE = new Set(["a", "an", "one", "this", "that", "every", "each", "another"]);
  // AGREEMENT for the reader's plural words: "the eyes shine", never "that eyes" or "the eyes shines"
  function agreementErrors(p, T) {
    let bad = 0;
    for (const l of p) l.forEach((w, i) => {
      if (!(WORD_KIND[w] && WORD_KIND[w][1] === "NNS")) return;
      let j = i - 1; while (j >= 0 && T[l[j]] && T[l[j]].pos === "ADJ") j--;   // look past adjectives: "each worn eyes"
      if (ONE.has(l[j])) bad++;
      const v = l[i + 1];
      if (v && T[v] && T[v].pos === "VERB" && /[^s]s$/.test(v)) bad++;
    });
    return bad;
  }
  // too many describing words in one line ("each golden silken story always whispers")
  const crowded = (p, T) => p.filter(l => l.filter(w => ["ADJ", "ADV"].includes(T[w].pos)).length > 2 ||
                                          l.some((w, i) => i && T[w].pos === "NOUN" && T[l[i - 1]].pos === "NOUN")).length;   // "eyes spine"
  function table(type, chosen) {
    const table = {}, byPos = {}, byRhyme = {};
    const add = (w, syl, pos, theme, rhyme) => {
      table[w] = { syl, pos, theme, rhyme };
      (byPos[pos] ||= []).push(w);
      (byRhyme[pos + " " + rhyme] ||= []).push(w);
    };
    for (const w of chosen) { const info = WORD_INFO[w]; if (info) add(w, info[0], POS[WORD_KIND[w][1]] || "NOUN", "you", info[1]); }
    for (const [w, [syl, pos, th, rhyme]] of Object.entries(WORD_DATA[type].words))
      if (th === "g" && !table[w] && !SKIP.has(w)) add(w, syl, pos, "g", rhyme);
    return { table, byPos, byRhyme, all: Object.keys(table) };
  }
  const BASE = { haiku: HAIKU, limerick: LIMERICK, abab: SONNET };
  const TYPE = { haiku: "haiku", limerick: "limerick", abab: "sonnet" };
  function model(form, chosen) {
    const m = Object.create(BASE[form]);
    m.W = table(TYPE[form], chosen); m.theme = "you"; m._m = null; m.form = form;
    if (form === "abab") { m.targets = [8, 8, 8, 8]; m.scheme = "abab"; }
    const T = m.W.table;
    // use SOME of the reader's words well (2 in a haiku, 3 elsewhere) rather than cramming all of them in
    const want = Math.min(chosen.length, form === "haiku" ? 2 : 3);
    const coverage = p => { const f = p.flat(); return Math.min(1, chosen.filter(w => f.includes(w)).length / want); };
    if (form === "abab") {
      // free verse: no syllable count, just 4-9 words a line, real sentences, and an ABAB rhyme
      m.score = p => {
        const r = [[0, 2], [1, 3]].filter(([i, j]) => last(p[i]) !== last(p[j]) &&
                   (perfectRhyme(T[last(p[i])].rhyme, T[last(p[j])].rhyme) || slantRhyme(T[last(p[i])].rhyme, T[last(p[j])].rhyme))).length / 2;
        const sense = p.reduce((a, l) => a + sentenceSense(l, T), 0) / p.length;
        const len = p.filter(l => l.length >= 4 && l.length <= 9).length / p.length;
        const v = varietyScore(p, T), c = coverage(p);
        const fit = 0.3 * r + 0.3 * sense + 0.1 * len + 0.1 * v + 0.2 * c - 0.15 * agreementErrors(p, T) - 0.1 * crowded(p, T);
        return { fit: Math.max(0, fit) };
      };
    } else {
      const base = BASE[form].score;
      // the haiku lab only checks word pairs; here at least one line should be a real sentence too ("the spine trembles")
      const sense = p => form === "haiku" ? Math.max(...p.map(l => sentenceSense(l, T))) * 0.6 + p.reduce((a, l) => a + sentenceSense(l, T), 0) / p.length * 0.4 : 0;
      m.score = p => {
        const s = base.call(m, p);
        const fit = form === "haiku" ? 0.6 * s.fit + 0.25 * sense(p) + 0.15 * coverage(p) : 0.85 * s.fit + 0.15 * coverage(p);
        return { ...s, fit: Math.max(0, fit - 0.15 * agreementErrors(p, T) - 0.1 * crowded(p, T)) };
      };
    }
    // start each line with one of the reader's words already in it, so evolution begins near them
    const baseRandom = BASE[form].random;
    m.random = function () {
      const p = baseRandom.call(m);
      p.forEach(l => {
        const w = pick(chosen); if (!T[w] || Math.random() < 0.3) return;
        const same = l.map((x, j) => j).filter(j => T[l[j]].pos === T[w].pos && j < l.length - 1);   // not the rhyme word
        if (same.length) l[pick(same)] = w; else l.push(w);
      });
      return p;
    };
    return m;
  }
  const show = l => { const t = l.map(w => (w === "i" ? "I" : w)); t[0] = t[0][0].toUpperCase() + t[0].slice(1); return t; };
  const key = p => p.map(l => l.join(" ")).join("/");
  // evolve in small chunks so the page never freezes; `seed` (optional) starts from the reader's chosen poem
  async function evolve(m, gens, seed, locks) {
    const mutate = p => {
      const kept = [...locks].map(i => [i, [...p[i]]]);
      m.mutate(p);
      for (const [i, l] of kept) p[i] = l;                    // kept lines never change
      return p;
    };
    const score = p => m.score(p);
    const reroll = p => { const fresh = m.random(); p.forEach((l, i) => { if (!locks.has(i) && Math.random() < 0.5) p[i] = fresh[i]; }); return p; };
    let pop = Array.from({ length: m.popSize }, () => seed ? mutate(reroll(seed.map(l => [...l]))) : m.random());
    if (seed) pop[0] = seed.map(l => [...l]);
    for (let g = 0; g < gens; g++) {
      pop = GA.step(pop, score, mutate);
      if (g % 25 === 24) await new Promise(r => setTimeout(r, 0));
    }
    return pop.map(p => [score(p).fit, p]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  }
  const GENS = { haiku: 300, limerick: 1000, abab: 600 };
  return {
    LABEL: { haiku: "haiku · 5-7-5", limerick: "limerick · AABBA", abab: "free verse · ABAB", cento: "cento · lines from my poems" },
    async first(chosen) {
      const out = [];
      for (const form of ["haiku", "limerick", "abab"]) {
        const m = model(form, chosen);
        let best = (await evolve(m, GENS[form], null, new Set()))[0];
        if (form !== "haiku") {                                 // two independent runs, keep the better poem
          const other = (await evolve(m, GENS[form], null, new Set()))[0];
          if (m.score(other).fit > m.score(best).fit) best = other;
        }
        out.push({ form, genome: best, m });
      }
      out.push({ form: "cento", genome: READER.first(chosen)[0] });
      return out;
    },
    async next(parent, chosen, locks) {
      if (parent.form === "cento") return READER.next(parent.genome, chosen, locks).map(g => ({ form: "cento", genome: g }));
      // four short runs from the reader's poem; each child must change at least 2 lines that aren't kept,
      // compared with the parent and with the other children, so every choice is a real choice
      const free = parent.genome.length - locks.size, need = Math.min(2, free);
      const diff = (a, b) => a.filter((l, i) => l.join(" ") !== b[i].join(" ")).length;
      const out = [];
      for (let k = 0; k < 6 && out.length < 4; k++) {
        const pop = await evolve(parent.m, Math.round(GENS[parent.form] / 4), parent.genome, locks);
        const child = pop.find(p => diff(p, parent.genome) >= need && out.every(o => diff(p, o.genome) >= need)) ||
                      pop.find(p => diff(p, parent.genome) >= 1 && out.every(o => diff(p, o.genome) >= 1));
        if (child) out.push({ form: parent.form, genome: child, m: parent.m });
      }
      return out;
    },
    lines(v) { return v.form === "cento" ? READER.lines(v.genome) : v.genome.map(show); },
    // a small note beside each line: syllables for haiku and limerick, rhyme letter for ABAB, source for the cento
    notes(v) {
      if (v.form === "cento") return v.genome.map(l => ({ mine: "my line", changed: "my line, your word", remix: "remix" })[READER.kindOf(l)]);
      const T = v.m.W.table, sch = v.form === "abab" ? "ABAB" : v.form === "limerick" ? "AABBA" : "";
      return v.genome.map((l, i) => (sch ? sch[i] + " · " : "") + syllables(l, T) + " syl");
    },
  };
})();

function setupYourTurn() {
  const page = document.getElementById("y-page");
  if (!page) return;
  const sel = document.getElementById("y-poem");
  const chosen = [];                     // the reader's words, in the order they picked them
  let parent = null, round = 0, locks = new Set(), cands = [];
  const KIND_NAME = { theme: "Themes", image: "Images", describe: "Describing words" };
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // STEP 1: my poem as a page of words; the words you can pick are underlined by kind
  function drawPage() {
    const poem = MY_POEMS[+sel.value];
    page.innerHTML = poem.tagged.filter(l => l.length).map(l => l.map(w => {
      const k = WORD_KIND[w[0]], shown = w[0] === "i" ? "I" : w[0];
      if (!k) return `<span class="yx">${esc(shown)}</span>`;
      return `<button class="yw k-${k[0]}${chosen.includes(w[0]) ? " on" : ""}" data-w="${esc(w[0])}">${esc(shown)}</button>`;
    }).join(" ")).join("<br>");
  }
  function drawTray() {
    const tray = document.getElementById("y-tray");
    const groups = ["theme", "image", "describe"].map(k => {
      const ws = chosen.filter(w => WORD_KIND[w][0] === k);
      return `<div class="tray-group k-${k}"><span class="tray-label">${KIND_NAME[k]}</span>` +
        (ws.length ? ws.map(w => `<button class="chip" data-w="${esc(w)}" title="remove">${esc(w)} ×</button>`).join("")
                   : `<span class="tray-empty">none yet</span>`) + `</div>`;
    }).join("");
    tray.innerHTML = groups;
    const go = document.getElementById("y-grow");
    go.disabled = chosen.length < 2;
    go.textContent = chosen.length < 2 ? `Pick ${2 - chosen.length} more word${chosen.length ? "" : "s"}` : `🌱 Grow 4 poems from my ${chosen.length} words`;
  }
  function toggle(w) {
    const i = chosen.indexOf(w);
    if (i >= 0) chosen.splice(i, 1); else if (chosen.length < 10) chosen.push(w);
    drawPage(); drawTray();
  }
  page.addEventListener("click", e => { const b = e.target.closest(".yw"); if (b) toggle(b.dataset.w); });
  document.getElementById("y-tray").addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) toggle(b.dataset.w); });
  sel.onchange = drawPage;

  // a poem drawn with the reader's words lit up, and a small label for where each line came from
  function poemHTML(v, opts = {}) {
    const notes = GROW.notes(v);
    return GROW.lines(v).map((ws, i) => {
      const line = ws.map(w => chosen.includes(w.toLowerCase()) ? `<b>${esc(w)}</b>` : esc(w)).join(" ");
      const cls = v.form === "cento" ? "s-" + READER.kindOf(v.genome[i]) : "";
      const lock = opts.lockable ? `<button class="lk${locks.has(i) ? " on" : ""}" data-i="${i}" aria-label="keep this line">${locks.has(i) ? "kept" : "keep"}</button>` : "";
      return `<div class="pl">${lock}<span class="pt">${line}</span><span class="src ${cls}">${esc(notes[i])}</span></div>`;
    }).join("");
  }
  // STEP 2: four versions to choose from
  function showCandidates() {
    const box = document.getElementById("y-cands");
    box.innerHTML = `<p class="label y-step">${round <= 1 ? "round 1 · four forms grown from your words" : `round ${round} · ${cands.length} children of your ${GROW.LABEL[cands[0].form].split(" · ")[0]}`} — choose the one that speaks to you</p>
      <div class="cand-grid">${cands.map((p, i) => `<article class="cand"><div class="cand-top">version ${"ABCD"[i]} · ${GROW.LABEL[p.form]}</div>${poemHTML(p)}
        <button class="btn pick" data-i="${i}">Choose this one</button></article>`).join("")}</div>`;
    box.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  const growing = msg => { document.getElementById("y-cands").innerHTML = `<p class="label y-step growing">${msg}</p>`; };
  document.getElementById("y-grow").onclick = async () => {
    round = 1; parent = null; locks = new Set();
    document.getElementById("y-mine").innerHTML = "";
    growing("evolving a haiku, a limerick, a free-verse poem and a cento from your words…");
    cands = await GROW.first([...chosen]);
    showCandidates();
  };
  // STEP 3: the reader's choice becomes the parent; they lock lines, and evolution makes its children
  function showParent() {
    const words = GROW.lines(parent).flat().map(w => w.toLowerCase());
    const usedN = chosen.filter(w => words.includes(w)).length;
    const from = parent.form === "cento" ? `lines from ${READER.sources(parent.genome).map(esc).join(", ")}` : `your words plus the ${parent.form === "abab" ? "sonnet" : parent.form} lab’s 500-word vocabulary`;
    document.getElementById("y-mine").innerHTML = `
      <p class="label y-step">your ${esc(GROW.LABEL[parent.form])} · after round ${round}</p>
      <div class="mine-poem">${poemHTML(parent, { lockable: true })}</div>
      <p class="y-meta">${usedN} of your ${chosen.length} words · ${from}.
        Click <b>keep</b> on any line you love, then evolve: kept lines stay, the rest change.</p>
      <div class="y-actions">
        <button class="btn" id="y-next">↻ Evolve 4 new versions</button>
        <input id="y-name" type="text" maxlength="40" placeholder="your name (optional)" aria-label="Your name for the card">
        <button class="btn ghost" id="y-save">↓ Save as a card</button>
      </div>`;
    document.getElementById("y-next").onclick = async () => {
      round++; growing(`evolving round ${round} from your poem…`);
      cands = await GROW.next(parent, chosen, locks); showCandidates();
    };
    document.getElementById("y-save").onclick = saveCard;
  }
  document.getElementById("y-cands").addEventListener("click", e => {
    const b = e.target.closest(".pick"); if (!b) return;
    parent = cands[+b.dataset.i]; locks = new Set([...locks].filter(i => i < parent.length));
    document.getElementById("y-cands").innerHTML = "";
    showParent();
    document.getElementById("y-mine").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  document.getElementById("y-mine").addEventListener("click", e => {
    const b = e.target.closest(".lk"); if (!b) return;
    const i = +b.dataset.i; locks.has(i) ? locks.delete(i) : locks.add(i);
    showParent();
  });
  document.getElementById("y-clear").onclick = () => {
    chosen.length = 0; parent = null; round = 0; locks = new Set(); cands = [];
    document.getElementById("y-cands").innerHTML = ""; document.getElementById("y-mine").innerHTML = "";
    drawPage(); drawTray();
  };

  // the keepsake: the reader's poem drawn on a card and downloaded as a PNG
  async function saveCard() {
    if (!parent) return;
    const lines = GROW.lines(parent).map(ws => ws.join(" "));
    const name = (document.getElementById("y-name").value || "").trim();
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    x.fillStyle = "#1F2E27"; x.fillRect(0, 0, W, H);
    x.strokeStyle = "rgba(231,200,115,.55)"; x.lineWidth = 2; x.strokeRect(48, 48, W - 96, H - 96);
    x.fillStyle = "#E7C873"; x.font = "500 26px 'Space Mono', monospace";
    const formName = GROW.LABEL[parent.form].split(" · ")[0].toUpperCase();
    x.fillText(`A ${formName} GROWN FROM ${chosen.length} WORDS`, 110, 160);
    x.fillStyle = "rgba(248,249,244,.7)"; x.font = "400 22px 'Space Mono', monospace";
    x.fillText("words chosen from the poems of Ahmednoor Hassan", 110, 200);
    let size = 58; const maxW = W - 220;
    const wrap = s => { x.font = `italic 400 ${size}px Fraunces, Georgia, serif`; const out = []; let cur = "";
      for (const w of s.split(" ")) { const t = cur ? cur + " " + w : w; if (x.measureText(t).width > maxW && cur) { out.push(cur); cur = "   " + w; } else cur = t; }
      out.push(cur); return out; };
    let rows = lines.flatMap(wrap);
    while (rows.length * size * 1.4 > 780 && size > 30) { size -= 4; rows = lines.flatMap(wrap); }
    const top = 320 + Math.max(0, (780 - rows.length * size * 1.4) / 2);
    x.fillStyle = "#F8F9F4"; x.font = `italic 400 ${size}px Fraunces, Georgia, serif`;
    rows.forEach((r, k) => x.fillText(r, 110, top + k * size * 1.4));
    x.fillStyle = "#E7C873"; x.fillRect(110, H - 270, 80, 3);
    x.fillStyle = "rgba(248,249,244,.85)"; x.font = "400 24px 'Space Mono', monospace";
    x.fillText(`${name ? "words chosen by " + name : "words chosen by a reader"} · ${round} round${round > 1 ? "s" : ""} of evolution`, 110, H - 215);
    x.fillStyle = "rgba(248,249,244,.55)"; x.font = "400 20px 'Space Mono', monospace";
    x.fillText(chosen.join(" · ").slice(0, 70), 110, H - 175);
    x.fillText(`evolving poems · ahmednoorr.github.io · ${new Date().toLocaleDateString()}`, 110, H - 140);
    c.toBlob(b => { const a = document.createElement("a"); a.href = URL.createObjectURL(b);
      a.download = `my-poem-from-${chosen.slice(0, 3).join("-")}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
  }
  drawPage(); drawTray();
}

document.addEventListener("DOMContentLoaded", () => {
  makeLab("h", HAIKU, document.getElementById("h-theme"));
  makeLab("s", SONNET, document.getElementById("s-theme"));
  makeLab("l", LIMERICK, document.getElementById("l-theme"));
  const randomLab = makeLab("r", RANDOM_POEM, null);
  if (randomLab) {
    // click a word to keep its phrase; "Evolve again" builds a new poem around the kept phrases
    document.getElementById("r-poem").addEventListener("click", e => {
      const span = e.target.closest(".ph");
      if (!span) return;
      RANDOM_POEM.toggleLock(randomLab.getBest(), +span.dataset.l, +span.dataset.p);
      randomLab.redraw();
      document.getElementById("r-kept").textContent = RANDOM_POEM.locks.length ? `${RANDOM_POEM.locks.length} kept` : "";
    });
    document.getElementById("r-again").onclick = () => { randomLab.reset({ keep: true }); randomLab.run(); };
    document.getElementById("r-reset").onclick = () => { randomLab.reset(); document.getElementById("r-kept").textContent = ""; };
  }
  makeLab("b", BLACKOUT, document.getElementById("b-theme"));
  setupCompete();
  const tests = document.getElementById("run-tests");
  if (tests) tests.onclick = drawScorecard;
  setupYourTurn();
  setupHomeDemo();
});
