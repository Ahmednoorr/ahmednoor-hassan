"""
build_words.py -- builds words.js, the word lists the poem labs evolve from.

WHY THIS FILE EXISTS
  Every word the computer can use needs three facts:
    * how many SYLLABLES it has        (so a line can be 5, 7 or 10 syllables)
    * its PART OF SPEECH               (so "the cold snow falls" can be told apart from "falls the snow cold")
    * its RHYME SOUND                  (so "night" and "delight" count as a rhyme)
  Counting syllables and rhymes by hand for 1,000+ words would be slow and full of mistakes,
  so this script looks every word up in the CMU Pronouncing Dictionary (a free dictionary
  of how 134,000 English words are pronounced) using the `pronouncing` Python library.

  I wrote the word lists by hand (grouped by part of speech and theme) so every word
  "makes sense" for its poem type. The script adds the syllables and rhyme sounds.

HOW TO RUN
  pip install pronouncing wordfreq
  python build_words.py        ->  writes words.js

PARTS OF SPEECH USED
  DET  determiner   (the, a, my)         ADJ  adjective   (cold, tender)
  NOUN noun         (snow, heart)        VERB verb        (falls / sat)
  PREP preposition  (in, beneath)        ADV  adverb      (softly, once)
  PRON pronoun      (he, she)            CONJ conjunction (and, but)
"""

import json
import pronouncing
from wordfreq import zipf_frequency

# ---------------------------------------------------------------------------------------------
# HAIKU: nature poems. Verbs in the present tense ("snow falls"). Themes = the four seasons.
# ---------------------------------------------------------------------------------------------
HAIKU = {
    "general": {
        "DET":  "the a each one some every no this",
        "PREP": "in on through with beneath above across under over into among beside along near",
        "ADV":  "still now slowly softly gently again alone away once almost",
        "ADJ":  "old small pale gray soft quiet silent golden lonely empty distant gentle hidden faint "
                "narrow tired bare broken thin wide wild deep still clear dim slow sudden open ancient "
                "patient restless weightless fragile humble crooked worn",
        "NOUN": "light wind sky path heart shadow morning silence river stone window road dust mountain "
                "cloud field bird door hill valley smoke bell song voice evening garden bridge temple "
                "pond frog crow heron moth cricket cat fox deer pine willow moss reed lake ripple "
                "mist echo footstep teacup kettle roof fence gate well rooftop branch twig root "
                "breeze dawn dusk moon star sparrow feather",
        "VERB": "falls drifts sleeps waits sings fades whispers wanders returns rests turns calls leans "
                "settles trembles breathes lingers listens hides floats bends sways glows flickers "
                "echoes passes rises sinks spills shakes stirs bows",
    },
    "themes": {
        "winter": {"ADJ":  "cold white frozen icy bitter frosty bleak silver hushed",
                   "NOUN": "snow frost ice snowflake winter blizzard icicle sleet hearth chimney mitten "
                           "fire candle solstice snowdrift sled owl evergreen scarf snowman cabin "
                           "frostbite hailstone glacier",
                   "VERB": "melts freezes shivers crackles glistens howls hardens numbs"},
        "spring": {"ADJ":  "fresh green budding tender early damp dewy blooming",
                   "NOUN": "rain bud sprout blossom robin petal tulip meadow puddle daffodil seedling "
                           "nest lamb dew rainbow lilac clover bloom thaw butterfly umbrella "
                           "kite cherry egg stream",
                   "VERB": "blooms sprouts awakens unfolds hatches drips opens stretches greens"},
        "summer": {"ADJ":  "hot warm bright sunny lazy humid burning salty",
                   "NOUN": "sun heat noon shore summer firefly cicada wave beach sand peach thunder "
                           "sunflower honey lemonade watermelon dragonfly hammock seashell tide "
                           "sweat dragon festival lightning",
                   "VERB": "shines burns hums shimmers ripples buzzes blazes swims bakes dazzles"},
        "autumn": {"ADJ":  "red crisp brown amber rusty hollow",
                   "NOUN": "leaf goose maple harvest pumpkin acorn autumn apple orchard scarecrow "
                           "chestnut cider squirrel cornfield haystack bonfire sweater oak hayride "
                           "migration",
                   "VERB": "drops ripens scatters rustles withers swirls tumbles crunches gathers"},
    },
}

