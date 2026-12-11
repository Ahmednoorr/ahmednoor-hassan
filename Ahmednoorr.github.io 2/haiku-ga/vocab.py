"""
vocab.py -- the words our haiku can be made from.

Every word comes with three facts:
    syllables : how many syllables it has (we counted these by hand)
    pos       : its "part of speech" (what job the word does in a sentence)
    theme     : which island theme it belongs to ("general" = fits any theme)

Parts of speech we use:
    DET  = determiner  (the, a)          -> points at a noun
    ADJ  = adjective   (cold, quiet)     -> describes a noun
    NOUN = noun        (snow, moon)      -> a thing
    VERB = verb        (falls, glows)    -> an action
    PREP = preposition (in, beneath)     -> shows where something is
    ADV  = adverb      (softly, still)   -> describes how an action happens
"""

# (word, syllables, part of speech, theme)
# 500 words. Syllable counts come from the CMU Pronouncing Dictionary (see build_words.py in my portfolio).
WORDS = [
    # ---------- general ----------
    ("the", 1, "DET", "general"), ("a", 1, "DET", "general"), ("each", 1, "DET", "general"),
    ("one", 1, "DET", "general"), ("some", 1, "DET", "general"), ("every", 3, "DET", "general"),
    ("no", 1, "DET", "general"), ("this", 1, "DET", "general"), ("in", 1, "PREP", "general"),
    ("on", 1, "PREP", "general"), ("through", 1, "PREP", "general"), ("with", 1, "PREP", "general"),
    ("beneath", 2, "PREP", "general"), ("above", 2, "PREP", "general"), ("across", 2, "PREP", "general"),
    ("under", 2, "PREP", "general"), ("over", 2, "PREP", "general"), ("into", 2, "PREP", "general"),
    ("among", 2, "PREP", "general"), ("beside", 2, "PREP", "general"), ("along", 2, "PREP", "general"),
    ("near", 1, "PREP", "general"), ("still", 1, "ADV", "general"), ("now", 1, "ADV", "general"),
    ("slowly", 2, "ADV", "general"), ("softly", 2, "ADV", "general"), ("gently", 2, "ADV", "general"),
    ("again", 2, "ADV", "general"), ("alone", 2, "ADV", "general"), ("away", 2, "ADV", "general"),
    ("once", 1, "ADV", "general"), ("almost", 2, "ADV", "general"), ("old", 1, "ADJ", "general"),
    ("small", 1, "ADJ", "general"), ("pale", 1, "ADJ", "general"), ("gray", 1, "ADJ", "general"),
    ("soft", 1, "ADJ", "general"), ("quiet", 2, "ADJ", "general"), ("silent", 2, "ADJ", "general"),
    ("golden", 2, "ADJ", "general"), ("lonely", 2, "ADJ", "general"), ("empty", 2, "ADJ", "general"),
    ("distant", 2, "ADJ", "general"), ("gentle", 2, "ADJ", "general"), ("hidden", 2, "ADJ", "general"),
    ("faint", 1, "ADJ", "general"), ("narrow", 2, "ADJ", "general"), ("tired", 2, "ADJ", "general"),
    ("bare", 1, "ADJ", "general"), ("broken", 2, "ADJ", "general"), ("thin", 1, "ADJ", "general"),
    ("wide", 1, "ADJ", "general"), ("wild", 1, "ADJ", "general"), ("deep", 1, "ADJ", "general"),
    ("clear", 1, "ADJ", "general"), ("dim", 1, "ADJ", "general"), ("slow", 1, "ADJ", "general"),
    ("sudden", 2, "ADJ", "general"), ("open", 2, "ADJ", "general"), ("ancient", 2, "ADJ", "general"),
    ("patient", 2, "ADJ", "general"), ("restless", 2, "ADJ", "general"), ("weightless", 2, "ADJ", "general"),
    ("fragile", 2, "ADJ", "general"), ("humble", 2, "ADJ", "general"), ("crooked", 2, "ADJ", "general"),
    ("worn", 1, "ADJ", "general"), ("light", 1, "NOUN", "general"), ("wind", 1, "NOUN", "general"),
    ("sky", 1, "NOUN", "general"), ("path", 1, "NOUN", "general"), ("heart", 1, "NOUN", "general"),
    ("shadow", 2, "NOUN", "general"), ("morning", 2, "NOUN", "general"), ("silence", 2, "NOUN", "general"),
    ("river", 2, "NOUN", "general"), ("stone", 1, "NOUN", "general"), ("window", 2, "NOUN", "general"),
    ("road", 1, "NOUN", "general"), ("dust", 1, "NOUN", "general"), ("mountain", 2, "NOUN", "general"),
    ("cloud", 1, "NOUN", "general"), ("field", 1, "NOUN", "general"), ("bird", 1, "NOUN", "general"),
    ("door", 1, "NOUN", "general"), ("hill", 1, "NOUN", "general"), ("valley", 2, "NOUN", "general"),
    ("smoke", 1, "NOUN", "general"), ("bell", 1, "NOUN", "general"), ("song", 1, "NOUN", "general"),
    ("voice", 1, "NOUN", "general"), ("evening", 2, "NOUN", "general"), ("garden", 2, "NOUN", "general"),
    ("bridge", 1, "NOUN", "general"), ("temple", 2, "NOUN", "general"), ("pond", 1, "NOUN", "general"),
    ("frog", 1, "NOUN", "general"), ("crow", 1, "NOUN", "general"), ("heron", 2, "NOUN", "general"),
    ("moth", 1, "NOUN", "general"), ("cricket", 2, "NOUN", "general"), ("cat", 1, "NOUN", "general"),
    ("fox", 1, "NOUN", "general"), ("deer", 1, "NOUN", "general"), ("pine", 1, "NOUN", "general"),
    ("willow", 2, "NOUN", "general"), ("moss", 1, "NOUN", "general"), ("reed", 1, "NOUN", "general"),
    ("lake", 1, "NOUN", "general"), ("ripple", 2, "NOUN", "general"), ("mist", 1, "NOUN", "general"),
    ("echo", 2, "NOUN", "general"), ("footstep", 2, "NOUN", "general"), ("teacup", 2, "NOUN", "general"),
    ("kettle", 2, "NOUN", "general"), ("roof", 1, "NOUN", "general"), ("fence", 1, "NOUN", "general"),
    ("gate", 1, "NOUN", "general"), ("well", 1, "NOUN", "general"), ("rooftop", 2, "NOUN", "general"),
    ("branch", 1, "NOUN", "general"), ("twig", 1, "NOUN", "general"), ("root", 1, "NOUN", "general"),
    ("breeze", 1, "NOUN", "general"), ("dawn", 1, "NOUN", "general"), ("dusk", 1, "NOUN", "general"),
    ("moon", 1, "NOUN", "general"), ("star", 1, "NOUN", "general"), ("sparrow", 2, "NOUN", "general"),
    ("feather", 2, "NOUN", "general"), ("falls", 1, "VERB", "general"), ("drifts", 1, "VERB", "general"),
    ("sleeps", 1, "VERB", "general"), ("waits", 1, "VERB", "general"), ("sings", 1, "VERB", "general"),
    ("fades", 1, "VERB", "general"), ("whispers", 2, "VERB", "general"), ("wanders", 2, "VERB", "general"),
    ("returns", 2, "VERB", "general"), ("rests", 1, "VERB", "general"), ("turns", 1, "VERB", "general"),
    ("calls", 1, "VERB", "general"), ("leans", 1, "VERB", "general"), ("settles", 2, "VERB", "general"),
    ("trembles", 2, "VERB", "general"), ("breathes", 1, "VERB", "general"), ("lingers", 2, "VERB", "general"),
    ("listens", 2, "VERB", "general"), ("hides", 1, "VERB", "general"), ("floats", 1, "VERB", "general"),
    ("bends", 1, "VERB", "general"), ("sways", 1, "VERB", "general"), ("glows", 1, "VERB", "general"),
    ("flickers", 2, "VERB", "general"), ("echoes", 2, "VERB", "general"), ("passes", 2, "VERB", "general"),
    ("rises", 2, "VERB", "general"), ("sinks", 1, "VERB", "general"), ("spills", 1, "VERB", "general"),
    ("shakes", 1, "VERB", "general"), ("stirs", 1, "VERB", "general"), ("bows", 1, "VERB", "general"),
    ("misty", 2, "ADJ", "general"), ("pebble", 2, "NOUN", "general"), ("glides", 1, "VERB", "general"),
    ("dusty", 2, "ADJ", "general"), ("windy", 2, "ADJ", "general"), ("boat", 1, "NOUN", "general"),
    ("chirps", 1, "VERB", "general"), ("cloudy", 2, "ADJ", "general"), ("oar", 1, "NOUN", "general"),
    ("croaks", 1, "VERB", "general"), ("sunlit", 2, "ADJ", "general"), ("net", 1, "NOUN", "general"),
    ("crawls", 1, "VERB", "general"), ("shaded", 2, "ADJ", "general"), ("web", 1, "NOUN", "general"),
    ("creeps", 1, "VERB", "general"), ("tangled", 2, "ADJ", "general"), ("spider", 2, "NOUN", "general"),
    ("flutters", 2, "VERB", "general"), ("scattered", 2, "ADJ", "general"), ("beetle", 2, "NOUN", "general"),
    ("soars", 1, "VERB", "general"), ("mossy", 2, "ADJ", "general"), ("ant", 1, "NOUN", "general"),
    ("dives", 1, "VERB", "general"), ("grassy", 2, "ADJ", "general"), ("snail", 1, "NOUN", "general"),
    ("nods", 1, "VERB", "general"), ("rocky", 2, "ADJ", "general"), ("worm", 1, "NOUN", "general"),
    ("sighs", 1, "VERB", "general"), ("muddy", 2, "ADJ", "general"), ("hawk", 1, "NOUN", "general"),
    ("wakes", 1, "VERB", "general"), ("shallow", 2, "ADJ", "general"), ("swallow", 2, "NOUN", "general"),
    ("dreams", 1, "VERB", "general"), ("finch", 1, "NOUN", "general"), ("blinks", 1, "VERB", "general"),
    ("purple", 2, "ADJ", "general"), ("wren", 1, "NOUN", "general"), ("glimmers", 2, "VERB", "general"),
    ("yellow", 2, "ADJ", "general"), ("toad", 1, "NOUN", "general"), ("sparkles", 2, "VERB", "general"),
    ("tiny", 2, "ADJ", "general"), ("minnow", 2, "NOUN", "general"), ("brightens", 2, "VERB", "general"),
    ("lonesome", 2, "ADJ", "general"), ("carp", 1, "NOUN", "general"), ("cools", 1, "VERB", "general"),
    ("drowsy", 2, "ADJ", "general"), ("sweeps", 1, "VERB", "general"), ("lotus", 2, "NOUN", "general"),
    ("spins", 1, "VERB", "general"), ("bamboo", 2, "NOUN", "general"), ("climbs", 1, "VERB", "general"),
    ("cedar", 2, "NOUN", "general"), ("closes", 2, "VERB", "general"), ("birch", 1, "NOUN", "general"),
    ("quivers", 2, "VERB", "general"), ("elm", 1, "NOUN", "general"), ("fern", 1, "NOUN", "general"),
    ("ivy", 2, "NOUN", "general"), ("thorn", 1, "NOUN", "general"), ("rose", 1, "NOUN", "general"),
    ("lily", 2, "NOUN", "general"), ("daisy", 2, "NOUN", "general"), ("grass", 1, "NOUN", "general"),
    ("weed", 1, "NOUN", "general"), ("seed", 1, "NOUN", "general"), ("stem", 1, "NOUN", "general"),
    ("bark", 1, "NOUN", "general"), ("log", 1, "NOUN", "general"), ("stump", 1, "NOUN", "general"),
    ("cliff", 1, "NOUN", "general"), ("cave", 1, "NOUN", "general"), ("island", 2, "NOUN", "general"),
    ("bay", 1, "NOUN", "general"), ("creek", 1, "NOUN", "general"), ("waterfall", 3, "NOUN", "general"),
    ("marsh", 1, "NOUN", "general"), ("fog", 1, "NOUN", "general"), ("haze", 1, "NOUN", "general"),
    ("horizon", 3, "NOUN", "general"), ("sunrise", 2, "NOUN", "general"), ("sunset", 2, "NOUN", "general"),
    ("twilight", 2, "NOUN", "general"),
    # ---------- winter ----------
    ("cold", 1, "ADJ", "winter"), ("white", 1, "ADJ", "winter"), ("frozen", 2, "ADJ", "winter"),
    ("icy", 2, "ADJ", "winter"), ("bitter", 2, "ADJ", "winter"), ("frosty", 2, "ADJ", "winter"),
    ("bleak", 1, "ADJ", "winter"), ("silver", 2, "ADJ", "winter"), ("hushed", 1, "ADJ", "winter"),
    ("snow", 1, "NOUN", "winter"), ("frost", 1, "NOUN", "winter"), ("ice", 1, "NOUN", "winter"),
    ("snowflake", 2, "NOUN", "winter"), ("winter", 2, "NOUN", "winter"), ("blizzard", 2, "NOUN", "winter"),
    ("icicle", 3, "NOUN", "winter"), ("sleet", 1, "NOUN", "winter"), ("hearth", 1, "NOUN", "winter"),
    ("chimney", 2, "NOUN", "winter"), ("mitten", 2, "NOUN", "winter"), ("fire", 2, "NOUN", "winter"),
    ("candle", 2, "NOUN", "winter"), ("solstice", 2, "NOUN", "winter"), ("snowdrift", 2, "NOUN", "winter"),
    ("sled", 1, "NOUN", "winter"), ("owl", 1, "NOUN", "winter"), ("evergreen", 3, "NOUN", "winter"),
    ("scarf", 1, "NOUN", "winter"), ("snowman", 2, "NOUN", "winter"), ("cabin", 2, "NOUN", "winter"),
    ("frostbite", 2, "NOUN", "winter"), ("hailstone", 2, "NOUN", "winter"), ("glacier", 2, "NOUN", "winter"),
    ("melts", 1, "VERB", "winter"), ("freezes", 2, "VERB", "winter"), ("shivers", 2, "VERB", "winter"),
    ("crackles", 2, "VERB", "winter"), ("glistens", 2, "VERB", "winter"), ("howls", 1, "VERB", "winter"),
    ("hardens", 2, "VERB", "winter"), ("numbs", 1, "VERB", "winter"), ("wintry", 2, "ADJ", "winter"),
    ("igloo", 2, "NOUN", "winter"), ("glazes", 2, "VERB", "winter"), ("snowy", 2, "ADJ", "winter"),
    ("toboggan", 3, "NOUN", "winter"), ("chills", 1, "VERB", "winter"), ("frigid", 2, "ADJ", "winter"),
    ("skate", 1, "NOUN", "winter"), ("whitens", 2, "VERB", "winter"), ("numb", 1, "ADJ", "winter"),
    ("sleigh", 1, "NOUN", "winter"), ("piles", 1, "VERB", "winter"), ("glassy", 2, "ADJ", "winter"),
    ("snowfall", 2, "NOUN", "winter"), ("firewood", 3, "NOUN", "winter"), ("pinecone", 2, "NOUN", "winter"),
    ("cardinal", 3, "NOUN", "winter"), ("january", 4, "NOUN", "winter"), ("december", 3, "NOUN", "winter"),
    ("february", 4, "NOUN", "winter"), ("boot", 1, "NOUN", "winter"),
    # ---------- spring ----------
    ("fresh", 1, "ADJ", "spring"), ("green", 1, "ADJ", "spring"), ("budding", 2, "ADJ", "spring"),
    ("tender", 2, "ADJ", "spring"), ("early", 2, "ADJ", "spring"), ("damp", 1, "ADJ", "spring"),
    ("dewy", 2, "ADJ", "spring"), ("blooming", 2, "ADJ", "spring"), ("rain", 1, "NOUN", "spring"),
    ("bud", 1, "NOUN", "spring"), ("sprout", 1, "NOUN", "spring"), ("blossom", 2, "NOUN", "spring"),
    ("robin", 2, "NOUN", "spring"), ("petal", 2, "NOUN", "spring"), ("tulip", 2, "NOUN", "spring"),
    ("meadow", 2, "NOUN", "spring"), ("puddle", 2, "NOUN", "spring"), ("daffodil", 3, "NOUN", "spring"),
    ("seedling", 2, "NOUN", "spring"), ("nest", 1, "NOUN", "spring"), ("lamb", 1, "NOUN", "spring"),
    ("dew", 1, "NOUN", "spring"), ("rainbow", 2, "NOUN", "spring"), ("lilac", 2, "NOUN", "spring"),
    ("clover", 2, "NOUN", "spring"), ("bloom", 1, "NOUN", "spring"), ("thaw", 1, "NOUN", "spring"),
    ("butterfly", 3, "NOUN", "spring"), ("umbrella", 3, "NOUN", "spring"), ("kite", 1, "NOUN", "spring"),
    ("cherry", 2, "NOUN", "spring"), ("egg", 1, "NOUN", "spring"), ("stream", 1, "NOUN", "spring"),
    ("blooms", 1, "VERB", "spring"), ("sprouts", 1, "VERB", "spring"), ("awakens", 3, "VERB", "spring"),
    ("unfolds", 2, "VERB", "spring"), ("hatches", 2, "VERB", "spring"), ("drips", 1, "VERB", "spring"),
    ("opens", 2, "VERB", "spring"), ("stretches", 2, "VERB", "spring"), ("greens", 1, "VERB", "spring"),
    ("newborn", 2, "ADJ", "spring"), ("april", 2, "NOUN", "spring"), ("blossoms", 2, "VERB", "spring"),
    ("rainy", 2, "ADJ", "spring"), ("march", 1, "NOUN", "spring"), ("thaws", 1, "VERB", "spring"),
    ("verdant", 2, "ADJ", "spring"), ("buds", 1, "VERB", "spring"), ("mild", 1, "ADJ", "spring"),
    ("fawn", 1, "NOUN", "spring"), ("rains", 1, "VERB", "spring"), ("chick", 1, "NOUN", "spring"),
    ("warms", 1, "VERB", "spring"), ("duckling", 2, "NOUN", "spring"), ("tadpole", 2, "NOUN", "spring"),
    ("plow", 1, "NOUN", "spring"), ("primrose", 2, "NOUN", "spring"), ("crocus", 2, "NOUN", "spring"),
    ("violet", 3, "NOUN", "spring"), ("iris", 2, "NOUN", "spring"), ("magnolia", 3, "NOUN", "spring"),
    ("pollen", 2, "NOUN", "spring"), ("bee", 1, "NOUN", "spring"), ("birdsong", 2, "NOUN", "spring"),
    # ---------- summer ----------
    ("hot", 1, "ADJ", "summer"), ("warm", 1, "ADJ", "summer"), ("bright", 1, "ADJ", "summer"),
    ("sunny", 2, "ADJ", "summer"), ("lazy", 2, "ADJ", "summer"), ("humid", 2, "ADJ", "summer"),
    ("burning", 2, "ADJ", "summer"), ("salty", 2, "ADJ", "summer"), ("sun", 1, "NOUN", "summer"),
    ("heat", 1, "NOUN", "summer"), ("noon", 1, "NOUN", "summer"), ("shore", 1, "NOUN", "summer"),
    ("summer", 2, "NOUN", "summer"), ("firefly", 3, "NOUN", "summer"), ("cicada", 3, "NOUN", "summer"),
    ("wave", 1, "NOUN", "summer"), ("beach", 1, "NOUN", "summer"), ("sand", 1, "NOUN", "summer"),
    ("peach", 1, "NOUN", "summer"), ("thunder", 2, "NOUN", "summer"), ("sunflower", 3, "NOUN", "summer"),
    ("honey", 2, "NOUN", "summer"), ("lemonade", 3, "NOUN", "summer"), ("watermelon", 4, "NOUN", "summer"),
    ("dragonfly", 3, "NOUN", "summer"), ("hammock", 2, "NOUN", "summer"), ("seashell", 2, "NOUN", "summer"),
    ("tide", 1, "NOUN", "summer"), ("sweat", 1, "NOUN", "summer"), ("dragon", 2, "NOUN", "summer"),
    ("festival", 3, "NOUN", "summer"), ("lightning", 2, "NOUN", "summer"), ("shines", 1, "VERB", "summer"),
    ("burns", 1, "VERB", "summer"), ("hums", 1, "VERB", "summer"), ("shimmers", 2, "VERB", "summer"),
    ("ripples", 2, "VERB", "summer"), ("buzzes", 2, "VERB", "summer"), ("blazes", 2, "VERB", "summer"),
    ("swims", 1, "VERB", "summer"), ("bakes", 1, "VERB", "summer"), ("dazzles", 2, "VERB", "summer"),
    ("sweltering", 3, "ADJ", "summer"), ("july", 2, "NOUN", "summer"), ("sizzles", 2, "VERB", "summer"),
    ("august", 2, "NOUN", "summer"), ("wilts", 1, "VERB", "summer"), ("breezy", 2, "ADJ", "summer"),
    ("june", 1, "NOUN", "summer"), ("sweats", 1, "VERB", "summer"), ("tropical", 3, "ADJ", "summer"),
    ("picnic", 2, "NOUN", "summer"), ("basks", 1, "VERB", "summer"), ("dry", 1, "ADJ", "summer"),
    ("ocean", 2, "NOUN", "summer"), ("glitters", 2, "VERB", "summer"), ("surf", 1, "NOUN", "summer"),
    ("sailboat", 2, "NOUN", "summer"), ("swimmer", 2, "NOUN", "summer"), ("popsicle", 3, "NOUN", "summer"),
    ("campfire", 3, "NOUN", "summer"), ("tent", 1, "NOUN", "summer"), ("mosquito", 3, "NOUN", "summer"),
    ("drought", 1, "NOUN", "summer"), ("lemon", 2, "NOUN", "summer"),
    # ---------- autumn ----------
    ("red", 1, "ADJ", "autumn"), ("crisp", 1, "ADJ", "autumn"), ("brown", 1, "ADJ", "autumn"),
    ("amber", 2, "ADJ", "autumn"), ("rusty", 2, "ADJ", "autumn"), ("hollow", 2, "ADJ", "autumn"),
    ("leaf", 1, "NOUN", "autumn"), ("goose", 1, "NOUN", "autumn"), ("maple", 2, "NOUN", "autumn"),
    ("harvest", 2, "NOUN", "autumn"), ("pumpkin", 2, "NOUN", "autumn"), ("acorn", 2, "NOUN", "autumn"),
    ("autumn", 2, "NOUN", "autumn"), ("apple", 2, "NOUN", "autumn"), ("orchard", 2, "NOUN", "autumn"),
    ("scarecrow", 2, "NOUN", "autumn"), ("chestnut", 2, "NOUN", "autumn"), ("cider", 2, "NOUN", "autumn"),
    ("squirrel", 2, "NOUN", "autumn"), ("cornfield", 2, "NOUN", "autumn"), ("haystack", 2, "NOUN", "autumn"),
    ("bonfire", 3, "NOUN", "autumn"), ("sweater", 2, "NOUN", "autumn"), ("oak", 1, "NOUN", "autumn"),
    ("hayride", 2, "NOUN", "autumn"), ("migration", 3, "NOUN", "autumn"), ("drops", 1, "VERB", "autumn"),
    ("ripens", 2, "VERB", "autumn"), ("scatters", 2, "VERB", "autumn"), ("rustles", 2, "VERB", "autumn"),
    ("withers", 2, "VERB", "autumn"), ("swirls", 1, "VERB", "autumn"), ("tumbles", 2, "VERB", "autumn"),
    ("crunches", 2, "VERB", "autumn"), ("gathers", 2, "VERB", "autumn"), ("orange", 2, "ADJ", "autumn"),
    ("october", 3, "NOUN", "autumn"), ("rakes", 1, "VERB", "autumn"), ("scarlet", 2, "ADJ", "autumn"),
    ("november", 3, "NOUN", "autumn"), ("harvests", 2, "VERB", "autumn"), ("crimson", 2, "ADJ", "autumn"),
    ("september", 3, "NOUN", "autumn"), ("chilly", 2, "ADJ", "autumn"), ("gourd", 1, "NOUN", "autumn"),
    ("darkens", 2, "VERB", "autumn"), ("foggy", 2, "ADJ", "autumn"), ("corn", 1, "NOUN", "autumn"),
    ("smoky", 2, "ADJ", "autumn"), ("wheat", 1, "NOUN", "autumn"), ("barn", 1, "NOUN", "autumn"),
    ("cranberry", 3, "NOUN", "autumn"), ("rake", 1, "NOUN", "autumn"), ("mushroom", 2, "NOUN", "autumn"),
    ("raven", 2, "NOUN", "autumn"), ("geese", 1, "NOUN", "autumn"), ("lantern", 2, "NOUN", "autumn"),
]

