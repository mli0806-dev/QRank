const TIER_POINTS = {
    common: 10,
    known: 30,
    rare: 60,
    deepcut: 85,
    perfect: 100
};

const PROMPT_POOL = [
    {
        id: "noble-gases",
        category: "AP Chemistry",
        text: "Name a noble gas.",
        answers: [
            { canonical: "Helium", aliases: ["he"], tier: "common" },
            { canonical: "Neon", aliases: ["ne"], tier: "common" },
            { canonical: "Argon", aliases: ["ar"], tier: "known" },
            { canonical: "Krypton", aliases: ["kr"], tier: "rare" },
            { canonical: "Xenon", aliases: ["xe"], tier: "deepcut" },
            { canonical: "Radon", aliases: ["rn"], tier: "deepcut" },
            { canonical: "Oganesson", aliases: ["og"], tier: "perfect" }
        ]
    },
    {
        id: "cell-organelles",
        category: "AP Biology",
        text: "Name an organelle found in a eukaryotic cell.",
        answers: [
            { canonical: "Nucleus", aliases: [], tier: "common" },
            { canonical: "Mitochondria", aliases: ["mitochondrion"], tier: "common" },
            { canonical: "Ribosome", aliases: ["ribosomes"], tier: "known" },
            { canonical: "Golgi apparatus", aliases: ["golgi body", "golgi complex"], tier: "known" },
            { canonical: "Endoplasmic reticulum", aliases: ["er", "smooth er", "rough er"], tier: "rare" },
            { canonical: "Chloroplast", aliases: [], tier: "rare" },
            { canonical: "Lysosome", aliases: [], tier: "rare" },
            { canonical: "Vacuole", aliases: [], tier: "deepcut" },
            { canonical: "Peroxisome", aliases: [], tier: "perfect" },
            { canonical: "Centriole", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "amino-acids",
        category: "AP Biology",
        text: "Name one of the 20 standard amino acids.",
        answers: [
            { canonical: "Glycine", aliases: ["gly"], tier: "common" },
            { canonical: "Alanine", aliases: ["ala"], tier: "common" },
            { canonical: "Valine", aliases: ["val"], tier: "known" },
            { canonical: "Leucine", aliases: ["leu"], tier: "known" },
            { canonical: "Isoleucine", aliases: ["ile"], tier: "known" },
            { canonical: "Serine", aliases: ["ser"], tier: "rare" },
            { canonical: "Threonine", aliases: ["thr"], tier: "rare" },
            { canonical: "Cysteine", aliases: ["cys"], tier: "rare" },
            { canonical: "Methionine", aliases: ["met"], tier: "rare" },
            { canonical: "Proline", aliases: ["pro"], tier: "rare" },
            { canonical: "Phenylalanine", aliases: ["phe"], tier: "deepcut" },
            { canonical: "Tyrosine", aliases: ["tyr"], tier: "deepcut" },
            { canonical: "Asparagine", aliases: ["asn"], tier: "deepcut" },
            { canonical: "Glutamine", aliases: ["gln"], tier: "deepcut" },
            { canonical: "Aspartate", aliases: ["asp", "aspartic acid"], tier: "deepcut" },
            { canonical: "Glutamate", aliases: ["glu", "glutamic acid"], tier: "deepcut" },
            { canonical: "Lysine", aliases: ["lys"], tier: "deepcut" },
            { canonical: "Arginine", aliases: ["arg"], tier: "perfect" },
            { canonical: "Histidine", aliases: ["his"], tier: "perfect" },
            { canonical: "Tryptophan", aliases: ["trp"], tier: "perfect" }
        ]
    },
    {
        id: "bill-of-rights",
        category: "AP US Government",
        text: "Name one of the first ten amendments to the US Constitution (the Bill of Rights) by number.",
        answers: [
            { canonical: "1st Amendment", aliases: ["1", "first", "first amendment", "1st"], tier: "common" },
            { canonical: "2nd Amendment", aliases: ["2", "second", "second amendment", "2nd"], tier: "common" },
            { canonical: "4th Amendment", aliases: ["4", "fourth", "fourth amendment", "4th"], tier: "known" },
            { canonical: "5th Amendment", aliases: ["5", "fifth", "fifth amendment", "5th"], tier: "known" },
            { canonical: "6th Amendment", aliases: ["6", "sixth", "sixth amendment", "6th"], tier: "rare" },
            { canonical: "8th Amendment", aliases: ["8", "eighth", "eighth amendment", "8th"], tier: "rare" },
            { canonical: "9th Amendment", aliases: ["9", "ninth", "ninth amendment", "9th"], tier: "deepcut" },
            { canonical: "10th Amendment", aliases: ["10", "tenth", "tenth amendment", "10th"], tier: "deepcut" },
            { canonical: "3rd Amendment", aliases: ["3", "third", "third amendment", "3rd"], tier: "perfect" },
            { canonical: "7th Amendment", aliases: ["7", "seventh", "seventh amendment", "7th"], tier: "perfect" }
        ]
    },
    {
        id: "scotus-cases",
        category: "AP US Government",
        text: "Name a landmark US Supreme Court case.",
        answers: [
            { canonical: "Brown v. Board of Education", aliases: ["brown v board", "brown v board of education", "brown"], tier: "common" },
            { canonical: "Roe v. Wade", aliases: ["roe v wade", "roe"], tier: "common" },
            { canonical: "Marbury v. Madison", aliases: ["marbury v madison", "marbury"], tier: "known" },
            { canonical: "Miranda v. Arizona", aliases: ["miranda v arizona", "miranda"], tier: "known" },
            { canonical: "Plessy v. Ferguson", aliases: ["plessy v ferguson", "plessy"], tier: "rare" },
            { canonical: "McCulloch v. Maryland", aliases: ["mcculloch v maryland", "mcculloch"], tier: "rare" },
            { canonical: "Gideon v. Wainwright", aliases: ["gideon v wainwright", "gideon"], tier: "deepcut" },
            { canonical: "Tinker v. Des Moines", aliases: ["tinker v des moines", "tinker"], tier: "deepcut" },
            { canonical: "Citizens United v. FEC", aliases: ["citizens united v fec", "citizens united"], tier: "perfect" },
            { canonical: "Schenck v. United States", aliases: ["schenck v united states", "schenck"], tier: "perfect" }
        ]
    },
    {
        id: "new-deal",
        category: "APUSH",
        text: "Name a New Deal program or agency.",
        answers: [
            { canonical: "Social Security Administration", aliases: ["ssa", "social security"], tier: "common" },
            { canonical: "Federal Deposit Insurance Corporation", aliases: ["fdic"], tier: "common" },
            { canonical: "Works Progress Administration", aliases: ["wpa"], tier: "known" },
            { canonical: "Civilian Conservation Corps", aliases: ["ccc"], tier: "known" },
            { canonical: "Tennessee Valley Authority", aliases: ["tva"], tier: "rare" },
            { canonical: "Securities and Exchange Commission", aliases: ["sec"], tier: "rare" },
            { canonical: "Agricultural Adjustment Administration", aliases: ["aaa"], tier: "deepcut" },
            { canonical: "Federal Housing Administration", aliases: ["fha"], tier: "deepcut" },
            { canonical: "National Recovery Administration", aliases: ["nra"], tier: "perfect" },
            { canonical: "Public Works Administration", aliases: ["pwa"], tier: "perfect" }
        ]
    },
    {
        id: "civil-war-battles",
        category: "APUSH",
        text: "Name a Civil War battle.",
        answers: [
            { canonical: "Gettysburg", aliases: ["battle of gettysburg"], tier: "common" },
            { canonical: "Antietam", aliases: ["battle of antietam"], tier: "common" },
            { canonical: "Bull Run", aliases: ["battle of bull run", "manassas"], tier: "known" },
            { canonical: "Shiloh", aliases: ["battle of shiloh"], tier: "known" },
            { canonical: "Vicksburg", aliases: ["battle of vicksburg", "siege of vicksburg"], tier: "rare" },
            { canonical: "Fredericksburg", aliases: ["battle of fredericksburg"], tier: "rare" },
            { canonical: "Chancellorsville", aliases: ["battle of chancellorsville"], tier: "deepcut" },
            { canonical: "Chattanooga", aliases: ["battle of chattanooga"], tier: "deepcut" },
            { canonical: "Atlanta", aliases: ["battle of atlanta"], tier: "perfect" },
            { canonical: "Appomattox", aliases: ["appomattox court house", "battle of appomattox"], tier: "perfect" }
        ]
    },
    {
        id: "polyatomic-ions",
        category: "AP Chemistry",
        text: "Name a polyatomic ion.",
        answers: [
            { canonical: "Hydroxide", aliases: ["oh"], tier: "common" },
            { canonical: "Nitrate", aliases: ["no3"], tier: "common" },
            { canonical: "Sulfate", aliases: ["so4"], tier: "known" },
            { canonical: "Carbonate", aliases: ["co3"], tier: "known" },
            { canonical: "Ammonium", aliases: ["nh4"], tier: "rare" },
            { canonical: "Phosphate", aliases: ["po4"], tier: "rare" },
            { canonical: "Acetate", aliases: ["ch3coo", "c2h3o2"], tier: "deepcut" },
            { canonical: "Bicarbonate", aliases: ["hco3", "hydrogen carbonate"], tier: "deepcut" },
            { canonical: "Permanganate", aliases: ["mno4"], tier: "perfect" },
            { canonical: "Chromate", aliases: ["cro4"], tier: "perfect" }
        ]
    },
    {
        id: "ap-psych-theorists",
        category: "AP Psychology",
        text: "Name a psychologist studied in AP Psychology.",
        answers: [
            { canonical: "Sigmund Freud", aliases: ["freud"], tier: "common" },
            { canonical: "B.F. Skinner", aliases: ["skinner", "b f skinner"], tier: "common" },
            { canonical: "Ivan Pavlov", aliases: ["pavlov"], tier: "known" },
            { canonical: "Jean Piaget", aliases: ["piaget"], tier: "known" },
            { canonical: "Abraham Maslow", aliases: ["maslow"], tier: "rare" },
            { canonical: "Stanley Milgram", aliases: ["milgram"], tier: "rare" },
            { canonical: "Erik Erikson", aliases: ["erikson"], tier: "deepcut" },
            { canonical: "Albert Bandura", aliases: ["bandura"], tier: "deepcut" },
            { canonical: "Lev Vygotsky", aliases: ["vygotsky"], tier: "perfect" },
            { canonical: "Lawrence Kohlberg", aliases: ["kohlberg"], tier: "perfect" }
        ]
    },
    {
        id: "renewable-energy",
        category: "AP Environmental Science",
        text: "Name a renewable energy source.",
        answers: [
            { canonical: "Solar", aliases: ["solar power", "solar energy"], tier: "common" },
            { canonical: "Wind", aliases: ["wind power", "wind energy"], tier: "common" },
            { canonical: "Hydroelectric", aliases: ["hydro", "hydropower"], tier: "known" },
            { canonical: "Geothermal", aliases: [], tier: "rare" },
            { canonical: "Biomass", aliases: [], tier: "deepcut" },
            { canonical: "Tidal", aliases: ["tidal power", "tidal energy"], tier: "perfect" },
            { canonical: "Wave", aliases: ["wave power", "wave energy"], tier: "perfect" }
        ]
    },
    {
        id: "non-renewable-energy",
        category: "AP Environmental Science",
        text: "Name a non-renewable energy source.",
        answers: [
            { canonical: "Coal", aliases: [], tier: "common" },
            { canonical: "Oil", aliases: ["petroleum", "crude oil"], tier: "common" },
            { canonical: "Natural Gas", aliases: [], tier: "known" },
            { canonical: "Nuclear", aliases: ["nuclear power", "nuclear energy"], tier: "perfect" }
        ]
    },
    {
        id: "alkali-metals",
        category: "AP Chemistry",
        text: "Name an alkali metal.",
        answers: [
            { canonical: "Lithium", aliases: ["li"], tier: "common" },
            { canonical: "Sodium", aliases: ["na"], tier: "common" },
            { canonical: "Potassium", aliases: ["k"], tier: "known" },
            { canonical: "Rubidium", aliases: ["rb"], tier: "rare" },
            { canonical: "Cesium", aliases: ["caesium", "cs"], tier: "deepcut" },
            { canonical: "Francium", aliases: ["fr"], tier: "perfect" }
        ]
    },
    {
        id: "chemical-bonds",
        category: "AP Chemistry",
        text: "Name a type of chemical bond.",
        answers: [
            { canonical: "Ionic", aliases: ["ionic bond", "ionic bonding"], tier: "common" },
            { canonical: "Covalent", aliases: ["covalent bond", "covalent bonding"], tier: "common" },
            { canonical: "Hydrogen Bond", aliases: ["hydrogen bonding"], tier: "known" },
            { canonical: "Metallic", aliases: ["metallic bond", "metallic bonding"], tier: "rare" },
            { canonical: "Van der Waals", aliases: ["van der waals bond", "london dispersion"], tier: "perfect" }
        ]
    },
    {
        id: "mitosis-phases",
        category: "AP Biology",
        text: "Name a phase of mitosis.",
        answers: [
            { canonical: "Prophase", aliases: [], tier: "common" },
            { canonical: "Metaphase", aliases: [], tier: "common" },
            { canonical: "Anaphase", aliases: [], tier: "known" },
            { canonical: "Telophase", aliases: [], tier: "known" },
            { canonical: "Prometaphase", aliases: [], tier: "rare" }
        ]
    },
    {
        id: "kingdoms-of-life",
        category: "AP Biology",
        text: "Name a kingdom of life (traditional five-kingdom classification).",
        answers: [
            { canonical: "Animalia", aliases: ["animal"], tier: "common" },
            { canonical: "Plantae", aliases: ["plant"], tier: "common" },
            { canonical: "Fungi", aliases: ["fungus"], tier: "known" },
            { canonical: "Protista", aliases: ["protist"], tier: "rare" },
            { canonical: "Monera", aliases: ["bacteria", "eubacteria"], tier: "perfect" }
        ]
    },
    {
        id: "early-presidents",
        category: "APUSH",
        text: "Name one of the first five US Presidents.",
        answers: [
            { canonical: "George Washington", aliases: ["washington"], tier: "common" },
            { canonical: "Thomas Jefferson", aliases: ["jefferson"], tier: "common" },
            { canonical: "John Adams", aliases: ["adams"], tier: "known" },
            { canonical: "James Madison", aliases: ["madison"], tier: "known" },
            { canonical: "James Monroe", aliases: ["monroe"], tier: "rare" }
        ]
    },
    {
        id: "cabinet-departments",
        category: "AP US Government",
        text: "Name a cabinet-level department in the US federal government.",
        answers: [
            { canonical: "Department of State", aliases: ["state", "state department"], tier: "common" },
            { canonical: "Department of Defense", aliases: ["defense", "defense department"], tier: "common" },
            { canonical: "Department of the Treasury", aliases: ["treasury", "treasury department"], tier: "known" },
            { canonical: "Department of Justice", aliases: ["justice", "justice department"], tier: "known" },
            { canonical: "Department of Education", aliases: ["education", "education department"], tier: "rare" },
            { canonical: "Department of the Interior", aliases: ["interior", "interior department"], tier: "rare" },
            { canonical: "Department of Agriculture", aliases: ["agriculture", "agriculture department"], tier: "deepcut" },
            { canonical: "Department of Commerce", aliases: ["commerce", "commerce department"], tier: "deepcut" },
            { canonical: "Department of Labor", aliases: ["labor", "labor department"], tier: "deepcut" },
            { canonical: "Department of Energy", aliases: ["energy", "energy department"], tier: "perfect" },
            { canonical: "Department of Transportation", aliases: ["transportation", "transportation department"], tier: "perfect" },
            { canonical: "Department of Homeland Security", aliases: ["homeland security"], tier: "perfect" }
        ]
    },
    {
        id: "first-amendment-freedoms",
        category: "AP US Government",
        text: "Name a freedom protected by the First Amendment.",
        answers: [
            { canonical: "Speech", aliases: ["freedom of speech"], tier: "common" },
            { canonical: "Religion", aliases: ["freedom of religion"], tier: "common" },
            { canonical: "Press", aliases: ["freedom of the press"], tier: "known" },
            { canonical: "Assembly", aliases: ["freedom of assembly", "right to assemble"], tier: "rare" },
            { canonical: "Petition", aliases: ["right to petition"], tier: "perfect" }
        ]
    },
    {
        id: "piaget-stages",
        category: "AP Psychology",
        text: "Name one of Piaget's stages of cognitive development.",
        answers: [
            { canonical: "Sensorimotor", aliases: [], tier: "common" },
            { canonical: "Preoperational", aliases: [], tier: "known" },
            { canonical: "Concrete Operational", aliases: [], tier: "rare" },
            { canonical: "Formal Operational", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "julio-claudian-emperors",
        category: "AP European History",
        text: "Name a Julio-Claudian Roman emperor.",
        answers: [
            { canonical: "Augustus", aliases: ["octavian"], tier: "common" },
            { canonical: "Nero", aliases: [], tier: "common" },
            { canonical: "Caligula", aliases: [], tier: "known" },
            { canonical: "Claudius", aliases: [], tier: "known" },
            { canonical: "Tiberius", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "continents",
        category: "AP Human Geography",
        text: "Name a continent.",
        answers: [
            { canonical: "Africa", aliases: [], tier: "common" },
            { canonical: "Asia", aliases: [], tier: "common" },
            { canonical: "Europe", aliases: [], tier: "known" },
            { canonical: "North America", aliases: [], tier: "known" },
            { canonical: "South America", aliases: [], tier: "rare" },
            { canonical: "Australia", aliases: ["oceania"], tier: "rare" },
            { canonical: "Antarctica", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "spread-stats",
        category: "AP Statistics",
        text: "Name a measure of center or spread used in statistics.",
        answers: [
            { canonical: "Mean", aliases: ["average"], tier: "common" },
            { canonical: "Median", aliases: [], tier: "common" },
            { canonical: "Mode", aliases: [], tier: "known" },
            { canonical: "Range", aliases: [], tier: "known" },
            { canonical: "Standard Deviation", aliases: [], tier: "rare" },
            { canonical: "Variance", aliases: [], tier: "deepcut" },
            { canonical: "Interquartile Range", aliases: ["iqr"], tier: "perfect" }
        ]
    },
    {
        id: "probability-distributions",
        category: "AP Statistics",
        text: "Name a type of probability distribution.",
        answers: [
            { canonical: "Normal", aliases: ["normal distribution", "gaussian"], tier: "common" },
            { canonical: "Binomial", aliases: ["binomial distribution"], tier: "common" },
            { canonical: "Uniform", aliases: ["uniform distribution"], tier: "known" },
            { canonical: "Poisson", aliases: ["poisson distribution"], tier: "rare" },
            { canonical: "Geometric", aliases: ["geometric distribution"], tier: "deepcut" },
            { canonical: "Exponential", aliases: ["exponential distribution"], tier: "perfect" },
            { canonical: "Chi-Square", aliases: ["chi squared", "chi square distribution"], tier: "perfect" }
        ]
    },
    {
        id: "sorting-algorithms",
        category: "AP Computer Science",
        text: "Name a sorting algorithm.",
        answers: [
            { canonical: "Bubble Sort", aliases: [], tier: "common" },
            { canonical: "Selection Sort", aliases: [], tier: "common" },
            { canonical: "Insertion Sort", aliases: [], tier: "known" },
            { canonical: "Merge Sort", aliases: [], tier: "known" },
            { canonical: "Quick Sort", aliases: ["quicksort"], tier: "rare" },
            { canonical: "Heap Sort", aliases: [], tier: "deepcut" },
            { canonical: "Radix Sort", aliases: [], tier: "perfect" },
            { canonical: "Shell Sort", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "data-structures",
        category: "AP Computer Science",
        text: "Name a data structure.",
        answers: [
            { canonical: "Array", aliases: [], tier: "common" },
            { canonical: "Linked List", aliases: [], tier: "common" },
            { canonical: "Stack", aliases: [], tier: "known" },
            { canonical: "Queue", aliases: [], tier: "known" },
            { canonical: "Tree", aliases: ["binary tree"], tier: "rare" },
            { canonical: "Graph", aliases: [], tier: "rare" },
            { canonical: "Hash Table", aliases: ["hash map"], tier: "deepcut" },
            { canonical: "Heap", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "literary-devices",
        category: "AP English",
        text: "Name a literary device.",
        answers: [
            { canonical: "Metaphor", aliases: [], tier: "common" },
            { canonical: "Simile", aliases: [], tier: "common" },
            { canonical: "Irony", aliases: [], tier: "known" },
            { canonical: "Foreshadowing", aliases: [], tier: "known" },
            { canonical: "Alliteration", aliases: [], tier: "rare" },
            { canonical: "Personification", aliases: [], tier: "rare" },
            { canonical: "Symbolism", aliases: [], tier: "deepcut" },
            { canonical: "Imagery", aliases: [], tier: "deepcut" },
            { canonical: "Hyperbole", aliases: [], tier: "perfect" },
            { canonical: "Onomatopoeia", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "art-movements",
        category: "AP Art History",
        text: "Name an art movement.",
        answers: [
            { canonical: "Renaissance", aliases: [], tier: "common" },
            { canonical: "Impressionism", aliases: [], tier: "common" },
            { canonical: "Cubism", aliases: [], tier: "known" },
            { canonical: "Baroque", aliases: [], tier: "known" },
            { canonical: "Surrealism", aliases: [], tier: "rare" },
            { canonical: "Romanticism", aliases: [], tier: "rare" },
            { canonical: "Realism", aliases: [], tier: "deepcut" },
            { canonical: "Expressionism", aliases: [], tier: "deepcut" },
            { canonical: "Rococo", aliases: [], tier: "perfect" },
            { canonical: "Neoclassicism", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "fed-monetary-tools",
        category: "AP Macroeconomics",
        text: "Name a tool the Federal Reserve uses to carry out monetary policy.",
        answers: [
            { canonical: "Open Market Operations", aliases: [], tier: "common" },
            { canonical: "Discount Rate", aliases: [], tier: "known" },
            { canonical: "Reserve Requirement", aliases: [], tier: "rare" },
            { canonical: "Interest on Reserves", aliases: [], tier: "deepcut" },
            { canonical: "Quantitative Easing", aliases: ["qe"], tier: "perfect" }
        ]
    },
    {
        id: "market-structures",
        category: "AP Microeconomics",
        text: "Name a type of market structure studied in economics.",
        answers: [
            { canonical: "Monopoly", aliases: [], tier: "common" },
            { canonical: "Perfect Competition", aliases: [], tier: "common" },
            { canonical: "Oligopoly", aliases: [], tier: "known" },
            { canonical: "Monopolistic Competition", aliases: [], tier: "perfect" }
        ]
    },
    {
        id: "fundamental-forces",
        category: "AP Physics",
        text: "Name a fundamental force of nature.",
        answers: [
            { canonical: "Gravity", aliases: ["gravitational force"], tier: "common" },
            { canonical: "Electromagnetism", aliases: ["electromagnetic force"], tier: "known" },
            { canonical: "Strong Nuclear Force", aliases: ["strong force"], tier: "rare" },
            { canonical: "Weak Nuclear Force", aliases: ["weak force"], tier: "perfect" }
        ]
    },
    {
        id: "energy-units",
        category: "AP Physics",
        text: "Name a unit used to measure energy.",
        answers: [
            { canonical: "Joule", aliases: [], tier: "common" },
            { canonical: "Calorie", aliases: [], tier: "common" },
            { canonical: "Kilowatt-hour", aliases: ["kwh"], tier: "known" },
            { canonical: "Electronvolt", aliases: ["ev"], tier: "deepcut" },
            { canonical: "BTU", aliases: ["british thermal unit"], tier: "perfect" }
        ]
    },
    {
        id: "derivative-rules",
        category: "AP Calculus",
        text: "Name a derivative rule.",
        answers: [
            { canonical: "Power Rule", aliases: [], tier: "common" },
            { canonical: "Chain Rule", aliases: [], tier: "common" },
            { canonical: "Product Rule", aliases: [], tier: "known" },
            { canonical: "Quotient Rule", aliases: [], tier: "rare" },
            { canonical: "Sum Rule", aliases: [], tier: "perfect" }
        ]
    }
];

const PROMPTS_PER_DAY = 7;

const RANKS = [
    { minScore: 0, name: "AP Score: 1" },
    { minScore: 140, name: "AP Score: 2" },
    { minScore: 280, name: "AP Score: 3" },
    { minScore: 420, name: "AP Score: 4" },
    { minScore: 560, name: "AP Score: 5" }
];

function normalize(value) {
    return String(value ?? "")
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/['".]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .replace(/^(the|a|an) /, "")
        .trim();
}

function hashString(value) {
    let hash = 0;

    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
    }

    return hash >>> 0;
}

function mulberry32(seed) {
    let state = seed >>> 0;

    return function next() {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function todayKey() {
    return new Date().toISOString().slice(0, 10);
}

function pickDailyPrompts(dateKey) {
    const random = mulberry32(hashString(String(dateKey)));
    const shuffled = PROMPT_POOL.slice();

    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(random() * (index + 1));
        [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
    }

    return shuffled.slice(0, PROMPTS_PER_DAY);
}

function findPrompt(dateKey, promptId) {
    return pickDailyPrompts(dateKey).find((prompt) => prompt.id === promptId) || null;
}

function getPromptById(promptId) {
    return PROMPT_POOL.find((prompt) => prompt.id === promptId) || null;
}

function getAllPrompts() {
    return PROMPT_POOL.slice();
}

function getRandomPrompt(excludePromptId) {
    const candidates = excludePromptId
        ? PROMPT_POOL.filter((prompt) => prompt.id !== excludePromptId)
        : PROMPT_POOL;
    const pool = candidates.length > 0 ? candidates : PROMPT_POOL;

    return pool[Math.floor(Math.random() * pool.length)];
}

function publicPrompt(prompt, index = null) {
    return {
        id: prompt.id,
        index,
        category: prompt.category,
        text: prompt.text
    };
}

function publicAnswers(prompt) {
    return prompt.answers.map((answer) => ({
        canonical: answer.canonical,
        tier: answer.tier,
        points: TIER_POINTS[answer.tier]
    }));
}

function levenshtein(a, b) {
    if (a === b) {
        return 0;
    }

    if (a.length === 0) {
        return b.length;
    }

    if (b.length === 0) {
        return a.length;
    }

    let previousRow = new Array(b.length + 1);
    let currentRow = new Array(b.length + 1);

    for (let j = 0; j <= b.length; j += 1) {
        previousRow[j] = j;
    }

    for (let i = 1; i <= a.length; i += 1) {
        currentRow[0] = i;

        for (let j = 1; j <= b.length; j += 1) {
            const substitutionCost = a[i - 1] === b[j - 1] ? 0 : 1;
            currentRow[j] = Math.min(
                previousRow[j] + 1,
                currentRow[j - 1] + 1,
                previousRow[j - 1] + substitutionCost
            );
        }

        [previousRow, currentRow] = [currentRow, previousRow];
    }

    return previousRow[b.length];
}

function fuzzyThresholdForLength(length) {
    if (length <= 3) {
        return 0;
    }

    if (length <= 6) {
        return 1;
    }

    return 2;
}

function scoreGuess(prompt, rawGuess) {
    const normalizedGuess = normalize(rawGuess);

    if (!normalizedGuess) {
        return { valid: false };
    }

    for (const answer of prompt.answers) {
        const candidates = [answer.canonical, ...(answer.aliases || [])];

        if (candidates.some((candidate) => normalize(candidate) === normalizedGuess)) {
            return {
                valid: true,
                tier: answer.tier,
                points: TIER_POINTS[answer.tier],
                canonicalAnswer: answer.canonical
            };
        }
    }

    let best = null;

    for (const answer of prompt.answers) {
        const candidates = [answer.canonical, ...(answer.aliases || [])];

        for (const candidate of candidates) {
            const normalizedCandidate = normalize(candidate);
            const threshold = fuzzyThresholdForLength(normalizedCandidate.length);

            if (threshold === 0 || Math.abs(normalizedCandidate.length - normalizedGuess.length) > threshold) {
                continue;
            }

            const distance = levenshtein(normalizedGuess, normalizedCandidate);

            if (distance > threshold) {
                continue;
            }

            if (!best || distance < best.distance) {
                best = { answer, distance };
            } else if (distance === best.distance && best.answer !== answer) {
                best.ambiguous = true;
            }
        }
    }

    if (best && !best.ambiguous) {
        return {
            valid: true,
            tier: best.answer.tier,
            points: TIER_POINTS[best.answer.tier],
            canonicalAnswer: best.answer.canonical
        };
    }

    return { valid: false };
}

function rankForScore(totalScore) {
    let rank = RANKS[0].name;

    for (const tier of RANKS) {
        if (totalScore >= tier.minScore) {
            rank = tier.name;
        }
    }

    return rank;
}

module.exports = {
    TIER_POINTS,
    PROMPTS_PER_DAY,
    RANKS,
    normalize,
    todayKey,
    pickDailyPrompts,
    findPrompt,
    getPromptById,
    getAllPrompts,
    getRandomPrompt,
    publicPrompt,
    publicAnswers,
    scoreGuess,
    rankForScore
};