# ---------------------------------------------------------------------------------------------
# SONNET: the classic sonnet subjects. Present tense ("the heart burns").
# ---------------------------------------------------------------------------------------------
SONNET = {
    "general": {
        "DET":  "the a my your this each no",
        "PREP": "in on through with beneath above across within before beyond against upon",
        "ADV":  "still softly slowly never ever always gently forever",
        "ADJ":  "sweet fair pale dark gentle golden silent tender bright lonely endless quiet faithful cruel "
                "proud bitter holy broken eternal mortal hollow secret noble weary wild",
        "NOUN": "heart soul eye face hand voice world breath light song day word grace place air "
                "fire truth tear pain sorrow joy hope fate heaven earth spring summer winter crown "
                "verse art praise glory shadow despair",
        "VERB": "burns waits fades sings sleeps falls breaks grows weeps calls stays returns remembers "
                "lives dies shines speaks sighs bleeds hides wakes knows lingers wanders",
    },
    "themes": {
        "love":  {"ADJ":  "dear true warm loving devoted",
                  "NOUN": "love kiss rose lover desire embrace bride vow beauty passion flame lips sigh "
                          "delight sweetheart cupid valentine longing devotion tenderness",
                  "VERB": "loves longs yearns adores embraces kisses"},
        "time":  {"ADJ":  "ancient fleeting brief late aging",
                  "NOUN": "time hour clock age year youth decay grave memory season minute ruin rhyme "
                          "hourglass sand eternity tomorrow yesterday wrinkle autumn chime",
                  "VERB": "passes ages withers ticks ends erodes flies"},
        "sea":   {"ADJ":  "deep blue salty restless tidal",
                  "NOUN": "sea wave tide shore ocean harbor sail ship storm gull anchor reef foam spray "
                          "sailor island current deep whale lighthouse horizon voyage",
                  "VERB": "rolls crashes drowns sails roars swells"},
        "night": {"ADJ":  "starry moonlit shadowed dim velvet",
                  "NOUN": "night moon star owl candle midnight twilight darkness lamp sleep dream "
                          "lantern shade evening heaven galaxy nightingale",
                  "VERB": "glows shines dreams twinkles rises darkens"},
    },
}

# ---------------------------------------------------------------------------------------------
# LIMERICK: silly story poems. Past tense ("the cat sat").
# ---------------------------------------------------------------------------------------------
LIMERICK = {
    "general": {
        "DET":  "a the his her one my",
        "PRON": "he she they",
        "CONJ": "and but so",
        "PREP": "in on with from near under",
        "ADV":  "once then loudly quickly instead away later suddenly",
        "ADJ":  "old young big small fat silly funny little happy hungry purple clumsy grumpy sneaky",
        "NOUN": "man girl king cook teacher friend aunt uncle neighbor queen boy wife lad maid "
                "baker sailor farmer wizard pirate doctor granny",
        "VERB": "sat ran fled fed said sang ate fell danced laughed sneezed wanted tumbled wiggled "
                "jumped slipped tripped shouted giggled hid snored grinned spun flipped wept fainted "
                "screamed waddled napped burped",
    },
    "themes": {
        "animals": {"ADJ":  "furry fluffy scaly spotted",
                    "NOUN": "cat dog frog goat bat rat hog bee mouse moose llama parrot monkey pig whale snake "
                            "hen fox owl bear camel kangaroo flea cow yak giraffe penguin",
                    "VERB": "barked meowed croaked squeaked hopped quacked"},
        "food":    {"ADJ":  "spicy sticky crunchy soggy cheesy",
                    "NOUN": "cake bread pie stew cheese peas soup pickle noodle bun jam pear plum toast "
                            "muffin pepper stew pizza taco waffle donut cookie lemon bean "
                            "spaghetti tea",
                    "VERB": "baked cooked munched gobbled slurped stirred"},
        "school":  {"ADJ":  "clever tardy studious nerdy sleepy",
                    "NOUN": "class pen book desk test bell chalk grade rule lunch glue nerd quiz scholar "
                            "professor homework locker pencil eraser janitor principal recess "
                            "backpack crayon",
                    "VERB": "studied wrote read learned failed passed"},
        "travel":  {"ADJ":  "lost foreign weary sandy rainy",
                    "NOUN": "train plane boat bus map bag ship car spain france rome town road hotel ticket "
                            "peru japan nepal suitcase canoe taxi airport passport camel",
                    "VERB": "flew sailed drove hiked packed wandered"},
    },
}


