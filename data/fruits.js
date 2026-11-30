/*  PRODUCE AI — static fruit encyclopedia (educational information, NOT live data).
 *  Exactly seven fruits, matching the Teachable Machine model. Nutrition numbers are NOT stored here;
 *  they come from data/nutrition-fallback.js (static) or the backend (live USDA FoodData Central).
 *  Growing/storage figures are broad, widely published ranges; local conditions and cultivars vary.
 *  Used in the browser (window.PRODUCE_FRUITS), in Node tests (require) and by the Worker (import).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PRODUCE_FRUITS = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SRC = {
    usda: { label: "USDA FoodData Central", url: "https://fdc.nal.usda.gov/" },
    hcProduce: { label: "Health Canada — Produce safety", url: "https://www.canada.ca/en/health-canada/services/general-food-safety-tips/produce-safety.html" },
    hcHub: { label: "Health Canada — Food safety for fruits and vegetables", url: "https://www.canada.ca/en/health-canada/services/food-safety-fruits-vegetables.html" },
    fsisMold: { label: "USDA FSIS — Molds on Food: Are They Dangerous?", url: "https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/molds-food-are-they-dangerous" }
  };
  const common = [SRC.usda, SRC.hcProduce, SRC.fsisMold];

  /* climate zones used for "adapt to my region" advice (approximate USDA hardiness equivalents) */
  const CLIMATES = [
    { key: "cold", label: "Cold temperate", hint: "≈ USDA zones 2–4 (e.g. much of the Canadian Prairies, northern US)" },
    { key: "cool", label: "Cool temperate", hint: "≈ zones 5–6" },
    { key: "mild", label: "Mild temperate", hint: "≈ zones 7–8" },
    { key: "subtropical", label: "Subtropical / Mediterranean", hint: "≈ zones 9–10" },
    { key: "tropical", label: "Tropical", hint: "≈ zones 11+" }
  ];

  const fruits = [
    /* ───────────────────────────── APPLE ───────────────────────────── */
    {
      key: "apple", name: "Apple", plural: "Apples", scientific: "Malus domestica", family: "Rosaceae", fruitType: "Pome",
      aliases: ["apple", "apples"], image: "assets/fruits/apple.svg",
      tagline: "A cool-climate pome fruit that stores for months.",
      overview: {
        description: "A crisp, juicy pome fruit borne on a deciduous tree. The edible flesh surrounds a papery five-chambered core holding small brown seeds; skin colour runs from green and yellow to deep red depending on cultivar and sun exposure.",
        origin: "Domestic apples descend mainly from wild Malus sieversii of the mountains of Kazakhstan and Central Asia, spread along trade routes to Europe and then worldwide.",
        varieties: [
          { name: "Honeycrisp", note: "Very crisp and juicy; moderately cold-hardy." },
          { name: "Gala", note: "Sweet, thin-skinned and early-ripening." },
          { name: "McIntosh", note: "Tender, aromatic, tart-sweet; a staple in Canada and the northern US." },
          { name: "Granny Smith", note: "Firm and tart; needs a long warm season." },
          { name: "Fuji", note: "Very sweet and a strong keeper." }
        ],
        characteristics: ["Five-lobed core with brown seeds", "Waxy natural bloom on the skin", "Ripens at the stem end first in some cultivars", "Flesh browns when cut because of enzymatic oxidation"],
        similar: [
          { name: "Pear", how: "Pears are more tapered, with gritty stone cells in the flesh and a softer ripening texture." },
          { name: "Quince", how: "Quince is fuzzy when young, hard and astringent raw, and strongly perfumed." }
        ]
      },
      nutritionNotes: {
        highlights: ["A source of dietary fibre, including pectin, with much of the polyphenol content in or just under the skin.", "Modest vitamin C; mainly valued for fibre and water content rather than micronutrient density.", "Whole fruit is more filling than juice because the fibre is retained."],
        compounds: ["Pectin (soluble fibre)", "Quercetin and other flavonoids", "Chlorogenic acid"]
      },
      growing: {
        climate: "Temperate. Most cultivars need winter dormancy and a frost-free growing season; blossoms are vulnerable to late spring frost.",
        temperature: "Active growth roughly 15–25 °C. Winter chill requirement ranges from about 300 to over 1,000 hours below 7 °C depending on cultivar.",
        soil: "Deep, fertile, well-drained loam with pH about 6.0–7.0. Avoid waterlogged or frost-pocket sites.",
        sunlight: "Full sun — at least 6–8 hours of direct sun in the growing season.",
        water: "Deep watering during establishment and dry spells; roughly 25 mm (1 in) per week from rain plus irrigation is a common guide. Avoid late-season overwatering that delays hardening.",
        planting: "Plant bare-root trees in early spring (or container trees after frost risk). Keep the graft union above the soil line. Space about 2–3 m for dwarf, 3.5–4.5 m for semi-dwarf and 4.5–6 m for standard trees.",
        propagation: "Commercial trees are grafted onto rootstocks that control size and hardiness. Seeds produce unpredictable, usually inferior fruit and take many years.",
        stages: [
          { stage: "Dormancy", timing: "Late autumn–late winter", notes: "Chill accumulation; main pruning window." },
          { stage: "Bud break and bloom", timing: "Spring (about 2–3 weeks)", notes: "Frost-sensitive; bees needed for pollination." },
          { stage: "Fruit set and growth", timing: "Late spring–summer", notes: "Thin fruitlets to one per cluster for size and annual cropping." },
          { stage: "Ripening and harvest", timing: "Late summer–autumn", notes: "About 100–180 days after bloom depending on cultivar." }
        ],
        flowering: "Pink-white blossoms in spring, five petals, in clusters of about five.",
        pollination: "Most cultivars need pollen from a different, compatible apple or crabapple flowering at the same time. A few are partly self-fertile but crop better with a partner.",
        harvest: "Fruit separates easily with a lift-and-twist, seeds have turned brown and ground colour shifts from green toward yellow. Dwarf trees may bear in 2–4 years; standard trees in 5–10.",
        pests: ["Codling moth", "Apple maggot", "Plum curculio", "Aphids", "Spider mites"],
        diseases: ["Apple scab (Venturia inaequalis)", "Fire blight (Erwinia amylovora)", "Powdery mildew", "Cedar-apple rust"],
        troubleshooting: [
          { problem: "Heavy crop one year, none the next", cause: "Biennial bearing", fix: "Thin fruitlets early every year." },
          { problem: "Olive-brown scabby spots on leaves and fruit", cause: "Apple scab", fix: "Remove fallen leaves, improve airflow, choose resistant cultivars." },
          { problem: "Blackened, shepherd's-crook shoots", cause: "Fire blight", fix: "Prune 20–30 cm below the infection in dry weather and disinfect tools." },
          { problem: "Small, corky pits under the skin", cause: "Bitter pit (calcium imbalance)", fix: "Even watering, avoid excess nitrogen, don't over-thin." }
        ],
        suitability: {
          cold: { rating: "well", note: "Choose cultivars and rootstocks bred for hardiness to your zone." },
          cool: { rating: "well", note: "Ideal range for most commercial cultivars; manage scab and fire blight." },
          mild: { rating: "well", note: "Excellent; watch fire blight and scab in humid areas." },
          subtropical: { rating: "possible", note: "Needs low-chill cultivars; fruit quality and colour can suffer in heat." },
          tropical: { rating: "no", note: "Insufficient winter chill except for special low-chill cultivars at elevation." }
        }
      },
      storage: {
        room: "A cool room suits short-term storage. Quality and crispness fall quickly in warmth.",
        refrigerator: "Best kept cold (about 0–4 °C) in the crisper drawer, ideally in a perforated bag. Many cultivars keep four to six weeks or more.",
        freezing: "Slice, treat lightly with citrus juice or ascorbic acid to limit browning, freeze on a tray then pack. Texture suits cooking, not raw eating.",
        preparation: "Wash under cool running water and dry; a clean brush can help on firm skins. Cut away bruised areas.",
        cutFruit: "Cut apple browns but is not unsafe because of that. Refrigerate cut pieces promptly and use within a few days; do not leave out more than 2 hours.",
        mistakes: ["Storing next to ethylene-sensitive produce (leafy greens, broccoli)", "Leaving bruised apples in the bowl — one rotting apple speeds spoilage of neighbours", "Washing before long-term storage"],
        typical: { roomDaysMax: 7, fridgeDaysMax: 28 }, needsFridge: false,
        ethylene: "A strong ethylene producer; ripens and softens nearby produce."
      },
      quality: {
        ripening: ["Skin ground colour shifts from green to yellow or red blush", "Flesh sweetens as starch converts to sugar on the tree", "Firmness gradually declines in storage"],
        normal: ["Russeting (tan, rough patches) on some cultivars", "Waxy natural bloom", "Small lenticel dots", "Superficial browning where bruised — cosmetic"],
        defects: ["Bitter pit — small sunken brown spots from calcium imbalance", "Water core — glassy, translucent flesh (quality issue)", "Scab — dark scabby spots", "Sunscald — bleached or brown skin patch"],
        spoilage: ["Fuzzy blue-green or white mould, often starting at the stem or calyx (Penicillium blue mould)", "Large, soft, sunken brown rot with leaking juice", "Fermented, alcoholic or sour smell", "Skin slipping off over watery flesh"],
        handling: ["Do not eat apples with visible mould. Moulds such as Penicillium expansum can produce patulin, so discard rather than trimming", "Discard heavily bruised or leaking fruit", "Wash firm skins under running water before eating or cutting"]
      },
      facts: ["Apples float because roughly a quarter of their volume is air.", "Apple trees are in the rose family, alongside pears, cherries and almonds.", "Controlled-atmosphere storage lets some varieties stay crisp for most of a year.", "There are thousands of cultivars worldwide."],
      season: { harvest: [8, 9, 10, 11], peak: [9, 10], shift: true, note: "Northern temperate harvest is typically August–November. Cold and controlled-atmosphere storage means apples are on shelves year-round; Southern Hemisphere fruit (e.g. Chile, New Zealand, South Africa) fills the northern spring and early summer.", regions: ["Canada (Ontario, Québec, BC, Nova Scotia)", "United States (Washington, New York, Michigan)", "China", "Poland", "Chile", "New Zealand"] },
      suggestions: ["How do I grow an apple tree?", "What nutrients are in apples?", "How should I store apples?", "How can I recognize a spoiled apple?", "Why do cut apples turn brown?"],
      sources: common
    },

    /* ───────────────────────────── BANANA ───────────────────────────── */
    {
      key: "banana", name: "Banana", plural: "Bananas", scientific: "Musa × paradisiaca (dessert types mostly Musa acuminata, Cavendish group)", family: "Musaceae", fruitType: "Berry (botanical)",
      aliases: ["banana", "bananas"], image: "assets/fruits/banana.svg",
      tagline: "A tropical herb's fruit that ripens off the plant.",
      overview: {
        description: "An elongated, soft-fleshed fruit grown in hands on a giant tropical herb. Cultivated dessert bananas are seedless, sterile triploids, so they are propagated by suckers or tissue culture rather than seed.",
        origin: "Domesticated in Southeast Asia and New Guinea thousands of years ago, then spread across the tropics.",
        varieties: [
          { name: "Cavendish", note: "The dominant export type; slender, mild and sweet." },
          { name: "Lady Finger (Sugar banana)", note: "Small, sweeter and creamier fingers." },
          { name: "Red banana", note: "Reddish-purple skin and a slightly berry-like flavour." },
          { name: "Plantain", note: "Starchier; usually cooked rather than eaten raw." },
          { name: "Blue Java", note: "Cold-tolerant with a vanilla-like flavour." }
        ],
        characteristics: ["Grows as a pseudostem of tightly wrapped leaf bases, not a woody trunk", "Fingers curve upward toward the light as they develop", "Peel colour changes from green to yellow to speckled brown with ripening", "Fruit is botanically a berry"],
        similar: [
          { name: "Plantain", how: "Plantains are larger, angular, starchier and typically cooked; they stay firm even when the peel turns black." },
          { name: "Baby/Lady Finger banana", how: "Much smaller fingers, thinner peel and a sweeter, denser flesh." }
        ]
      },
      nutritionNotes: {
        highlights: ["A well-known source of potassium and vitamin B6.", "More carbohydrate (and sugar) per 100 g than most fruit; energy shifts from starch to sugar as it ripens.", "Provides fibre; green bananas contain more resistant starch."],
        compounds: ["Resistant starch (green fruit)", "Dopamine and catecholamines (in peel and pulp, not mood-active when eaten)", "Potassium"]
      },
      growing: {
        climate: "Humid tropical to warm subtropical; frost damages leaves and growth slows sharply in cool weather.",
        temperature: "Best at roughly 26–30 °C. Growth is poor below about 15 °C, and chilling injury and fruit disorders can occur at around 12 °C and below.",
        soil: "Deep, fertile, organic-rich, well-drained soil with pH about 5.5–7.0. Bananas are heavy feeders, especially of potassium and nitrogen.",
        sunlight: "Full sun; shelter from strong wind, which shreds leaves and topples heavily laden plants.",
        water: "Constant moisture without waterlogging; roughly 25–40 mm per week (rain plus irrigation) in warm weather. Mulch heavily.",
        planting: "Plant tissue-culture plants or healthy suckers (sword suckers) after frost risk. Space about 2.5–3.5 m apart. Keep only one or two followers per mat.",
        propagation: "Suckers or tissue-culture plantlets. Seeds are not used for edible Cavendish-type bananas.",
        stages: [
          { stage: "Establishment", timing: "Months 0–6", notes: "Rapid leaf production; feed and water regularly." },
          { stage: "Flowering (shooting)", timing: "About months 9–12", notes: "A purple inflorescence emerges from the centre of the plant." },
          { stage: "Fruit filling", timing: "About 80–120 days after flowering", notes: "Hands form as bracts lift; remove the male bud if desired." },
          { stage: "Harvest and renewal", timing: "About 10–15 months from planting", notes: "Cut the bunch; the fruiting stem is cut down and a follower sucker takes over." }
        ],
        flowering: "A large purple-red inflorescence; female flowers at the base become the fingers.",
        pollination: "Not required — dessert bananas develop fruit without pollination (parthenocarpy).",
        harvest: "Cut the whole bunch when fingers are full and plump with angles rounded, while still green; ripen indoors. Home-grown fruit is often left to yellow slightly on the plant.",
        pests: ["Banana weevil borer", "Nematodes", "Thrips", "Spider mites"],
        diseases: ["Panama disease / Fusarium wilt (including TR4)", "Black Sigatoka leaf spot", "Banana bunchy top virus", "Moko / bacterial wilt"],
        troubleshooting: [
          { problem: "Leaves tearing into strips", cause: "Wind (normal to a degree)", fix: "Provide shelter; the plant still thrives." },
          { problem: "Yellowing older leaves with brown edges", cause: "Potassium or magnesium deficiency", fix: "Soil test and feed with a balanced, potassium-rich fertiliser." },
          { problem: "Plant stalls and fruit never forms", cause: "Cold, drought or too many suckers competing", fix: "Mulch, water consistently, thin to one or two followers." },
          { problem: "Whole plant wilts and yellows from the base", cause: "Panama disease (Fusarium wilt)", fix: "No cure; remove plants, avoid moving soil and plants between sites." }
        ],
        suitability: {
          cold: { rating: "container", note: "Only as an indoor container plant; fruiting is unlikely." },
          cool: { rating: "container", note: "Indoor or heated greenhouse; hardy ornamental types won't produce good fruit." },
          mild: { rating: "container", note: "Borderline outdoors; plants may survive but seldom fruit reliably." },
          subtropical: { rating: "possible", note: "Possible in frost-free pockets with shelter; fruiting can take 12–18 months." },
          tropical: { rating: "well", note: "Well suited; the standard growing climate." }
        }
      },
      storage: {
        room: "Ripen at room temperature away from direct heat. Fully ripe bananas keep for a few days; green fruit ripens in about 3–7 days.",
        refrigerator: "Refrigerate only once ripe, to slow further ripening. The peel will turn dark brown or black but the flesh stays good for a few more days. Do not refrigerate green bananas — chilling injury stops proper ripening.",
        freezing: "Peel, slice or leave whole and freeze in a sealed container; ideal for smoothies and baking. Mash with a little citrus juice to limit browning.",
        preparation: "Wash hands before peeling. If slicing through the peel, rinse it first so the knife doesn't carry surface contamination into the flesh.",
        cutFruit: "Sliced banana browns quickly. Refrigerate cut banana and eat soon; do not leave it out more than 2 hours.",
        mistakes: ["Chilling green bananas", "Storing in a sealed bag, which traps ethylene and speeds over-ripening", "Keeping next to other ethylene-sensitive fruit"],
        typical: { roomDaysMax: 7, fridgeDaysMax: 7 }, needsFridge: false,
        ethylene: "Ripening bananas give off ethylene, which can ripen nearby avocados, pears and other climacteric fruit."
      },
      quality: {
        ripening: ["Green and firm, starchy", "Yellow with green tips: ready to eat, firmer and less sweet", "Yellow with brown 'sugar spots': peak sweetness and aroma", "Heavily spotted: soft and very sweet, best for baking"],
        normal: ["Brown speckles ('sugar spots') on yellow peel", "Dark strings (phloem) inside the flesh", "Slight black tips on the fingers", "Peel darkening in the fridge — chilling effect on the peel, not the flesh"],
        defects: ["Chilling injury — grey or dull brown peel after exposure to cold", "Cracked or split peel", "Finger scars and latex stains (cosmetic)"],
        spoilage: ["Fuzzy mould, often starting at the crown or stem end", "Peel and flesh turning completely black and mushy with leaking liquid", "Sour, alcoholic or fermented smell", "Slimy flesh or fruit flies gathering on very soft fruit"],
        handling: ["Brown speckled bananas are not spoiled; fully black, leaking or mouldy fruit should be discarded", "Do not eat bananas with mould on the flesh or crown", "Wash the peel or your hands before peeling"]
      },
      facts: ["Banana plants are giant herbs, not trees — the 'trunk' is overlapping leaf bases.", "Almost all export bananas are the Cavendish clone, which makes the crop vulnerable to disease.", "Bananas are harvested green and ripened in controlled rooms using ethylene.", "A bunch is made of 'hands', and each banana is a 'finger'."],
      season: { harvest: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], peak: [], shift: false, note: "Bananas fruit year-round in tropical production areas, so supply isn't seasonal. Canada, the US and Europe import them continuously from tropical countries.", regions: ["Ecuador", "Philippines", "Costa Rica", "Colombia", "Guatemala", "India"] },
      suggestions: ["Can I grow bananas in a cold climate?", "What nutrients are in bananas?", "Should bananas go in the fridge?", "Why are my bananas turning black?", "How do I ripen bananas faster?"],
      sources: common
    },

    /* ───────────────────────────── ORANGE ───────────────────────────── */
    {
      key: "orange", name: "Orange", plural: "Oranges", scientific: "Citrus × sinensis", family: "Rutaceae", fruitType: "Hesperidium (citrus berry)",
      aliases: ["orange", "oranges"], image: "assets/fruits/orange.svg",
      tagline: "Vitamin C-rich citrus from a frost-tender evergreen.",
      overview: {
        description: "A round citrus fruit with aromatic oil glands in the peel and juicy segmented flesh. Sweet oranges are a hybrid of mandarin and pomelo ancestry grown on evergreen trees.",
        origin: "Originated in southern China and nearby regions of Southeast Asia; reached the Mediterranean via trade and was later carried to the Americas.",
        varieties: [
          { name: "Navel", note: "Seedless, easy to peel, with a small secondary fruit at the blossom end; best eaten fresh." },
          { name: "Valencia", note: "Thin-skinned, very juicy, the classic juicing orange." },
          { name: "Blood orange (e.g. Moro, Tarocco)", note: "Red anthocyanin pigment in the flesh; develops best with cool nights." },
          { name: "Cara Cara", note: "A navel type with pink-red flesh and low acidity." }
        ],
        characteristics: ["Peel packed with aromatic essential-oil glands", "10–12 juicy segments around a central pith", "Does not ripen further after picking", "Peel can stay green or re-green in warm climates even when the fruit is ripe"],
        similar: [
          { name: "Mandarin / tangerine", how: "Smaller, with a loose, easily peeled skin and flatter shape." },
          { name: "Grapefruit", how: "Larger, with a paler peel and a distinctly bitter-tart flavour." }
        ]
      },
      nutritionNotes: {
        highlights: ["A strong source of vitamin C and a source of folate.", "Whole fruit provides fibre that is reduced in strained juice.", "Citrus flavonoids such as hesperidin are concentrated in the peel and membranes."],
        compounds: ["Hesperidin and naringenin (flavanones)", "Limonene (peel oil)", "Citric acid"]
      },
      growing: {
        climate: "Subtropical to warm temperate. Evergreen trees are frost-tender; sweetness and colour depend on a warm season with cooler nights.",
        temperature: "Active growth roughly 20–30 °C. Fruit is damaged by freezing temperatures below about −2 °C; young trees are more vulnerable than mature ones.",
        soil: "Well-drained sandy loam to loam with pH about 6.0–7.5. Roots rot in waterlogged soil, and salinity is poorly tolerated.",
        sunlight: "Full sun, at least 6–8 hours; shelter from cold wind.",
        water: "Deep, infrequent watering that wets the whole root zone. Keep soil evenly moist during flowering and fruit development; avoid constant wetness.",
        planting: "Plant grafted nursery trees after frost risk, keeping the graft union above the soil. Space about 4–6 m for full-size trees. Container trees need a large pot with excellent drainage.",
        propagation: "Commercial trees are grafted onto rootstocks (for example trifoliate-based rootstocks). Seed-grown trees vary and may take 7–15 years to fruit.",
        stages: [
          { stage: "Flowering", timing: "Spring", notes: "Fragrant white blossoms; heavy flower drop is normal." },
          { stage: "Fruit set and growth", timing: "Spring–summer", notes: "Consistent water prevents fruit drop and splitting." },
          { stage: "Maturation", timing: "About 7–12 months after bloom for navels; longer for Valencia", notes: "Sugars rise and acids fall; colour alone is unreliable." },
          { stage: "Harvest", timing: "Winter–spring for navels; spring–summer for Valencia", notes: "Fruit can hang on the tree for weeks in cool weather." }
        ],
        flowering: "White, very fragrant flowers in spring; one tree can produce thousands but only a small share set fruit.",
        pollination: "Navel and most sweet oranges are self-fertile and fruit without cross-pollination.",
        harvest: "Taste-test rather than relying on peel colour. Clip the fruit from the tree with the stem trimmed short. Grafted trees typically bear in about 3–5 years.",
        pests: ["Asian citrus psyllid", "Citrus leafminer", "Aphids", "Scale insects", "Spider mites"],
        diseases: ["Citrus greening / huanglongbing (HLB)", "Citrus canker", "Phytophthora root and foot rot", "Citrus tristeza virus"],
        troubleshooting: [
          { problem: "Yellow leaves with green veins", cause: "Iron, zinc or magnesium deficiency, often from high-pH soil or overwatering", fix: "Soil test, use citrus fertiliser with micronutrients, improve drainage." },
          { problem: "Fruit drop in early summer", cause: "Natural thinning or water stress", fix: "Water evenly; a small drop is normal." },
          { problem: "Split fruit", cause: "Irregular watering", fix: "Keep moisture consistent through fruit development." },
          { problem: "Mottled, lopsided small fruit and yellow shoots", cause: "Possible citrus greening (HLB)", fix: "Report to your local agriculture authority; there is no cure." }
        ],
        suitability: {
          cold: { rating: "container", note: "Only as an indoor, bright-window or greenhouse container plant." },
          cool: { rating: "container", note: "Container trees brought indoors or into a bright, frost-free space for winter." },
          mild: { rating: "container", note: "Container trees with frost protection; cold-hardy types like satsuma are the best bet." },
          subtropical: { rating: "well", note: "The core growing climate; protect from rare hard frosts." },
          tropical: { rating: "possible", note: "Trees thrive but peel stays green and flavour can be milder without cool nights." }
        }
      },
      storage: {
        room: "Oranges keep about a week at cool room temperature; warm kitchens shorten quality life.",
        refrigerator: "A vented crisper drawer extends quality to roughly three to four weeks.",
        freezing: "Freeze juice, zest or peeled segments in airtight containers; whole fruit doesn't freeze well.",
        preparation: "Rinse and scrub the peel under running water before peeling, cutting or zesting so the knife doesn't carry surface contamination into the flesh.",
        cutFruit: "Refrigerate cut orange in a covered container and use within a few days; do not leave it out more than 2 hours.",
        mistakes: ["Storing in a sealed plastic bag, which traps moisture and encourages mould", "Piling oranges deeply in a bowl so bruised fruit goes unnoticed", "Leaving in warm sun"],
        typical: { roomDaysMax: 7, fridgeDaysMax: 28 }, needsFridge: false,
        ethylene: "Non-climacteric and a low ethylene producer, but sensitive to ethylene exposure, which can degreen or soften the fruit."
      },
      quality: {
        ripening: ["Citrus is non-climacteric: it does not sweeten or soften after picking", "A heavy, firm fruit with thin, smooth skin is generally juicier"],
        normal: ["Green patches on the peel (re-greening) in warm climates", "Slight peel roughness or surface scarring", "Dry-looking, puffy peel on older fruit that is still good inside"],
        defects: ["Granulation — dry, coarse segments, a quality problem not a safety one", "Peel blemishes from wind scarring or thrips", "Splitting from irregular watering"],
        spoilage: ["Soft, spongy sunken areas on the peel", "Fuzzy blue-green or green powdery mould (Penicillium)", "Sour or fermented smell, leaking juice", "White cottony mould at the stem end"],
        handling: ["Discard oranges with mould — citrus mould spreads quickly and bruised areas offer easy entry", "Remove damaged fruit from the bowl straight away to protect neighbours", "Scrub the peel before zesting or cutting"]
      },
      facts: ["Oranges don't continue ripening after they're picked.", "Orange peel is rich in aromatic oils that are used widely in food and fragrance.", "Navel oranges all descend from a single mutant tree found in Brazil in the 1800s.", "Brazil is the world's largest producer of oranges, mostly processed into juice."],
      season: { harvest: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], peak: [12, 1, 2, 3], shift: true, note: "Winter is peak for navel and blood oranges in the Northern Hemisphere (roughly November–April); Valencia oranges extend supply into summer. Canada imports most oranges; trees do not crop commercially in cold climates.", regions: ["Brazil", "United States (Florida, California)", "Spain", "Egypt", "Mexico", "South Africa"] },
      suggestions: ["Can I grow an orange tree indoors?", "What nutrients are in oranges?", "How long do oranges last in the fridge?", "Why is my orange peel green but the fruit ripe?", "How do I tell if an orange has gone bad?"],
      sources: common
    },

    /* ───────────────────────────── GRAPES ───────────────────────────── */
    {
      key: "grape", name: "Grapes", plural: "Grapes", scientific: "Vitis vinifera (European) and Vitis labrusca / hybrids (cold-hardy)", family: "Vitaceae", fruitType: "Berry",
      aliases: ["grape", "grapes"], image: "assets/fruits/grape.svg",
      tagline: "Clustered berries from a woody perennial vine.",
      overview: {
        description: "Small, thin-skinned berries borne in clusters on a woody climbing vine. Grapes are grown for fresh eating, juice, raisins and wine; table grapes are bred for crisp texture, size and often seedlessness.",
        origin: "Domesticated in the Near East and Caucasus region roughly 6,000–8,000 years ago; North American species (e.g. Concord's parent V. labrusca) are native to eastern North America.",
        varieties: [
          { name: "Thompson Seedless (Sultana)", note: "Green, seedless; also the most-used raisin grape." },
          { name: "Concord", note: "Dark blue, slip-skin, strongly aromatic; cold-hardy." },
          { name: "Flame Seedless", note: "Red, crisp, seedless table grape." },
          { name: "Cotton Candy®", note: "A proprietary variety bred for very sweet flavour." }
        ],
        characteristics: ["Waxy whitish 'bloom' on the skin protects the berry", "Berries attached by thin pedicels to a woody stem (rachis)", "Climbing tendrils help the vine cling to supports", "Non-climacteric: don't ripen after harvest"],
        similar: [
          { name: "Blueberry", how: "Blueberries grow on shrubs, have a crown scar at the tip and a firmer, mealy-juicy texture." },
          { name: "Currant", how: "Currants are smaller, tarter and hang in loose strings." }
        ]
      },
      nutritionNotes: {
        highlights: ["Mainly carbohydrate and water, with modest fibre.", "Dark grape skins contain anthocyanins and other polyphenols; amounts vary by cultivar.", "Whole fruit has more fibre than strained juice."],
        compounds: ["Anthocyanins (dark grapes)", "Resveratrol (skins, small amounts)", "Tartaric acid"]
      },
      growing: {
        climate: "Temperate to Mediterranean. Needs a sufficiently long, warm growing season and winter dormancy; many cultivars are hardy to about −25 °C but buds are killed by severe cold.",
        temperature: "Fruit quality depends on accumulated warmth. Frost on young shoots in spring can destroy that season's crop.",
        soil: "Well-drained soil with pH about 5.5–7.0; vines tolerate poor soil but not waterlogging.",
        sunlight: "Full sun, 7–8 or more hours, with good airflow to reduce fungal disease.",
        water: "About 25 mm per week while young. Established vines are drought-tolerant; avoid heavy watering near harvest, which dilutes sugar and causes splitting.",
        planting: "Plant dormant bare-root vines in early spring on a trellis or wires. Space vines about 2–3 m apart with rows about 2.5–3.5 m apart. Remove flower clusters in years 1–2 to build the vine.",
        propagation: "Usually from dormant hardwood cuttings or grafted vines (especially in phylloxera-prone areas). Seeds do not come true.",
        stages: [
          { stage: "Dormancy and pruning", timing: "Late winter", notes: "Hard annual pruning, leaving about 10–15% of last year's growth." },
          { stage: "Bud break and shoot growth", timing: "Spring", notes: "Frost-sensitive; train shoots to the trellis." },
          { stage: "Bloom and fruit set", timing: "Early summer", notes: "Self-fertile flowers; wet cool weather reduces set." },
          { stage: "Veraison and ripening", timing: "Late summer", notes: "Berries change colour and soften as sugars rise." },
          { stage: "Harvest", timing: "Late summer–autumn", notes: "Picked when sweet; grapes do not ripen after picking." }
        ],
        flowering: "Tiny greenish flowers in clusters in early summer; the petals form a cap that falls away.",
        pollination: "Most cultivated grapes are self-fertile (hermaphrodite) and wind- or insect-assisted.",
        harvest: "Taste berries from several clusters; ripe berries are sweet, seeds brown (in seeded types) and stems begin to brown. A meaningful crop usually comes from year 3.",
        pests: ["Japanese beetle", "Grape berry moth", "Birds and wasps", "Spotted-wing drosophila", "Phylloxera (root louse)"],
        diseases: ["Powdery mildew", "Downy mildew", "Black rot", "Botrytis bunch rot (grey mould)", "Pierce's disease (in warm US regions)"],
        troubleshooting: [
          { problem: "White powdery coating on leaves and berries", cause: "Powdery mildew", fix: "Open the canopy, remove leaves around clusters, use resistant cultivars." },
          { problem: "Berries shrivel into hard black mummies", cause: "Black rot", fix: "Remove mummies and infected canes; improve airflow." },
          { problem: "Vine grows lush leaves but little fruit", cause: "Overpruning, too much nitrogen or shade", fix: "Prune to the right number of buds and open the canopy to sun." },
          { problem: "Berries split open", cause: "Heavy rain after dry weather", fix: "Keep watering even; choose less split-prone cultivars." }
        ],
        suitability: {
          cold: { rating: "possible", note: "Use very cold-hardy hybrids and bury or protect canes in winter." },
          cool: { rating: "well", note: "Good with hardy table or wine grapes." },
          mild: { rating: "well", note: "Excellent; watch fungal diseases in humid areas." },
          subtropical: { rating: "possible", note: "Possible with heat-tolerant or disease-resistant cultivars; limited winter dormancy." },
          tropical: { rating: "no", note: "Hard to crop reliably without a defined dormant season." }
        }
      },
      storage: {
        room: "Keep out only briefly before serving; grapes soften and shrivel quickly in warmth.",
        refrigerator: "Refrigerate unwashed, dry clusters in a ventilated bag for about one to two weeks. Wash just before eating.",
        freezing: "Freeze whole, washed and dried berries on a tray; frozen grapes make a firm snack, but texture is poor once thawed.",
        preparation: "Rinse under cool running water and drain; do not use soap. Whole grapes are a choking hazard for young children, so cut lengthwise into quarters for toddlers.",
        cutFruit: "Halved grapes in a salad should be refrigerated and eaten within a day or two; do not leave out more than 2 hours.",
        mistakes: ["Washing before storing, which speeds mould", "Storing next to strong-smelling foods (grapes absorb odours)", "Leaving damaged or moldy berries in the bunch"],
        typical: { roomDaysMax: 2, fridgeDaysMax: 14 }, needsFridge: true,
        ethylene: "Non-climacteric with low ethylene output."
      },
      quality: {
        ripening: ["Grapes don't ripen further after harvest", "Green grapes turn slightly yellow-green when sweet; red/black varieties colour fully", "Fresh green stems indicate recent harvest"],
        normal: ["Whitish waxy 'bloom' on the skin", "A few shed berries at the bottom of the bag", "Slightly brown stem on older but sound clusters"],
        defects: ["Shatter — berries falling from the stem", "Sunburn — brown, leathery patches on skin", "Russeting or scarring from wind or insects"],
        spoilage: ["Soft, leaking berries with a wet, sticky bunch", "Grey fuzzy mould (Botrytis) or white powdery growth", "Brown, wrinkled berries with a sour, fermented smell", "Brown, shrivelled stems with mould spreading to the berries"],
        handling: ["Remove and discard any mouldy or leaking berries; check the whole bunch because mould spreads to neighbours", "Discard the bunch if mould is widespread or a sour, fermented smell is present", "Do not eat grapes with visible mould"]
      },
      facts: ["Raisins are dried grapes — the sugar concentrates as water is lost.", "The whitish bloom on grape skin is natural and washes off.", "Grapes grow on woody perennial vines that can live for decades.", "Vines are pruned hard every winter because fruit grows on the current season's shoots."],
      season: { harvest: [8, 9, 10], peak: [9, 10], shift: true, note: "In cool and temperate Northern Hemisphere regions (including Canada and the northern US) harvest is typically August–October. Table-grape supply is year-round through warm-region production and Southern Hemisphere imports (for example Chile and Peru in the northern winter).", regions: ["China", "Italy", "United States (California)", "Chile", "Peru", "Canada (Ontario, BC)"] },
      suggestions: ["How do I grow grapes at home?", "What nutrients are in grapes?", "How should I store grapes?", "Is the white film on grapes mould?", "How do I prune a grapevine?"],
      sources: common
    },

    /* ───────────────────────────── STRAWBERRY ───────────────────────────── */
    {
      key: "strawberry", name: "Strawberry", plural: "Strawberries", scientific: "Fragaria × ananassa", family: "Rosaceae", fruitType: "Aggregate accessory fruit",
      aliases: ["strawberry", "strawberries"], image: "assets/fruits/strawberry.svg",
      tagline: "A fragile perennial berry that doesn't ripen after picking.",
      overview: {
        description: "A bright red, aromatic fruit whose flesh is an enlarged receptacle carrying many tiny seed-like achenes on its surface. It grows on a low perennial plant that spreads by runners.",
        origin: "The garden strawberry arose in 18th-century Europe from a cross of two American species, Fragaria virginiana (North America) and F. chiloensis (Chile).",
        varieties: [
          { name: "June-bearing (e.g. Jewel, Kent)", note: "One large crop over 2–4 weeks in early summer." },
          { name: "Everbearing (e.g. Ozark Beauty)", note: "Two or three smaller flushes: early summer, late summer and early autumn." },
          { name: "Day-neutral (e.g. Albion, Seascape)", note: "Fruit continuously from late spring to frost when temperatures stay moderate." },
          { name: "Alpine (Fragaria vesca)", note: "Tiny, intensely flavoured berries; grows from seed and has no runners." }
        ],
        characteristics: ["Surface studded with achenes (the actual botanical 'fruits')", "Green leafy calyx (hull) attached", "Does not ripen after picking (non-climacteric)", "Plants spread through runners that root and form new plants"],
        similar: [
          { name: "Raspberry", how: "Raspberries are hollow, made of tiny drupelets, and pull away from the receptacle." },
          { name: "Wild strawberry", how: "Much smaller, with a stronger, more perfumed flavour." }
        ]
      },
      nutritionNotes: {
        highlights: ["Very high in vitamin C for its energy content.", "Provides fibre, folate and manganese.", "Low in sugar compared with most fruit."],
        compounds: ["Anthocyanins (pelargonidin glycosides)", "Ellagic acid", "Vitamin C"]
      },
      growing: {
        climate: "Cool to mild temperate. Plants are very winter-hardy but blossoms are frost-sensitive; extreme heat reduces fruit quality.",
        temperature: "Best fruit quality with mild days around 15–25 °C. Protect open blossoms from frost.",
        soil: "Well-drained, slightly acidic soil (pH about 5.5–6.8) rich in organic matter; raised beds help. Avoid sites that recently grew potatoes, peppers or eggplants (nightshade-family crops), which can carry Verticillium wilt.",
        sunlight: "Full sun, at least 6–8 hours.",
        water: "About 25 mm (1 in) per week, applied at the soil rather than on the fruit. Keep consistently moist during flowering and fruiting; straw mulch keeps berries clean.",
        planting: "Plant dormant crowns or transplants in early spring, 30–45 cm apart. Set the crown exactly at soil level: too deep and it rots, too shallow and the roots dry out.",
        propagation: "Runners (daughter plants), purchased disease-free crowns or tissue-culture plants; alpine types grow from seed.",
        stages: [
          { stage: "Establishment", timing: "First spring–summer", notes: "Remove flowers on June-bearers in year 1 to strengthen plants." },
          { stage: "Flower bud initiation", timing: "Late summer–autumn", notes: "Short days trigger buds in June-bearers." },
          { stage: "Overwintering", timing: "Winter", notes: "Mulch with straw after several hard frosts." },
          { stage: "Bloom and fruit", timing: "Late spring–early summer", notes: "Berries ripen roughly 4–6 weeks after blossoming." },
          { stage: "Renovation", timing: "After harvest", notes: "Mow, thin and fertilise June-bearers; replace beds every 3–4 years." }
        ],
        flowering: "White five-petalled flowers with a yellow centre, produced in clusters.",
        pollination: "Most cultivars are self-fertile; bees and wind improve fruit shape and size.",
        harvest: "Pick when fully red all over (strawberries won't sweeten after picking), keeping the green cap on. Pick every 1–2 days in warm weather, handling gently.",
        pests: ["Slugs", "Tarnished plant bug", "Spotted-wing drosophila", "Aphids", "Spider mites", "Birds"],
        diseases: ["Grey mould (Botrytis cinerea)", "Powdery mildew", "Leaf spot and leaf scorch", "Red stele and Verticillium wilt", "Anthracnose"],
        troubleshooting: [
          { problem: "Misshapen berries with pinched tips ('cat-facing')", cause: "Poor pollination or cold at bloom", fix: "Protect blossoms and encourage pollinators." },
          { problem: "Grey fuzzy rot on ripening fruit", cause: "Botrytis in cool, damp weather", fix: "Mulch with straw, improve airflow and pick promptly." },
          { problem: "Berries white at the shoulders", cause: "Ripening disorder, often from heat or rain", fix: "Allow to colour fully before picking; consistent water." },
          { problem: "Plants wilt in summer", cause: "Root disease or crown rot", fix: "Use certified plants, rotate beds and improve drainage." }
        ],
        suitability: {
          cold: { rating: "well", note: "Very hardy; mulch heavily over winter." },
          cool: { rating: "well", note: "Ideal range: reliable crops of June-bearing, everbearing and day-neutral types with straw mulch over winter." },
          mild: { rating: "well", note: "Excellent; day-neutral types extend the season." },
          subtropical: { rating: "possible", note: "Often grown as a cool-season annual through the mild winter." },
          tropical: { rating: "no", note: "Heat and humidity make it very difficult except in cool highlands." }
        }
      },
      storage: {
        room: "Keep out only briefly for flavour; berries soften and spoil quickly in warmth.",
        refrigerator: "Refrigerate promptly in a shallow, ventilated container, unwashed, with damaged berries removed. Best within three to seven days; wash just before eating.",
        freezing: "Hull, rinse and dry, then freeze berries on a tray before packing. Frozen berries are best for smoothies, sauces and baking.",
        preparation: "Rinse gently under cool running water just before eating, drain and pat dry; remove the green cap afterwards so the berry doesn't absorb water.",
        cutFruit: "Cut or hulled strawberries should be refrigerated and used within a day or two; do not leave out more than 2 hours.",
        mistakes: ["Washing before refrigerating, which speeds mould", "Leaving a single mouldy berry in the container — mould spreads fast", "Packing berries in a deep, sealed tub"],
        typical: { roomDaysMax: 1, fridgeDaysMax: 7 }, needsFridge: true,
        ethylene: "Non-climacteric and relatively insensitive to ethylene."
      },
      quality: {
        ripening: ["Strawberries are non-climacteric: they don't sweeten after picking", "Fully red with a glossy surface and fresh green cap indicates ripeness at harvest"],
        normal: ["Tiny yellow-brown achenes ('seeds') on the surface", "Slightly paler colour at the tip or shoulder in some varieties", "Small natural size differences within a punnet"],
        defects: ["White shoulders — under-ripe areas", "Cat-facing — misshapen tips from poor pollination", "Cracking or splitting after rain", "Pressure bruising from packing"],
        spoilage: ["Grey fuzzy mould (Botrytis), often starting at a bruise or the cap", "Soft, mushy, leaking juice or dull, dark patches", "Sour, fermented or alcoholic smell", "Wet, collapsing berries stuck to the container"],
        handling: ["Discard mouldy berries and any that touched them — mould spreads fast in a sealed container", "Do not trim mould and eat the rest of a soft berry", "Keep berries dry and cold; wash only before eating"]
      },
      facts: ["The red 'berry' is botanically an enlarged stem tip; the real fruits are the tiny achenes on its surface.", "A strawberry has about 200 achenes.", "Strawberries are in the rose family, alongside apples.", "Plants produce runners that can root and create new plants."],
      season: { harvest: [5, 6, 7, 8, 9], peak: [6, 7], shift: true, note: "In Canada and the northern US, June-bearing strawberries peak in June–July, with day-neutral and everbearing types fruiting into autumn. Warm-winter regions (California, Florida, Mexico) supply fruit much of the year.", regions: ["China", "United States (California, Florida)", "Mexico", "Turkey", "Spain", "Canada (Ontario, Québec, BC)"] },
      suggestions: ["How do I grow strawberries?", "What nutrients are in strawberries?", "How do I store strawberries so they last longer?", "Why do my strawberries get moldy so fast?", "What is the difference between June-bearing and day-neutral?"],
      sources: common
    },

    /* ───────────────────────────── GUAVA ───────────────────────────── */
    {
      key: "guava", name: "Guava", plural: "Guavas", scientific: "Psidium guajava", family: "Myrtaceae", fruitType: "Berry",
      aliases: ["guava", "guavas"], image: "assets/fruits/guava.svg",
      tagline: "A fragrant tropical berry exceptionally rich in vitamin C.",
      overview: {
        description: "A round to pear-shaped tropical fruit with thin green-to-yellow skin and intensely aromatic flesh that may be white, pink or red, with many small hard seeds in a central pulp.",
        origin: "Native to Central America, southern Mexico and northern South America; now widely grown across the tropics and subtropics.",
        varieties: [
          { name: "White-fleshed (e.g. Mexican Cream)", note: "Sweet, mild, creamy flesh; often eaten fresh." },
          { name: "Pink-fleshed (e.g. Ruby Supreme, Hawaiian Pink)", note: "Pink flesh with stronger aroma." },
          { name: "Allahabad Safeda", note: "A widely grown white-fleshed Indian cultivar with relatively few seeds." },
          { name: "Strawberry guava (Psidium cattleyanum)", note: "A related smaller species with deep red fruit and a berry-like flavour." }
        ],
        characteristics: ["Strong musky-sweet aroma when ripe", "Many small hard seeds embedded in the pulp", "Persistent 4–5 pointed sepals (the 'crown') at the blossom end", "Peels or flakes bark as the tree matures"],
        similar: [
          { name: "Feijoa (pineapple guava)", how: "Feijoa is oval with a waxy green skin and grainy flesh; it is a different genus." },
          { name: "Quince or green pear", how: "Pear flesh is gritty and lacks guava's strong aroma and the central seeded pulp." }
        ]
      },
      nutritionNotes: {
        highlights: ["One of the richest fruit sources of vitamin C, on a per-100 g basis.", "A high-fibre fruit; much of the fibre is in the seeds and skin.", "Provides potassium, folate and some vitamin A; pink types contain lycopene."],
        compounds: ["Lycopene (pink-fleshed types)", "Quercetin and other flavonoids", "Vitamin C"]
      },
      growing: {
        climate: "Tropical and subtropical. Mature trees survive brief light frost, but young trees are easily killed below about −2 °C; fruit quality is best in warm, sunny conditions.",
        temperature: "Optimum growth around 23–28 °C. Growth stalls in cool weather.",
        soil: "Tolerates a wide range of soils and pH (about 4.5–7.5) but needs good drainage; sandy loam with organic matter is ideal.",
        sunlight: "Full sun for best flowering and fruiting.",
        water: "Drought-tolerant once established, but regular watering improves fruit size and yield; avoid waterlogging.",
        planting: "Plant grafted or air-layered trees after frost risk. Space about 4–6 m for full-size trees, closer if heavily pruned. In cold regions, grow in a large pot and bring indoors for winter.",
        propagation: "Seeds germinate in roughly 2–8 weeks (a hot-water soak helps) but give variable plants; cuttings, air layering and grafting reproduce a variety true to type.",
        stages: [
          { stage: "Germination or rooting", timing: "2–8 weeks (seed); cuttings 4–8 weeks", notes: "Warm, humid conditions speed this up." },
          { stage: "Establishment", timing: "First 1–2 years", notes: "Shape the tree; protect from frost." },
          { stage: "Flowering", timing: "Flowers on new growth, often in spring and again in summer", notes: "White fragrant flowers with many stamens." },
          { stage: "Fruit development and harvest", timing: "About 90–150 days after flowering", notes: "Grafted or cutting-grown trees often fruit in 2–4 years; seedlings can take longer." }
        ],
        flowering: "White flowers with a brush of stamens, borne on new shoots; pruning stimulates flowering wood.",
        pollination: "Mostly self-fertile; insects increase fruit set and size.",
        harvest: "Harvest when skin lightens from dark to pale green or yellow, the fruit gives slightly to pressure and a sweet aroma develops. Guavas continue to ripen off the tree. Pick carefully — fruit is easily bruised.",
        pests: ["Fruit flies (e.g. Caribbean and Oriental fruit fly)", "Scale insects", "Whiteflies", "Mealybugs", "Root-knot nematodes"],
        diseases: ["Anthracnose", "Guava wilt (in parts of Asia and Florida)", "Algal leaf spot", "Fruit rot and Phytophthora"],
        troubleshooting: [
          { problem: "Fruit contains small white larvae", cause: "Fruit fly infestation", fix: "Pick fruit early, bag fruit on the tree and clear fallen fruit." },
          { problem: "Dark sunken spots on fruit", cause: "Anthracnose", fix: "Improve airflow, prune, use sanitation and resistant varieties." },
          { problem: "Tree flowers but drops fruit", cause: "Drought stress or poor pollination", fix: "Water regularly during flowering and fruit set." },
          { problem: "Sudden wilting of branches", cause: "Possible guava wilt disease", fix: "Remove affected tissue and consult your local agriculture authority." }
        ],
        suitability: {
          cold: { rating: "container", note: "Indoor container plant with high light only." },
          cool: { rating: "container", note: "Container tree brought indoors for winter." },
          mild: { rating: "container", note: "Pot culture with winter protection; ground planting risks frost loss." },
          subtropical: { rating: "well", note: "Well suited; protect young trees from frost." },
          tropical: { rating: "well", note: "The ideal climate; may crop in multiple flushes through the year." }
        }
      },
      storage: {
        room: "Ripen firm guavas at room temperature for a few days until they yield slightly and smell sweet; ripe fruit lasts only a few days.",
        refrigerator: "Refrigerate ripe fruit in a ventilated bag for up to about a week. Unripe guavas are chilling-sensitive, so ripen them first.",
        freezing: "Freeze peeled slices or purée in airtight containers; the strong flavour holds up well in drinks and sauces.",
        preparation: "Rinse under cool running water. The skin is edible; seeds are hard and can be strained from purée or juice.",
        cutFruit: "Cut guava should be refrigerated and eaten within a day or two; do not leave out more than 2 hours.",
        mistakes: ["Refrigerating unripe fruit", "Stacking fruit so it bruises", "Keeping ripe fruit at room temperature for more than a few days"],
        typical: { roomDaysMax: 4, fridgeDaysMax: 7 }, needsFridge: false,
        ethylene: "Climacteric; ripening fruit produces ethylene and softens quickly."
      },
      quality: {
        ripening: ["Skin shifts from dark green toward light green or yellow", "Aroma becomes strongly sweet and musky", "Fruit yields slightly when pressed"],
        normal: ["Small scars or russet spots on the skin", "Hard seeds in the pulp", "Colour varies by cultivar (pale green to yellow)"],
        defects: ["Scab-like surface blemishes (cosmetic)", "Hardened, gritty flesh in some seedlings (stone cells)", "Sunburn on exposed fruit"],
        spoilage: ["Very soft, mushy flesh with dark sunken patches", "White or grey fuzzy mould at the blossom end", "Fruit fly larvae (small white maggots) in the pulp", "Sour or fermented smell and leaking juice"],
        handling: ["Discard guavas with mould, leaking rot or larvae", "Do not eat fruit with large dark rotten areas", "Ripen at room temperature and refrigerate once ripe"]
      },
      facts: ["Guava has several times more vitamin C than an orange, weight for weight.", "Guava leaves are used to make tea in many cultures.", "The fruit is botanically a berry.", "India, Pakistan and Mexico are among the largest producers."],
      season: { harvest: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], peak: [], shift: false, note: "Guava can fruit more than once a year in tropical regions and harvest timing varies widely by region and cultivar (for example, northern India commonly has monsoon-season and winter crops). There's no single global peak.", regions: ["India", "Pakistan", "Mexico", "Brazil", "Indonesia", "United States (Florida, Hawaii)"] },
      suggestions: ["Can I grow guava in a pot?", "What nutrients are in guava?", "How do I know when a guava is ripe?", "How should I store guavas?", "What are the white worms sometimes found in guava?"],
      sources: common
    },

    /* ───────────────────────────── POMEGRANATE ───────────────────────────── */
    {
      key: "pomegranate", name: "Pomegranate", plural: "Pomegranates", scientific: "Punica granatum", family: "Lythraceae", fruitType: "Balausta (a berry-like fruit)",
      aliases: ["pomegranate", "pomegranates"], image: "assets/fruits/pomegranate.svg",
      tagline: "A leathery-rinded fruit packed with juicy seed arils.",
      overview: {
        description: "A round fruit with a tough, leathery rind and a crown-like calyx. Inside, membranes divide hundreds of juicy, ruby-coloured arils, each surrounding a crunchy seed.",
        origin: "Native to the region from Iran to northern India; cultivated since antiquity around the Mediterranean, Middle East and South Asia.",
        varieties: [
          { name: "Wonderful", note: "The leading commercial type in the US; deep red, tart-sweet, large." },
          { name: "Angel Red", note: "Early-ripening with soft seeds." },
          { name: "Eversweet", note: "A low-acid, clear-juice type with soft seeds." },
          { name: "Nana (dwarf)", note: "An ornamental dwarf, grown mainly in pots." }
        ],
        characteristics: ["Leathery rind that protects the interior", "Crown-shaped calyx at the blossom end", "Arils separated by bitter white membranes", "Deciduous shrub or small tree with glossy leaves and orange-red flowers"],
        similar: [
          { name: "Red apple", how: "Apples have a smooth skin and no crown-like calyx, and are filled with a firm flesh instead of arils." },
          { name: "Persimmon", how: "Persimmons have a thin skin with a leafy cap on top and soft, orange flesh." }
        ]
      },
      nutritionNotes: {
        highlights: ["The edible arils supply fibre (from the crunchy seeds) and vitamin K.", "Contain vitamin C, folate and potassium.", "Whole arils provide more fibre than strained juice."],
        compounds: ["Punicalagins (ellagitannins, mainly in juice and rind)", "Anthocyanins (red arils)", "Punicic acid (seed oil)"]
      },
      growing: {
        climate: "Subtropical to warm temperate with hot, dry summers and mild winters (Mediterranean-type). Needs a long hot season for ripe, sweet fruit.",
        temperature: "Dormant trees can survive down to about −10 °C for hardy cultivars, though stems are damaged by colder; fruit ripening needs sustained heat.",
        soil: "Tolerant of poor, alkaline and slightly saline soil (pH about 5.5–7.5) but needs good drainage.",
        sunlight: "Full sun, at least 6–8 hours, for good flowering and fruit colour.",
        water: "Established plants tolerate drought, but irregular watering — especially heavy rain or irrigation after dry spells — causes fruit cracking. Water deeply and evenly while fruit develops.",
        planting: "Plant container-grown trees after frost risk, about 3–5 m apart as large shrubs or trees. Container dwarfs need a deep pot and winter protection.",
        propagation: "Hardwood cuttings root easily and reproduce the variety true to type. Seed gives variable plants.",
        stages: [
          { stage: "Establishment", timing: "Years 1–2", notes: "Form a few strong stems; remove excess suckers." },
          { stage: "Flowering", timing: "Spring–early summer", notes: "Showy orange-red flowers; some are male-only and drop." },
          { stage: "Fruit development", timing: "About 5–7 months after flowering", notes: "Consistent water prevents splitting." },
          { stage: "Harvest", timing: "Autumn in the Northern Hemisphere", notes: "Fruit doesn't ripen after picking; plants bear significant crops from about years 3–5." }
        ],
        flowering: "Bell-shaped orange-red blossoms; hermaphrodite flowers set fruit while smaller male-only flowers drop.",
        pollination: "Self-fertile, but bees and cross-pollination increase set and fruit size.",
        harvest: "Pick when the skin has deepened in colour, the fruit has a metallic sound when tapped and the sides flatten slightly. Cut with pruners and harvest before heavy autumn rain to reduce splitting.",
        pests: ["Leaf-footed bugs", "Pomegranate butterfly (anar butterfly, South Asia)", "Fruit flies", "Aphids", "Whiteflies"],
        diseases: ["Heart rot / black heart (Aspergillus and Alternaria species)", "Bacterial blight (Xanthomonas)", "Fruit rot and Cercospora leaf spot", "Physiological cracking"],
        troubleshooting: [
          { problem: "Fruit split open on the tree", cause: "Irregular watering or rain after drought", fix: "Water evenly; harvest ripe fruit promptly." },
          { problem: "Plant flowers heavily but few fruit set", cause: "Many flowers are functionally male; weak pollination or cold", fix: "Normal to a degree; encourage bees and give the plant enough sun and warmth." },
          { problem: "Fruit looks fine but rots inside", cause: "Black heart fungi entering through the blossom end", fix: "Sanitation and good airflow; remove diseased fruit." },
          { problem: "Many suckers at the base", cause: "Natural growth habit", fix: "Prune to leave 3–5 main stems." }
        ],
        suitability: {
          cold: { rating: "container", note: "Pot culture with winter dormancy in a cold but frost-free space; fruit is unlikely." },
          cool: { rating: "container", note: "Hardy cultivars may survive in a sheltered spot, but a pot brought indoors is safer." },
          mild: { rating: "possible", note: "Possible with a hardy cultivar in a hot, sheltered site." },
          subtropical: { rating: "well", note: "Ideal — hot dry summers and mild winters." },
          tropical: { rating: "possible", note: "Grows, but humid rainy conditions often cause fruit splitting and disease." }
        }
      },
      storage: {
        room: "Whole fruit keeps one to two weeks in a cool, dry place away from direct sun.",
        refrigerator: "Whole fruit keeps for about one to two months in the refrigerator. Loose arils last about three to five days in a covered container.",
        freezing: "Spread arils on a tray, freeze, then pack. They keep for months and are ideal for smoothies and sauces.",
        preparation: "Wash the outside before cutting so the knife doesn't carry surface contamination into the arils. Score and break open the fruit under water or over a bowl, then separate the arils from the bitter white membrane.",
        cutFruit: "Loose arils should be refrigerated and eaten within a few days; do not leave out more than 2 hours.",
        mistakes: ["Leaving cut arils out at room temperature", "Storing a cracked fruit for long", "Cutting without washing the rind first"],
        typical: { roomDaysMax: 14, fridgeDaysMax: 60 }, needsFridge: false,
        ethylene: "Non-climacteric; low ethylene output."
      },
      quality: {
        ripening: ["Non-climacteric: it doesn't ripen after picking", "Heavy for its size and firm with taut, slightly angular skin"],
        normal: ["Skin colour ranging from pink to deep red; small blemishes or scarring", "Hard, leathery rind", "Hard seeds inside the arils"],
        defects: ["Cracking or splitting on the tree", "Sunburn on exposed skin", "Internal black heart disease (often invisible from outside)"],
        spoilage: ["Soft, sunken, mouldy areas on the rind, especially at the crown", "Leaking juice or a wet, sticky rind", "Brown, slimy or mouldy arils with a fermented or sour smell", "Light, shrivelled fruit that sounds hollow when tapped"],
        handling: ["Discard fruit with mould on the rind or arils, or with a sour or fermented smell", "A hard, dry rind with small marks is normal; internal rot can occur without outside signs, so inspect arils when opening", "Brown, slimy arils should be thrown out"]
      },
      facts: ["A single pomegranate can contain hundreds of seeds, each surrounded by an aril.", "The calyx 'crown' is thought to have inspired the shape of some royal crowns.", "Pomegranate juice can stain, so work in a way that shields clothing.", "The tree can live for decades and bear fruit for many years."],
      season: { harvest: [9, 10, 11, 12], peak: [10, 11], shift: true, note: "Northern Hemisphere harvest is typically September–December, with supply from Southern Hemisphere producers (for example Peru, Chile, South Africa) in the northern spring. Most Canadian pomegranates are imported.", regions: ["India", "Iran", "Turkey", "United States (California)", "Spain", "Peru"] },
      suggestions: ["How do I open a pomegranate?", "What nutrients are in pomegranates?", "How do I grow a pomegranate tree?", "How do I store pomegranate seeds?", "How can I tell if a pomegranate is ripe or bad?"],
      sources: common
    }
  ];

  const byKey = Object.fromEntries(fruits.map(f => [f.key, f]));
  const aliasIndex = {};
  fruits.forEach(f => f.aliases.forEach(a => (aliasIndex[a] = f.key)));

  return {
    fruits, byKey, climates: CLIMATES, sources: SRC,
    /** Resolve "grapes", "Apples", "edible apple" style input to a fruit object (or null). */
    find(input) {
      const s = String(input == null ? "" : input).toLowerCase().replace(/^(edible|inedible)\s+/, "").replace(/[_-]+/g, " ").trim();
      return byKey[aliasIndex[s] || s] || null;
    }
  };
});