# Handy lookup tables:  SYLLABLES["snow"] -> 1,  POS["snow"] -> "NOUN",  THEME["snow"] -> "winter"
WORD_LIST = [w[0] for w in WORDS]
SYLLABLES = {w[0]: w[1] for w in WORDS}
POS = {w[0]: w[2] for w in WORDS}
THEME = {w[0]: w[3] for w in WORDS}

THEMES = ["winter", "spring", "summer", "autumn"]

# Word pairs that "make sense" in English, written as (first word's POS, next word's POS).
# Example: ("ADJ", "NOUN") allows "cold snow";  ("NOUN", "VERB") allows "snow falls".
GOOD_PAIRS = {
    ("DET", "ADJ"), ("DET", "NOUN"),
    ("ADJ", "NOUN"), ("ADJ", "ADJ"),
    ("NOUN", "VERB"), ("NOUN", "PREP"),
    ("VERB", "PREP"), ("VERB", "ADV"),
    ("ADV", "VERB"), ("ADV", "PREP"),
    ("PREP", "DET"), ("PREP", "ADJ"), ("PREP", "NOUN"),
}

# Parts of speech that are allowed to start / end a line.
GOOD_STARTS = {"DET", "ADJ", "NOUN", "PREP", "ADV"}
GOOD_ENDS = {"NOUN", "VERB", "ADV"}