# ---------------------------------------------------------------------------------------------
# EXTRA WORDS: added so every poem type has exactly 500 words (TARGET_SIZE).
# Same rules as above: grouped by part of speech and theme, chosen by hand to make sense.
# ---------------------------------------------------------------------------------------------
TARGET_SIZE = 500

HAIKU_EXTRA = {
    "general": {"ADJ": "misty dusty windy cloudy sunlit shaded tangled scattered mossy grassy rocky muddy shallow "
                       "hollow purple yellow tiny lonesome drowsy",
                "NOUN": "pebble well boat oar net web spider beetle ant snail worm hawk swallow finch wren toad "
                        "minnow carp koi lotus bamboo cedar birch elm fern ivy thorn rose lily daisy grass weed "
                        "seed stem bark log stump cliff cave island bay creek waterfall marsh fog haze cloud "
                        "horizon sunrise sunset twilight shrine gong drum flute sandal straw rice tea bowl cup "
                        "broom monk child mother traveler stranger porch lamp doorway",
                "VERB": "glides floats chirps croaks crawls creeps flutters soars dives nods sighs wakes dreams "
                        "blinks glimmers sparkles brightens cools sweeps spins climbs closes quivers"},
    "winter": {"ADJ": "wintry snowy frigid numb glassy",
               "NOUN": "igloo toboggan skate sleigh snowfall firewood pinecone cardinal chickadee january "
                       "december february boot icefall woodsmoke",
               "VERB": "glazes chills whitens piles"},
    "spring": {"ADJ": "newborn rainy verdant mild",
               "NOUN": "april march seedling fawn chick duckling tadpole plow primrose crocus violet iris "
                       "magnolia pollen bee birdsong",
               "VERB": "blossoms thaws buds rains warms"},
    "summer": {"ADJ": "sweltering sunburnt breezy tropical dry",
               "NOUN": "july august june picnic ocean surf sailboat sandcastle swimmer popsicle campfire tent "
                       "mosquito heatwave drought lemon",
               "VERB": "sizzles wilts sweats basks glitters"},
    "autumn": {"ADJ": "orange scarlet crimson chilly foggy smoky",
               "NOUN": "october november september gourd corn wheat barn cranberry rake mushroom raven geese "
                       "scarf lantern",
               "VERB": "rakes harvests fades darkens"},
}

SONNET_EXTRA = {
    "general": {"ADJ": "radiant solemn humble tender fragile restless distant golden silver sacred gracious "
                       "sorrowful joyful lovely crimson scarlet azure ivory silken tired hidden lost young old "
                       "new pure kind wise vain",
                "NOUN": "dawn dusk sun rain wind flower garden field river mountain stone gold silver pearl jewel "
                        "throne king queen angel saint prayer hymn bell temple mirror window door path road "
                        "journey ghost spirit mind thought wisdom folly virtue honor shame pride grief mercy "
                        "peace war sword shield blood bone flesh cheek brow hair arm fountain meadow valley harp lute "
                        "poem ink quill page book name oath lily violet dove swan lark raven willow oak vine wine "
                        "bread cup ash smoke cloud thunder lightning",
                "VERB": "rests gazes trembles prays kneels mourns smiles laughs cries whispers follows guides "
                        "holds keeps gives takes finds loses seeks fears hopes doubts believes forgives blooms dances "
                        "turns bends breathes dwells glides listens answers shivers softens brightens ripens "
                        "falters yields reigns"},
    "love":  {"ADJ": "adoring ardent darling cherished fond passionate amorous",
              "NOUN": "heartbeat caress romance darling beloved suitor wedding ring marriage honey sweetness "
                      "affection adoration rapture bliss pleasure charm smile blush glance letter sonnet",
              "VERB": "cherishes caresses admires desires worships charms enchants blushes"},
    "time":  {"ADJ": "timeless passing hasty aged withered faded final",
              "NOUN": "moment instant century decade calendar sundial future past present history legacy "
                      "epitaph tomb monument statue marble rust pendulum era",
              "VERB": "crumbles decays rusts endures vanishes flees hurries wears"},
    "sea":   {"ADJ": "briny stormy windswept foaming coastal misty",
              "NOUN": "billow breaker shell pearl coral mermaid siren captain mast deck compass port bay cove "
                      "beach dune cliff albatross dolphin seal kelp salt brine undertow shipwreck tempest",
              "VERB": "ebbs flows surges crests sinks floats anchors rocks"},
    "night": {"ADJ": "sleepless starlit gloomy dusky ghostly hushed",
              "NOUN": "nightfall constellation comet planet nebula eclipse moonlight starlight wolf phantom "
                      "nightmare lullaby pillow blanket torch ember hearth vigil watchman sentinel",
              "VERB": "glimmers flickers slumbers haunts howls hoots wanes dims"},
}

LIMERICK_EXTRA = {
    "general": {"DET": "their our your that this",
                "PRON": "we it",
                "PREP": "by at behind beside over into through upon across",
                "ADV": "slowly softly gladly sadly merrily wildly proudly nightly daily sideways backward "
                       "upstairs downstairs outside inside together alone forever",
                "ADJ": "tiny enormous gigantic wobbly nervous jolly merry cheerful gloomy dizzy lucky peculiar "
                       "curious bald hairy skinny chubby tall short rich poor proud shy bold brave lazy crazy "
                       "zany wacky goofy cranky prickly stinky smelly noisy",
                "NOUN": "lady gentleman fellow chap kid child mother father brother sister cousin grandpa mayor "
                        "judge clown knight prince princess chef nurse singer dancer banker plumber robot ghost "
                        "giant elf witch monster goblin dragon hat coat shoe sock boot wig bed chair house door "
                        "roof spoon fork cup plate kettle ball kite drum horn bell",
                "VERB": "grumbled mumbled stumbled fumbled juggled tickled wobbled squealed yelled howled cried "
                        "sighed shrieked slept woke dreamed drank sipped spilled broke fixed found lost sold "
                        "bought built painted kicked hugged kissed waved rode swam climbed crawled bounced "
                        "rolled sneaked peeked played fought chased caught dropped flopped plopped"},
    "animals": {"ADJ": "feathery slimy woolly stripy wild tame",
                "NOUN": "horse donkey mule sheep lamb ram lion tiger zebra hippo rhino panda koala otter beaver "
                        "badger weasel ferret rabbit hare squirrel chipmunk turtle lizard toad newt crab shrimp "
                        "lobster eel shark seal walrus puffin pelican flamingo ostrich turkey chicken duck swan "
                        "crow raven robin sparrow moth ant beetle worm slug snail spider poodle puppy kitten "
                        "calf piglet ox bull bison buffalo ape gorilla baboon lemur hyena",
                "VERB": "neighed mooed oinked roared growled hissed chirped buzzed purred clucked grazed pounced "
                        "slithered galloped flapped scampered nibbled sniffed"},
    "food":    {"ADJ": "salty sweet sour bitter juicy crispy greasy buttery chewy creamy frozen rotten stale tasty",
                "NOUN": "apple banana cherry grape melon peach orange lime mango carrot onion potato tomato "
                        "turnip cabbage lettuce radish corn rice egg bacon ham sausage burger hotdog sandwich "
                        "salad butter honey syrup sugar salt gravy ketchup mustard cereal pancake biscuit "
                        "cracker cupcake brownie fudge candy gum jelly yogurt milk juice soda coffee cocoa "
                        "lemonade pudding omelet bagel pretzel popcorn burrito sushi dumpling curry",
                "VERB": "fried boiled roasted toasted chopped sliced mixed tasted chewed swallowed devoured "
                        "feasted dined gulped served burnt melted"},
    "school":  {"ADJ": "smart brainy bookish bored eager",
                "NOUN": "student pupil tutor coach dean classmate notebook binder ruler marker folder paper "
                        "essay poem lesson lecture exam project report science history algebra grammar "
                        "spelling gym library hallway classroom cafeteria blackboard globe atlas calculator "
                        "laptop diploma trophy detention semester college campus dorm",
                "VERB": "taught graded scribbled doodled counted solved spelled memorized recited yawned raised "
                        "listened whispered cheated flunked graduated lectured answered asked"},
    "travel":  {"ADJ": "distant faraway snowy tropical exotic crowded bumpy",
                "NOUN": "luggage backpack compass guide tourist pilot driver station platform harbor port bridge "
                        "tunnel highway street avenue mountain valley desert jungle island beach coast lake "
                        "river city village castle tower museum market cafe inn motel cabin tent camera "
                        "postcard souvenir visa italy greece egypt china india brazil mexico kenya chile paris "
                        "london tokyo cairo dublin boston texas maine ohio",
                "VERB": "traveled journeyed toured roamed explored voyaged landed departed arrived boarded "
                        "unpacked camped crossed visited strolled hitchhiked"},
}


# A few words the dictionary doesn't know: syllables and rhyme sound written by hand.
MANUAL = {
    "trembles": (2, "EH1 M B AH0 L Z"), "snowdrift": (2, "IH1 F T"), "glistens": (2, "IH1 S AH0 N Z"),
    "ripens": (2, "AY1 P AH0 N Z"), "scatters": (2, "AE1 T ER0 Z"), "rustles": (2, "AH1 S AH0 L Z"),
    "darkens": (2, "AA1 R K AH0 N Z"), "scaly": (2, "EY1 L IY0"), "meowed": (2, "AW1 D"),
    "croaked": (1, "OW1 K T"), "quacked": (1, "AE1 K T"), "slurped": (1, "ER1 P T"),
    "numbs": (1, "AH1 M Z"), "dragonfly": (3, "AY1"), "dazzles": (2, "AE1 Z AH0 L Z"), "hayride": (2, "AY1 D"),
    "kneels": (1, "IY1 L Z"), "slumbers": (2, "AH1 M B ER0 Z"), "enchants": (2, "AE1 N T S"),
    "dusky": (2, "AH1 S K IY0"), "briny": (2, "AY1 N IY0"), "croaks": (1, "OW1 K S"), "quivers": (2, "IH1 V ER0 Z"),
    "whitens": (2, "AY1 T AH0 N Z"), "sizzles": (2, "IH1 Z AH0 L Z"), "pinecone": (2, "OW1 N"),
    "chirped": (1, "ER1 P T"), "purred": (1, "ER1 D"), "squealed": (1, "IY1 L D"), "doodled": (2, "UW1 D AH0 L D"),
    "snored": (1, "AO1 R D"), "waddled": (2, "AA1 D AH0 L D"), "burped": (1, "ER1 P T"),
}


def lookup(word):
    """Syllables + rhyme sound from the CMU dictionary, or None if the word isn't in it."""
    if word in MANUAL:
        return MANUAL[word]
    phones = pronouncing.phones_for_word(word)
    if not phones:
        return None
    p = phones[0]
    # rhyming_part = the sounds from the last stressed vowel to the end ("night" -> "AY1 T")
    return pronouncing.syllable_count(p), pronouncing.rhyming_part(p)


def build(spec, extra, name):
    """Turn one poem type's lists into  word -> [syllables, part of speech, theme, rhyme sound].
    The main lists go in first; then EXTRA words are added one group at a time (taking turns between
    the general list and each theme) until the poem type has exactly TARGET_SIZE words."""
    table, missing = {}, []

    def add(word, pos, theme):
        if word in table:                 # a word lives in one group only
            return
        info = lookup(word)
        if info is None:
            missing.append(word)
            return
        syl, rhyme = info
        table[word] = [syl, pos, theme if theme != "general" else "g", rhyme]

    for theme, parts in [("general", spec["general"])] + list(spec["themes"].items()):
        for pos, words in parts.items():
            for w in words.split():
                add(w, pos, theme)
    # queues of extra words, one queue per (theme, part of speech), visited in turn
    queues = [[(w, pos, theme) for w in words.split()] for theme, parts in extra.items() for pos, words in parts.items()]
    while len(table) < TARGET_SIZE and any(queues):
        for q in queues:
            if q and len(table) < TARGET_SIZE:
                add(*q.pop(0))
    print(f"{name}: {len(table)} words" + (f"  (not in dictionary, skipped: {missing})" if missing else ""))
    return table


if __name__ == "__main__":
    data = {
        "haiku": {"themes": list(HAIKU["themes"]), "words": build(HAIKU, HAIKU_EXTRA, "haiku")},
        "sonnet": {"themes": list(SONNET["themes"]), "words": build(SONNET, SONNET_EXTRA, "sonnet")},
        "limerick": {"themes": list(LIMERICK["themes"]), "words": build(LIMERICK, LIMERICK_EXTRA, "limerick")},
    }
    with open("words.js", "w") as f:
        f.write("// words.js -- made by build_words.py. Do not edit by hand: change the lists there and re-run it.\n")
        f.write("// Each word: [syllables, part of speech, theme ('g' = fits any theme), rhyme sound]\n")
        f.write("const WORD_DATA = " + json.dumps(data, separators=(",", ":")) + ";\n")
    json.dump(data, open("words.json", "w"))
    print("wrote words.js")
