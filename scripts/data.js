// RozFit Core Dataset — Family Profiles, ₹ Budget Recipes, Age & Equipment Workouts, and Health Circles

export const STARTER_PROFILES = [
  {
    id: "rohan",
    name: "Rohan",
    avatar: "R",
    age: 22,
    gender: "male",
    weightKg: 71,
    heightCm: 175,
    bodyType: "Athletic Build",
    goal: "Lean Strength & Energy",
    diet: "nonveg",
    equipment: "dumbbells",
    calmMode: false,
    cycleTracking: false,
    menopauseMode: false,
    dailyBudgetKcal: 2150,
    proteinTargetG: 115,
    fiberTargetG: 32,
    stepsTarget: 8500,
    stepsToday: 6240,
    sleepHours: 7.4,
    mood: "Focused",
    stress: "Low",
    waterGlasses: 6,
    hairFocus: true,
    note: "Day-1 progressive gym & dumbbells plan + high-protein hostel/home budget meals.",
    mealsToday: [
      { id: "m1", title: "Poha + 2 Boiled Eggs + Chai", kcal: 460, protein: 22, fiber: 6, time: "8:45 AM", home: true, tag: "Ghar Breakfast" },
      { id: "m2", title: "2 Phulkas + Rajma + Dahi", kcal: 640, protein: 24, fiber: 11, time: "1:20 PM", home: true, tag: "Home Thali" }
    ],
    weeklySteps: [7200, 8600, 5400, 9100, 7800, 6240, 4100],
    weeklySleep: [7.1, 7.6, 6.5, 8.0, 7.3, 7.4, 7.0],
    consistencyDots: [2, 3, 3, 2, 1, 3, 3, 2, 3, 3, 2, 3, 1, 2, 3, 3, 2, 3, 3, 2, 3]
  },
  {
    id: "ananya",
    name: "Ananya",
    avatar: "A",
    age: 24,
    gender: "female",
    weightKg: 58,
    heightCm: 162,
    bodyType: "Balanced / Tone",
    goal: "Tone, Hair Glow & Cycle Balance",
    diet: "veg",
    equipment: "mat",
    calmMode: false,
    cycleTracking: true,
    cycleDay: 21,
    cycleLength: 28,
    menopauseMode: false,
    dailyBudgetKcal: 1850,
    proteinTargetG: 85,
    fiberTargetG: 28,
    stepsTarget: 8000,
    stepsToday: 5890,
    sleepHours: 7.0,
    mood: "Craving Sweet",
    stress: "Medium",
    waterGlasses: 5,
    hairFocus: true,
    note: "Pre-period sweet craving window active — extra gentle mood care + healthy dessert swaps.",
    mealsToday: [
      { id: "a1", title: "Stuffed Paneer Besan Chilla", kcal: 340, protein: 19, fiber: 6, time: "9:00 AM", home: true, tag: "Hair Boost" },
      { id: "a2", title: "1 Katori Dal + Bhindi + 2 Rotis", kcal: 540, protein: 18, fiber: 10, time: "1:45 PM", home: true, tag: "Ghar Thali" }
    ],
    weeklySteps: [6900, 8100, 8400, 6100, 7300, 5890, 6200],
    weeklySleep: [7.5, 7.2, 6.8, 7.8, 7.0, 7.0, 7.4],
    consistencyDots: [3, 2, 3, 3, 2, 2, 3, 3, 2, 1, 3, 3, 3, 2, 3, 2, 3, 3, 2, 3, 2]
  },
  {
    id: "amma",
    name: "Amma (Lakshmi)",
    avatar: "L",
    age: 54,
    gender: "female",
    weightKg: 64,
    heightCm: 156,
    bodyType: "50+ Bone & Muscle Care",
    goal: "Keep Strength, Bones & Hair Strong",
    diet: "veg",
    equipment: "mat",
    calmMode: true,
    cycleTracking: false,
    menopauseMode: true,
    dailyBudgetKcal: 1700,
    proteinTargetG: 78,
    fiberTargetG: 28,
    stepsTarget: 5500,
    stepsToday: 4450,
    sleepHours: 6.8,
    mood: "Calm",
    stress: "Low",
    waterGlasses: 7,
    hairFocus: true,
    note: "Post-menopause gentle strength & calcium/protein protection — zero knee jumping.",
    mealsToday: [
      { id: "l1", title: "Ragi Dosa + Sambhar + Curd", kcal: 390, protein: 14, fiber: 7, time: "8:15 AM", home: true, tag: "Calcium Rich" },
      { id: "l2", title: "Palak Dal + 2 Phulkas + Kachumber", kcal: 480, protein: 19, fiber: 11, time: "1:00 PM", home: true, tag: "Iron + Vitamin C" }
    ],
    weeklySteps: [5100, 5600, 4900, 6100, 5400, 4450, 5200],
    weeklySleep: [6.9, 7.1, 6.4, 7.2, 6.8, 6.8, 7.0],
    consistencyDots: [3, 3, 2, 3, 3, 3, 2, 3, 3, 3, 2, 3, 3, 2, 3, 3, 3, 2, 3, 3, 3]
  },
  {
    id: "nanna",
    name: "Nanna (Ramesh)",
    avatar: "N",
    age: 58,
    gender: "male",
    weightKg: 76,
    heightCm: 170,
    bodyType: "50+ Joint & Core Strength",
    goal: "Protect Muscle & Walk Effortlessly",
    diet: "egg",
    equipment: "mat",
    calmMode: true,
    cycleTracking: false,
    menopauseMode: false,
    dailyBudgetKcal: 1950,
    proteinTargetG: 90,
    fiberTargetG: 30,
    stepsTarget: 6500,
    stepsToday: 5720,
    sleepHours: 7.2,
    mood: "Energized",
    stress: "Low",
    waterGlasses: 6,
    hairFocus: false,
    note: "50+ knee-safe leg & back strength + post-meal walks to stay agile and independent.",
    mealsToday: [
      { id: "n1", title: "Oats Upma + 2 Egg Whites + Chai", kcal: 370, protein: 18, fiber: 6, time: "7:45 AM", home: true, tag: "Morning Walk Fuel" },
      { id: "n2", title: "Brown Rice + Sambar + Curd + Beans", kcal: 560, protein: 17, fiber: 10, time: "1:15 PM", home: true, tag: "Light & Filling" }
    ],
    weeklySteps: [6400, 6800, 6100, 7200, 6600, 5720, 6000],
    weeklySleep: [7.0, 7.4, 7.1, 7.3, 6.9, 7.2, 7.1],
    consistencyDots: [3, 2, 3, 3, 3, 2, 3, 3, 3, 2, 3, 3, 2, 3, 3, 3, 3, 2, 3, 3, 2]
  }
];

export const RECIPES = [
  {
    id: "ragi-mug-cake",
    title: "Ragi Cocoa Mug Cake",
    category: "dessert",
    diet: "veg",
    costPerServing: 24,
    prepMins: 5,
    kcal: 215,
    protein: 8,
    fiber: 5,
    emoji: "🍫",
    gradient: "linear-gradient(135deg, #f3e4d7 0%, #e7ccb5 100%)",
    tags: ["under30", "pantry", "dessert"],
    replaces: "Bakery Chocolate Slice (~₹140, heavy butter & sugar)",
    plainTag: "Sweet Fix · High Calcium",
    hairNote: "Ragi adds plant calcium & iron — great for bone and hair strength without refined maida.",
    layers: [
      { emoji: "🌾", name: "Base Flour", detail: "2 tbsp Ragi flour + 1 tbsp oats" },
      { emoji: "🥛", name: "Moisture & Fuel", detail: "3 tbsp warm milk + 1 tbsp curd + pinch baking powder" },
      { emoji: "🍯", name: "Choco Glow Topper", detail: "1 tsp pure cocoa + 1 chopped date + crushed almond" }
    ],
    steps: [
      { icon: "🥣", flame: "No Heat · Prep", timerSec: 45, qty: "2 tbsp ragi, 1 tbsp oats, 1 tsp cocoa, pinch baking powder", line: "Mix dry items right inside a coffee mug.", tip: "Sift cocoa briefly if lumpy so every bite stays fluffy." },
      { icon: "🥛", flame: "Whisk Smooth", timerSec: 30, qty: "3 tbsp milk, 1 tbsp curd, 1 mashed date or jaggery", line: "Stir in milk, curd & mashed date into a smooth batter.", tip: "Use warm milk so date sweetness melts evenly." },
      { icon: "⚡", flame: "Microwave 90s", timerSec: 90, qty: "3 crushed almonds on top", line: "Microwave 75–90 seconds till soft and spongy!", tip: "Stop at 75s for a fudgy molten center." }
    ]
  },
  {
    id: "besan-date-ladoo",
    title: "Besan Oats Date Ladoo",
    category: "dessert",
    diet: "veg",
    costPerServing: 22,
    prepMins: 10,
    kcal: 195,
    protein: 7,
    fiber: 4,
    emoji: "🟠",
    gradient: "linear-gradient(135deg, #fae7cf 0%, #f1cc9e 100%)",
    tags: ["under30", "pantry", "dessert"],
    replaces: "2 Store Gulab Jamuns (~₹70, deep-fried sugar syrup)",
    plainTag: "Pre-Period & Chai Sweet",
    hairNote: "Sesame seeds + dates bring natural iron & zinc — ideal during period craving days.",
    layers: [
      { emoji: "🟡", name: "Roasted Base", detail: "3 tbsp besan + 2 tbsp quick oats" },
      { emoji: "🌴", name: "Natural Sweetness", detail: "2 soft pitted dates + 1 tsp desi ghee" },
      { emoji: "✨", name: "Hair Crunch", detail: "1 tsp roasted sesame (til) + pinch elaichi" }
    ],
    steps: [
      { icon: "🍳", flame: "Low Flame · 4 min", timerSec: 240, qty: "3 tbsp besan + 2 tbsp oats + 1 tsp ghee", line: "Dry-roast besan & oats on low heat until nutty.", tip: "Low flame keeps besan sweet and never bitter." },
      { icon: "🌴", flame: "Warm Mash", timerSec: 60, qty: "2 chopped soft dates + pinch elaichi", line: "Turn off flame and fold in chopped soft dates.", tip: "Residual pan warmth softens dates cleanly." },
      { icon: "🤲", flame: "Roll 2 Ladoos", timerSec: 60, qty: "1 tsp toasted sesame seeds", line: "Roll into 2 bite-sized ladoos and coat with til!", tip: "Make 6 at once — stays fresh all week in a dabba." }
    ]
  },
  {
    id: "mango-curd-kulfi",
    title: "Mango Hung-Curd Kulfi Bowl",
    category: "dessert",
    diet: "veg",
    costPerServing: 26,
    prepMins: 5,
    kcal: 185,
    protein: 11,
    fiber: 2,
    emoji: "🥭",
    gradient: "linear-gradient(135deg, #fcecc8 0%, #f9d48d 100%)",
    tags: ["under30", "pantry", "dessert", "nocook"],
    replaces: "Ice Cream Tub (~₹120, heavy cream & sugar)",
    plainTag: "No-Cook · Creamy Cool",
    hairNote: "Strained dahi packs double the protein of ice cream and cools gut heat naturally.",
    layers: [
      { emoji: "🥣", name: "Creamy Protein Base", detail: "1 katori thick hung curd (strained dahi)" },
      { emoji: "🥭", name: "Fruit Sweetness", detail: "3 tbsp ripe mango puree or mashed banana" },
      { emoji: "🌿", name: "Kulfi Aroma", detail: "Pinch cardamom (elaichi) + 4 crushed pistachios" }
    ],
    steps: [
      { icon: "🥣", flame: "No Heat · Whip", timerSec: 45, qty: "1 katori thick hung curd + pinch elaichi", line: "Whisk thick curd until silky like gelato.", tip: "Hang normal dahi in a strainer for 20 mins for thick creaminess." },
      { icon: "🥭", flame: "Swirl & Chill", timerSec: 60, qty: "3 tbsp mango pulp + 4 chopped pistachios", line: "Swirl in mango pulp and top with pista crunch!", tip: "Pop in the freezer for 25 mins for true kulfi texture." }
    ]
  },
  {
    id: "paneer-besan-chilla",
    title: "Stuffed Paneer Besan Chilla",
    category: "snack",
    diet: "veg",
    costPerServing: 25,
    prepMins: 10,
    kcal: 290,
    protein: 19,
    fiber: 5,
    emoji: "🥞",
    gradient: "linear-gradient(135deg, #e5f1e2 0%, #cae2c4 100%)",
    tags: ["under30", "pantry", "snack"],
    replaces: "Deep-Fried Pakoras or Cheese Sandwich (~₹75)",
    plainTag: "High Protein · Filling",
    hairNote: "19g complete vegetarian protein keeps hair roots strong and stops 5 PM hunger crashes.",
    layers: [
      { emoji: "🌾", name: "Golden Crepe Base", detail: "3 tbsp besan + grated carrot + ajwain" },
      { emoji: "🧀", name: "Strength Stuffing", detail: "60g grated paneer + chopped coriander" },
      { emoji: "🌶️", name: "Tadka Zest", detail: "Green chilli + chaat masala + ½ tsp oil" }
    ],
    steps: [
      { icon: "🥣", flame: "Batter Prep", timerSec: 60, qty: "3 tbsp besan + ½ cup water + pinch haldi & ajwain", line: "Whisk besan & water into a smooth pouring batter.", tip: "Adding ajwain prevents bloating and boosts digestion." },
      { icon: "🍳", flame: "Medium Tawa · 2 min", timerSec: 120, qty: "½ tsp oil on non-stick tawa", line: "Spread thin like dosa; cook 90s until edges lift.", tip: "Keep flame medium so the outside crisps gently." },
      { icon: "🧀", flame: "Stuff & Fold", timerSec: 60, qty: "60g crumbled paneer + onion + dhaniya", line: "Pile spiced paneer inside, fold in half & serve hot!", tip: "Pair with mint chutney instead of ketchup." }
    ]
  },
  {
    id: "soya-keema-bowl",
    title: "Soya Keema Matar Bowl",
    category: "main",
    diet: "veg",
    costPerServing: 28,
    prepMins: 15,
    kcal: 360,
    protein: 28,
    fiber: 9,
    emoji: "🍲",
    gradient: "linear-gradient(135deg, #e4efe8 0%, #bfd8c8 100%)",
    tags: ["under30", "pantry", "main"],
    replaces: "Takeout Veg Biryani (~₹180, mostly oily rice)",
    plainTag: "28g Protein · Lean Bowl",
    hairNote: "Soya granules + peas deliver massive budget protein for muscle & hair recovery.",
    layers: [
      { emoji: "🫘", name: "Power Protein", detail: "45g boiled & squeezed soya granules" },
      { emoji: "🍅", name: "Ghar Masala Base", detail: "1 onion + 1 tomato + ginger-garlic + green peas" },
      { emoji: "🍋", name: "Absorption Boost", detail: "Fresh dhaniya + ½ lemon squeeze before eating" }
    ],
    steps: [
      { icon: "💧", flame: "Soak 5 min", timerSec: 180, qty: "45g soya chunks/granules in hot salted water", line: "Soak soya in hot water, rinse, and squeeze dry.", tip: "Squeezing twice removes any bean smell completely." },
      { icon: "🧅", flame: "Medium Flame · 4 min", timerSec: 240, qty: "1 tsp oil + jeera + chopped onion & tomato", line: "Sauté onion-tomato with haldi, mirch & garam masala.", tip: "Add 2 tbsp water instead of extra oil to soften masala." },
      { icon: "🍲", flame: "Simmer 3 min", timerSec: 180, qty: "Soya + ¼ cup peas + lemon juice", line: "Toss in soya & peas, cover 3 mins, squeeze lemon!", tip: "Eat with 1 phulka or ½ cup steamed rice." }
    ]
  },
  {
    id: "ghar-paneer-bhurji",
    title: "Ghar Paneer Bhurji & 2 Phulkas",
    category: "main",
    diet: "veg",
    costPerServing: 38,
    prepMins: 12,
    kcal: 470,
    protein: 24,
    fiber: 7,
    emoji: "🍛",
    gradient: "linear-gradient(135deg, #f3ebdb 0%, #e4d4b4 100%)",
    tags: ["pantry", "main"],
    replaces: "Restaurant Paneer Butter Masala + Naan (~₹260, 950+ kcal)",
    plainTag: "Home Dinner Classic",
    hairNote: "Balanced protein + whole wheat phulkas keeps energy steady without post-dinner sleepiness.",
    layers: [
      { emoji: "🧀", name: "Soft Paneer", detail: "100g crumbled homemade or fresh paneer" },
      { emoji: "🫑", name: "Veggie Crunch", detail: "Finely chopped onion, tomato, capsicum" },
      { emoji: "🫓", name: "Wholesome Base", detail: "2 soft whole-wheat phulkas (light ghee brush)" }
    ],
    steps: [
      { icon: "🧅", flame: "Medium · 3 min", timerSec: 180, qty: "1 tsp oil + jeera + onion + capsicum + tomato", line: "Sauté veggies with haldi and jeera until bright.", tip: "Keep capsicum slightly crunchy for more texture." },
      { icon: "🧀", flame: "Low · 2 min", timerSec: 120, qty: "100g crumbled paneer + kasuri methi", line: "Fold in paneer & crushed kasuri methi — don't overcook!", tip: "2 mins keeps paneer juicy instead of rubbery." }
    ]
  },
  {
    id: "egg-bhurji-wrap",
    title: "Masala Egg Bhurji Jowar Wrap",
    category: "main",
    diet: "egg",
    costPerServing: 29,
    prepMins: 10,
    kcal: 380,
    protein: 22,
    fiber: 6,
    emoji: "🌯",
    gradient: "linear-gradient(135deg, #efe8d8 0%, #dcd0b4 100%)",
    tags: ["under30", "pantry", "main"],
    replaces: "Street Egg Roll in Maida Paratha (~₹90)",
    plainTag: "22g Protein · Fast",
    hairNote: "Eggs provide biotin, B12, and complete protein — one of the best hair foods.",
    layers: [
      { emoji: "🫓", name: "Millet Wrap", detail: "1 jowar or whole-wheat roti" },
      { emoji: "🥚", name: "Protein Core", detail: "2 whole eggs + 1 egg white scrambled with tomato" },
      { emoji: "🥬", name: "Fresh Crunch", detail: "Mint dahi chutney + sliced onions & cucumber" }
    ],
    steps: [
      { icon: "🍳", flame: "Low-Med · 3 min", timerSec: 180, qty: "½ tsp oil + onion + tomato + 2 eggs + 1 white", line: "Scramble spiced eggs gently till soft & fluffy.", tip: "Turn flame low right before eggs finish setting." },
      { icon: "🌯", flame: "Roll & Toast 30s", timerSec: 30, qty: "1 warm roti + 1 tbsp green chutney", line: "Spread chutney on roti, add bhurji, roll tight & toast!", tip: "Wrap foil around the bottom for easy hostel/office eating." }
    ]
  },
  {
    id: "makhana-chana-crunch",
    title: "Masala Makhana & Chana Crunch",
    category: "snack",
    diet: "veg",
    costPerServing: 18,
    prepMins: 5,
    kcal: 175,
    protein: 8,
    fiber: 5,
    emoji: "🍿",
    gradient: "linear-gradient(135deg, #f3e9df 0%, #e7d1bc 100%)",
    tags: ["under30", "pantry", "snack"],
    replaces: "Packaged Chips or 5 Chai Biscuits (~₹40)",
    plainTag: "Crisp Chai Partner",
    hairNote: "Crunchy, mineral-rich snack that satisfies evening chai cravings without fried oil.",
    layers: [
      { emoji: "⚪", name: "Light Volume", detail: "1.5 cups crisp lotus seeds (makhana)" },
      { emoji: "🫘", name: "Protein & Crunch", detail: "2 tbsp roasted black chana" },
      { emoji: "🌿", name: "Chaat Spice", detail: "½ tsp ghee + turmeric + black pepper + chaat masala" }
    ],
    steps: [
      { icon: "🔥", flame: "Low · 4 min", timerSec: 240, qty: "1.5 cups makhana + ½ tsp ghee + haldi & salt", line: "Dry-roast makhana on low heat until they snap crisply.", tip: "Crush one piece with fingers — if it powders cleanly, it's ready!" },
      { icon: "🥣", flame: "Toss & Enjoy", timerSec: 20, qty: "2 tbsp roasted chana + chaat masala", line: "Toss in roasted chana & masala; enjoy hot with chai.", tip: "Zero maida, zero palm oil, half the calories of biscuits." }
    ]
  },
  {
    id: "sprouts-kachumber",
    title: "Lemon Sprouts Kachumber Bowl",
    category: "snack",
    diet: "veg",
    costPerServing: 16,
    prepMins: 5,
    kcal: 190,
    protein: 11,
    fiber: 7,
    emoji: "🥗",
    gradient: "linear-gradient(135deg, #dff0e3 0%, #b7dec2 100%)",
    tags: ["under30", "pantry", "snack", "nocook"],
    replaces: "Samosa / Kachori (~₹35, deep-fried afternoon crash)",
    plainTag: "No-Cook Glow Bowl",
    hairNote: "Sprouted moong + fresh lemon dramatically boosts iron & vitamin absorption.",
    layers: [
      { emoji: "🌱", name: "Living Protein", detail: "1 bowl lightly steamed or raw moong sprouts" },
      { emoji: "🥒", name: "Cooling Crunch", detail: "Diced cucumber, tomato, onion & pomegranate" },
      { emoji: "🍋", name: "Iron Helper", detail: "½ fresh lemon + roasted jeera powder" }
    ],
    steps: [
      { icon: "🥗", flame: "No Cook · Toss", timerSec: 60, qty: "1 bowl sprouts + cucumber + tomato + roasted peanuts", line: "Combine crisp sprouts and chopped kachumber in a bowl.", tip: "Steam sprouts 2 mins if you have a sensitive stomach." },
      { icon: "🍋", flame: "Season & Crunch", timerSec: 20, qty: "½ lemon + black salt + jeera powder", line: "Squeeze fresh lemon & jeera powder — dig in!", tip: "Light, hydrating, and keeps you satisfied for 3 full hours." }
    ]
  },
  {
    id: "dryfruit-hair-ladoo",
    title: "Dryfruit & Seed Hair Ladoo",
    category: "dessert",
    diet: "veg",
    costPerServing: 32,
    prepMins: 10,
    kcal: 210,
    protein: 7,
    fiber: 4,
    emoji: "🌰",
    gradient: "linear-gradient(135deg, #f3e6d6 0%, #dfc09d 100%)",
    tags: ["pantry", "dessert", "hair"],
    replaces: "Expensive Hair Gummies & Sugar Mithai (~₹90)",
    plainTag: "🌿 Hair Growth · Biotin & Omega-3",
    hairNote: "Walnuts, almonds, flax & pumpkin seeds deliver natural biotin, zinc, iron & omega-3 for thicker roots.",
    layers: [
      { emoji: "🥜", name: "Nut Power", detail: "4 almonds + 2 walnuts + 1 tbsp cashews/peanuts" },
      { emoji: "🌻", name: "Hair Seeds", detail: "1 tbsp pumpkin seeds + 1 tsp flax + 1 tsp til" },
      { emoji: "🌴", name: "Natural Binder", detail: "2 soft dates + ½ tsp desi ghee + pinch elaichi" }
    ],
    steps: [
      { icon: "🔥", flame: "Low Flame · 3 min", timerSec: 180, qty: "Chopped nuts + pumpkin, flax & sesame seeds", line: "Dry-roast nuts & seeds on low heat until aromatic.", tip: "Roasting unlocks crunchy oils and improves digestion." },
      { icon: "🌴", flame: "Pulse & Bind", timerSec: 60, qty: "2 pitted soft dates + ½ tsp warm ghee", line: "Coarsely grind nuts with soft dates and warm ghee.", tip: "Keep it slightly chunky for the best bite!" },
      { icon: "🤲", flame: "Roll 2 Ladoos", timerSec: 45, qty: "Pinch cardamom (elaichi)", line: "Roll into 2 shiny ladoos — enjoy 1 daily with morning milk/chai!", tip: "Store 10 days in an airtight steel dabba." }
    ]
  },
  {
    id: "amla-curry-tonic",
    title: "Amla Curry-Leaf Root Shot",
    category: "snack",
    diet: "veg",
    costPerServing: 14,
    prepMins: 3,
    kcal: 45,
    protein: 2,
    fiber: 2,
    emoji: "🟢",
    gradient: "linear-gradient(135deg, #dff1e3 0%, #b4dfc0 100%)",
    tags: ["under30", "pantry", "snack", "nocook", "hair"],
    replaces: "Packaged Sugary Juice (~₹50)",
    plainTag: "Vitamin C + Hair Roots",
    hairNote: "Fresh amla Vitamin C + curry leaves nourish scalp follicles and boost iron absorption.",
    layers: [
      { emoji: "🟢", name: "Vitamin C Core", detail: "1 fresh deseeded amla (chopped)" },
      { emoji: "🌿", name: "Scalp Herbs", detail: "8–10 washed fresh curry leaves + tiny ginger piece" },
      { emoji: "💧", name: "Cooling Base", detail: "½ glass water + pinch black salt & jeera" }
    ],
    steps: [
      { icon: "🌀", flame: "No Heat · Blend", timerSec: 30, qty: "1 chopped amla + 8 curry leaves + ginger + ½ glass water", line: "Blend everything smoothly for 20 seconds.", tip: "Strain if you prefer a clear shot, or sip unfiltered for fiber." },
      { icon: "🥛", flame: "Sip Fresh", timerSec: 15, qty: "Pinch black salt + roasted jeera", line: "Stir in black salt and sip mid-morning!", tip: "Avoid on an empty stomach if you get acidity — take after breakfast." }
    ]
  },
  {
    id: "palak-sesame-paneer",
    title: "Palak Sesame Paneer Bhurji",
    category: "main",
    diet: "veg",
    costPerServing: 36,
    prepMins: 12,
    kcal: 355,
    protein: 22,
    fiber: 6,
    emoji: "🥬",
    gradient: "linear-gradient(135deg, #dcefe2 0%, #afd6bc 100%)",
    tags: ["pantry", "main", "hair"],
    replaces: "Heavy Creamy Palak Paneer (~₹240)",
    plainTag: "🌿 Iron + Calcium + 22g Protein",
    hairNote: "Spinach iron + paneer protein + sesame calcium + lemon Vitamin C is a complete hair-fall fighter.",
    layers: [
      { emoji: "🥬", name: "Iron Greens", detail: "2 cups finely chopped palak (spinach)" },
      { emoji: "🧀", name: "Strength Core", detail: "90g crumbled paneer + 1 tsp roasted sesame" },
      { emoji: "🍋", name: "Absorption Spark", detail: "Garlic-jeera tadka + ½ fresh lemon" }
    ],
    steps: [
      { icon: "🧄", flame: "Medium · 3 min", timerSec: 180, qty: "1 tsp ghee/oil + jeera + chopped garlic + palak", line: "Sauté garlic & palak until greens wilt bright green.", tip: "Don't overcook spinach — bright green keeps nutrients intact." },
      { icon: "🧀", flame: "Low · 2 min", timerSec: 120, qty: "90g crumbled paneer + roasted sesame + ½ lemon", line: "Toss in paneer & sesame, turn off heat & squeeze lemon!", tip: "Lemon right at the end unlocks palak's iron." }
    ]
  },
  {
    id: "moong-paneer-chilla",
    title: "Moong Dal Paneer Chilla",
    category: "snack",
    diet: "veg",
    costPerServing: 26,
    prepMins: 12,
    kcal: 280,
    protein: 20,
    fiber: 6,
    emoji: "🫓",
    gradient: "linear-gradient(135deg, #e5f1e2 0%, #c5dfbf 100%)",
    tags: ["under30", "pantry", "snack", "hair"],
    replaces: "Oily Paratha (~₹60)",
    plainTag: "Breakfast · 20g Protein",
    hairNote: "Yellow moong dal + paneer gives easy-to-digest vegetarian protein for hair & energy.",
    layers: [
      { emoji: "🟡", name: "Moong Batter", detail: "½ cup soaked yellow moong dal blended with ginger" },
      { emoji: "🧀", name: "Protein Filling", detail: "60g grated paneer + chopped coriander" },
      { emoji: "🌿", name: "Digestive Spice", detail: "Pinch jeera + green chilli + ½ tsp ghee" }
    ],
    steps: [
      { icon: "🌀", flame: "Blend 1 min", timerSec: 60, qty: "½ cup soaked moong dal + ginger + water", line: "Blend soaked moong into a smooth dosa-like batter.", tip: "2-hour soak makes the batter silky and light." },
      { icon: "🍳", flame: "Medium Tawa · 2 min", timerSec: 120, qty: "60g paneer + dhaniya + ½ tsp ghee", line: "Spread thin, crisp both sides & fold with paneer!", tip: "Serve with mint-curd chutney." }
    ]
  },
  {
    id: "peanut-veg-poha",
    title: "Peanut Veggie Poha & Curd",
    category: "main",
    diet: "veg",
    costPerServing: 20,
    prepMins: 10,
    kcal: 330,
    protein: 11,
    fiber: 5,
    emoji: "🍋",
    gradient: "linear-gradient(135deg, #f9f0d8 0%, #ebd7a5 100%)",
    tags: ["under30", "pantry", "main"],
    replaces: "Deep-Fried Vada / Bread Pakora (~₹45)",
    plainTag: "Light Morning Classic",
    hairNote: "Curry leaves + lemon + peanuts add Vitamin C and healthy fats.",
    layers: [
      { emoji: "🍚", name: "Flattened Rice", detail: "1 cup rinsed thick poha + haldi" },
      { emoji: "🥜", name: "Crunch & Iron", detail: "2 tbsp roasted peanuts + green peas + carrot" },
      { emoji: "🥣", name: "Protein Side", detail: "½ katori fresh curd (dahi) + lemon" }
    ],
    steps: [
      { icon: "💧", flame: "Rinse 30s", timerSec: 30, qty: "1 cup thick poha", line: "Rinse poha in a strainer and drain well so it stays fluffy.", tip: "Never soak poha in water or it turns mushy." },
      { icon: "🍳", flame: "Medium · 4 min", timerSec: 240, qty: "1 tsp oil + rai + curry leaves + peanuts + veggies", line: "Toss peanuts, veggies & poha with lemon; pair with curd!", tip: "Curd alongside balances carbs cleanly." }
    ]
  },
  {
    id: "overnight-chia-oats",
    title: "Overnight Chia Almond Oats",
    category: "dessert",
    diet: "veg",
    costPerServing: 28,
    prepMins: 5,
    kcal: 270,
    protein: 12,
    fiber: 8,
    emoji: "🥣",
    gradient: "linear-gradient(135deg, #eeeaff 0%, #d8d0fb 100%)",
    tags: ["under30", "pantry", "dessert", "nocook", "hair"],
    replaces: "Sugary Cereal / Bakery Muffin (~₹110)",
    plainTag: "No-Cook · 8g Fiber + Hair",
    hairNote: "Chia seeds + soaked almonds + curd deliver omega-3 and cooling gut fiber.",
    layers: [
      { emoji: "🌾", name: "Slow Oats", detail: "4 tbsp rolled oats + 1 tbsp chia seeds" },
      { emoji: "🥛", name: "Creamy Base", detail: "½ cup milk + 2 tbsp curd" },
      { emoji: "🍎", name: "Sweet Topper", detail: "½ chopped apple/banana + 4 soaked almonds" }
    ],
    steps: [
      { icon: "🫙", flame: "No Heat · Mix", timerSec: 60, qty: "4 tbsp oats + 1 tbsp chia + milk + curd", line: "Mix everything in a jar or bowl and chill overnight (or 2h).", tip: "Add pinch cinnamon for natural sweetness." },
      { icon: "🍎", flame: "Top & Eat", timerSec: 20, qty: "Chopped fruit + 4 almonds", line: "Top with fruit and almonds in the morning!", tip: "Zero morning cooking required." }
    ]
  },
  {
    id: "masala-oats-khichdi",
    title: "Masala Oats & Moong Khichdi",
    category: "main",
    diet: "veg",
    costPerServing: 24,
    prepMins: 12,
    kcal: 310,
    protein: 13,
    fiber: 7,
    emoji: "🍲",
    gradient: "linear-gradient(135deg, #f3e8d2 0%, #e0cca7 100%)",
    tags: ["under30", "pantry", "main"],
    replaces: "Instant Noodles (~₹40, zero protein)",
    plainTag: "₹24 Comfort Dinner",
    hairNote: "Warm, light on digestion, and keeps evening cravings calm.",
    layers: [
      { emoji: "🌾", name: "Fiber Grain", detail: "½ cup rolled oats + 2 tbsp yellow moong dal" },
      { emoji: "🥕", name: "Veggie Volume", detail: "Chopped carrot, beans, peas + tomato" },
      { emoji: "🧈", name: "Ghar Tadka", detail: "½ tsp desi ghee + jeera + haldi" }
    ],
    steps: [
      { icon: "🍲", flame: "Medium · 6 min", timerSec: 360, qty: "½ tsp ghee + jeera + veggies + 2 tbsp moong dal + 2 cups water", line: "Simmer veggies & moong dal till soft, then stir in oats.", tip: "Cook 3 more minutes until creamy khichdi texture." }
    ]
  },
  {
    id: "rajma-chawal-bowl",
    title: "Rajma Chawal + Kachumber Bowl",
    category: "main",
    diet: "veg",
    costPerServing: 32,
    prepMins: 15,
    kcal: 440,
    protein: 17,
    fiber: 11,
    emoji: "🍛",
    gradient: "linear-gradient(135deg, #f5e2da 0%, #e6bfb0 100%)",
    tags: ["pantry", "main"],
    replaces: "Heavy Restaurant Thali (~₹220)",
    plainTag: "11g Fiber · Smart Portion",
    hairNote: "Rajma + rice forms a complete plant amino profile when paired with salad.",
    layers: [
      { emoji: "🫘", name: "Protein Gravy", detail: "1.5 katori home-cooked rajma (light oil)" },
      { emoji: "🍚", name: "Measured Rice", detail: "1 katori steamed rice" },
      { emoji: "🥒", name: "Satiety Side", detail: "1 full bowl cucumber-onion-lemon kachumber" }
    ],
    steps: [
      { icon: "🥗", flame: "Eat Salad First", timerSec: 30, qty: "1 bowl kachumber + ½ lemon", line: "Eat half your cucumber salad first, then enjoy rajma chawal!", tip: "Eating fiber first prevents afternoon sleepiness." }
    ]
  },
  {
    id: "tandoori-chicken-plate",
    title: "Tawa Tandoori Chicken Plate",
    category: "main",
    diet: "nonveg",
    costPerServing: 48,
    prepMins: 18,
    kcal: 365,
    protein: 36,
    fiber: 4,
    emoji: "🍗",
    gradient: "linear-gradient(135deg, #fae0d4 0%, #eeb59d 100%)",
    tags: ["pantry", "main", "hair"],
    replaces: "Butter Chicken + Garlic Naan (~₹320)",
    plainTag: "36g Protein · Lean Muscle",
    hairNote: "High bioavailable protein supports hair roots and fat-loss muscle retention.",
    layers: [
      { emoji: "🍗", name: "Lean Chicken", detail: "160g chicken breast/thigh strips" },
      { emoji: "🥣", name: "Dahi Marinade", detail: "2 tbsp hung curd + ginger-garlic + tandoori masala" },
      { emoji: "🧅", name: "Fresh Side", detail: "Mint chutney + sliced onion rings + lemon" }
    ],
    steps: [
      { icon: "🥣", flame: "Marinate 10m", timerSec: 120, qty: "Chicken + curd + lemon + spices", line: "Coat chicken in spiced curd & sear on hot non-stick tawa.", tip: "Cook 4 mins per side on medium flame so it stays juicy." }
    ]
  },
  {
    id: "ghar-egg-roast",
    title: "Ghar Pepper Egg Roast & 2 Rotis",
    category: "main",
    diet: "egg",
    costPerServing: 34,
    prepMins: 15,
    kcal: 410,
    protein: 21,
    fiber: 5,
    emoji: "🥚",
    gradient: "linear-gradient(135deg, #f6e7d4 0%, #e5c69f 100%)",
    tags: ["pantry", "main", "hair"],
    replaces: "Restaurant Egg Curry (~₹160)",
    plainTag: "21g Protein · Biotin Rich",
    hairNote: "Whole eggs + curry leaves deliver natural biotin and B12.",
    layers: [
      { emoji: "🥚", name: "Boiled Eggs", detail: "2 whole boiled eggs + 1 egg white (halved)" },
      { emoji: "🧅", name: "Pepper Masala", detail: "1 sliced onion + tomato + curry leaves + black pepper" },
      { emoji: "🫓", name: "Whole Wheat", detail: "2 soft phulkas" }
    ],
    steps: [
      { icon: "🍳", flame: "Medium · 5 min", timerSec: 300, qty: "1 tsp oil + curry leaves + onion + tomato + pepper", line: "Roast onion-tomato masala, toss halved boiled eggs & serve!", tip: "Pair with 1 glass chaas for easy digestion." }
    ]
  },
  {
    id: "tadka-curd-rice",
    title: "Probiotic Tadka Curd Rice",
    category: "main",
    diet: "veg",
    costPerServing: 22,
    prepMins: 8,
    kcal: 295,
    protein: 10,
    fiber: 4,
    emoji: "🥣",
    gradient: "linear-gradient(135deg, #f0f3ed 0%, #d4dfd0 100%)",
    tags: ["under30", "pantry", "main"],
    replaces: "Heavy Fried Rice (~₹150)",
    plainTag: "₹22 · Gut & Cooling",
    hairNote: "Probiotic curd + pomegranate + curry leaves calm gut inflammation.",
    layers: [
      { emoji: "🥣", name: "Cool Curd", detail: "1 katori fresh curd + ¾ katori soft rice" },
      { emoji: "🍎", name: "Antioxidants", detail: "2 tbsp pomegranate + grated carrot & cucumber" },
      { emoji: "🌿", name: "South Tadka", detail: "½ tsp oil + mustard seeds + urad dal + curry leaves" }
    ],
    steps: [
      { icon: "🥣", flame: "Mix & Temper", timerSec: 90, qty: "Curd + rice + grated carrot + tadka", line: "Mash rice with curd & grated veggies; pour crisp curry-leaf tadka!", tip: "Grated cucumber adds volume without extra calories." }
    ]
  },
  {
    id: "ragi-almond-shake",
    title: "Chilled Ragi Almond Choco Shake",
    category: "dessert",
    diet: "veg",
    costPerServing: 26,
    prepMins: 5,
    kcal: 225,
    protein: 10,
    fiber: 4,
    emoji: "🥤",
    gradient: "linear-gradient(135deg, #efe2d5 0%, #d9bfa7 100%)",
    tags: ["under30", "pantry", "dessert", "hair"],
    replaces: "Cafe Cold Coffee / Milkshake (~₹190)",
    plainTag: "₹26 · Calcium + Hair",
    hairNote: "Ragi + soaked almonds + cocoa makes a mineral-dense sweet drink.",
    layers: [
      { emoji: "🌾", name: "Cooked Ragi", detail: "2 tbsp ragi malt (boiled 2m in water & cooled)" },
      { emoji: "🥛", name: "Milk & Nuts", detail: "1 glass chilled milk + 5 soaked peeled almonds" },
      { emoji: "🍫", name: "Sweet Cocoa", detail: "1 tsp cocoa + 1 soft date" }
    ],
    steps: [
      { icon: "🌀", flame: "Blend 30s", timerSec: 30, qty: "Cooled ragi malt + milk + almonds + cocoa + date", line: "Blend everything with 3 ice cubes until frothy!", tip: "Great post-workout or 50+ evening calcium boost." }
    ]
  },
  {
    id: "peanut-chana-chaat",
    title: "₹15 Roasted Peanut Chana Chaat",
    category: "snack",
    diet: "veg",
    costPerServing: 15,
    prepMins: 4,
    kcal: 195,
    protein: 9,
    fiber: 5,
    emoji: "🥜",
    gradient: "linear-gradient(135deg, #f4ebdc 0%, #e4cfa9 100%)",
    tags: ["under30", "pantry", "snack", "nocook"],
    replaces: "Packaged Namkeen / Bhujia (~₹30)",
    plainTag: "₹15 Hostel Super-Snack",
    hairNote: "Peanuts + roasted chana deliver zinc, niacin & steady satiety.",
    layers: [
      { emoji: "🥜", name: "Crunch Duo", detail: "2 tbsp roasted peanuts + 3 tbsp roasted black chana" },
      { emoji: "🍅", name: "Fresh Salad", detail: "Chopped onion, tomato, green chilli & coriander" },
      { emoji: "🍋", name: "Tangy Finish", detail: "½ lemon + chaat masala" }
    ],
    steps: [
      { icon: "🥣", flame: "No Cook · Toss", timerSec: 45, qty: "Peanuts + chana + onion + tomato + lemon", line: "Toss all items in a bowl with lemon & chaat masala!", tip: "Zero cooking, costs ₹15, super crunchy." }
    ]
  },
  {
    id: "carrot-moong-halwa",
    title: "Light Jaggery Carrot Halwa",
    category: "dessert",
    diet: "veg",
    costPerServing: 30,
    prepMins: 15,
    kcal: 190,
    protein: 6,
    fiber: 4,
    emoji: "🥕",
    gradient: "linear-gradient(135deg, #fae3d2 0%, #f0bd99 100%)",
    tags: ["under30", "pantry", "dessert"],
    replaces: "Rich Ghee-Sugar Halwa (~450 kcal)",
    plainTag: "₹30 · Festive Sweet Swap",
    hairNote: "Carrots bring beta-carotene (Vitamin A) for scalp health.",
    layers: [
      { emoji: "🥕", name: "Sweet Base", detail: "1.5 cups grated red/orange carrots" },
      { emoji: "🥛", name: "Slow Simmer", detail: "½ cup milk + 1 tsp desi ghee" },
      { emoji: "🍯", name: "Natural Finish", detail: "1.5 tsp jaggery powder + 4 crushed almonds + elaichi" }
    ],
    steps: [
      { icon: "🍳", flame: "Low-Med · 10 min", timerSec: 300, qty: "1 tsp ghee + grated carrot + ½ cup milk", line: "Cook grated carrots in milk till dry, then stir in jaggery off flame!", tip: "Adding jaggery off heat prevents milk from curdling." }
    ]
  },
  {
    id: "grilled-paneer-lemon-salad",
    title: "Herb Grilled Fish / Paneer Salad",
    category: "main",
    diet: "nonveg",
    costPerServing: 52,
    prepMins: 15,
    kcal: 330,
    protein: 30,
    fiber: 6,
    emoji: "🐟",
    gradient: "linear-gradient(135deg, #e1f0ec 0%, #b5d9cf 100%)",
    tags: ["pantry", "main", "hair"],
    replaces: "Fried Fish Fingers / Caesar Salad (~₹320)",
    plainTag: "30g Protein · Omega-3 Glow",
    hairNote: "Fish omega-3 + clean protein boosts hair thickness & skin glow.",
    layers: [
      { emoji: "🐟", name: "Omega Protein", detail: "150g grilled surmai/rohu fillet (or paneer)" },
      { emoji: "🥬", name: "Crisp Greens", detail: "Cucumber, tomato, bell pepper & lettuce/cabbage" },
      { emoji: "🍋", name: "Zesty Dressing", detail: "1 tsp olive/mustard oil + lemon + garlic + pepper" }
    ],
    steps: [
      { icon: "🍳", flame: "Tawa Sear · 6 min", timerSec: 240, qty: "Seasoned fish fillet + garlic-lemon veggies", line: "Pan-sear fish 3 mins each side & serve over crunchy lemon salad!", tip: "Use haldi + pepper + lemon marinade for zero fishy smell." }
    ]
  },
  {
    id: "protein-tiramisu",
    title: "High-Protein Espresso Tiramisu",
    category: "dessert",
    diet: "veg",
    costPerServing: 45,
    prepMins: 10,
    kcal: 245,
    protein: 22,
    fiber: 3,
    emoji: "☕",
    gradient: "linear-gradient(135deg, #f2e8dc 0%, #dcc7b2 100%)",
    tags: ["pantry", "dessert", "nocook", "global"],
    replaces: "Bakery Tiramisu Slice (~₹280, heavy mascarpone & sugar)",
    plainTag: "🌍 Italian · 22g Protein Dessert",
    hairNote: "Strained Greek curd/paneer cream delivers slow-digesting protein without refined cream.",
    layers: [
      { emoji: "☕", name: "Espresso Soak", detail: "4 oat digestive biscuits or sponge dipped in black coffee" },
      { emoji: "🥣", name: "Whipped Cream", detail: "150g thick hung curd / Greek yogurt + ½ scoop vanilla whey or milk powder" },
      { emoji: "🍫", name: "Cocoa Finish", detail: "1 tsp dark unsweetened cocoa powder + 1 tsp honey/stevia" }
    ],
    steps: [
      { icon: "☕", flame: "No Heat · Brew", timerSec: 60, qty: "½ cup strong black coffee + 4 oat biscuits", line: "Dip oat biscuits briefly in warm black coffee and layer at the base of a glass.", tip: "Just a 1-second dip keeps biscuits from turning soggy." },
      { icon: "🥣", flame: "Whip Smooth", timerSec: 90, qty: "150g Greek yogurt/hung curd + honey + cocoa", line: "Whip yogurt & sweetener smooth, layer over coffee biscuits, dust dark cocoa & chill 30m!", tip: "Chill overnight for authentic cafe tiramisu texture." }
    ]
  },
  {
    id: "protein-waffles",
    title: "Crispy Oat Protein Waffles",
    category: "dessert",
    diet: "egg",
    costPerServing: 38,
    prepMins: 10,
    kcal: 310,
    protein: 22,
    fiber: 5,
    emoji: "🧇",
    gradient: "linear-gradient(135deg, #f8ecda 0%, #ebd2ad 100%)",
    tags: ["pantry", "dessert", "global"],
    replaces: "Belgian Cafe Waffle + Nutella (~₹260)",
    plainTag: "🌍 Cafe Classic · 22g Protein",
    hairNote: "Oats + eggs + Greek yogurt give steady morning energy and biotin.",
    layers: [
      { emoji: "🌾", name: "Oat Batter", detail: "½ cup blended oats + 1 egg + 2 tbsp milk + baking powder" },
      { emoji: "🍌", name: "Natural Sweet", detail: "½ mashed ripe banana + pinch cinnamon" },
      { emoji: "🫐", name: "Berry Yogurt Top", detail: "2 tbsp Greek yogurt + berries or pomegranate" }
    ],
    steps: [
      { icon: "🌀", flame: "Blend 45s", timerSec: 45, qty: "Blended oats + 1 egg + banana + milk + cinnamon", line: "Blend batter until smooth and thick like pancake batter.", tip: "Let batter rest 2 minutes so oats thicken naturally." },
      { icon: "🧇", flame: "Crisp · 4 min", timerSec: 240, qty: "½ tsp butter/ghee in waffle maker or grill pan", line: "Cook in a greased waffle iron 3–4 mins until golden crisp; top with yogurt!", tip: "No waffle maker? Use a sandwich griller or non-stick pan." }
    ]
  },
  {
    id: "banana-protein-pancakes",
    title: "Banana Cinnamon Protein Pancakes",
    category: "dessert",
    diet: "egg",
    costPerServing: 30,
    prepMins: 10,
    kcal: 295,
    protein: 20,
    fiber: 5,
    emoji: "🥞",
    gradient: "linear-gradient(135deg, #f9edd8 0%, #ecd2a4 100%)",
    tags: ["under30", "pantry", "dessert", "global"],
    replaces: "Maida Pancakes + Maple Syrup (~₹220)",
    plainTag: "🌍 ₹30 · Fluffy Breakfast",
    hairNote: "Zero refined flour — rich in potassium, eggs & oat fiber.",
    layers: [
      { emoji: "🍌", name: "Fruit Base", detail: "1 ripe banana mashed smooth + 1 whole egg + 1 white" },
      { emoji: "🌾", name: "Whole Grain", detail: "4 tbsp oat flour + pinch cinnamon & baking powder" },
      { emoji: "🍯", name: "Warm Finish", detail: "1 tsp peanut butter drizzle" }
    ],
    steps: [
      { icon: "🥣", flame: "Whisk 1 min", timerSec: 60, qty: "Mashed banana + egg + oat flour + cinnamon", line: "Whisk banana, eggs & oat flour into a lump-free batter.", tip: "Use a spotty ripe banana so you need zero added sugar." },
      { icon: "🍳", flame: "Low-Med · 3 min", timerSec: 180, qty: "½ tsp ghee on non-stick pan", line: "Pour small silver-dollar pancakes; flip when bubbles appear!", tip: "Keep pancakes small so they flip easily." }
    ]
  },
  {
    id: "greek-yogurt-berry-bowl",
    title: "Greek Yogurt Berry Crunch Bowl",
    category: "dessert",
    diet: "veg",
    costPerServing: 42,
    prepMins: 4,
    kcal: 235,
    protein: 19,
    fiber: 5,
    emoji: "🫐",
    gradient: "linear-gradient(135deg, #efe8fa 0%, #d8c8f5 100%)",
    tags: ["pantry", "dessert", "nocook", "global", "hair"],
    replaces: "Ice Cream Sundae (~₹180)",
    plainTag: "🌍 No-Cook · Gut & Skin Glow",
    hairNote: "Probiotics + pumpkin seeds + berries fight oxidative stress.",
    layers: [
      { emoji: "🥣", name: "Thick Protein", detail: "180g plain Greek yogurt or hung curd" },
      { emoji: "🫐", name: "Antioxidants", detail: "Handful berries, pomegranate or kiwi" },
      { emoji: "🌻", name: "Seed Crunch", detail: "1 tbsp toasted pumpkin seeds + 4 almonds" }
    ],
    steps: [
      { icon: "🥣", flame: "No Heat · Layer", timerSec: 40, qty: "Greek yogurt + fruit + seeds + ½ tsp honey", line: "Swirl yogurt in a chilled bowl and crown with berries & seeds.", tip: "Freeze for 15 minutes for a frozen-yogurt feel." }
    ]
  },
  {
    id: "med-chickpea-bowl",
    title: "Mediterranean Chickpea Power Bowl",
    category: "main",
    diet: "veg",
    costPerServing: 35,
    prepMins: 8,
    kcal: 360,
    protein: 16,
    fiber: 10,
    emoji: "🥗",
    gradient: "linear-gradient(135deg, #e5f1e7 0%, #c1dec6 100%)",
    tags: ["pantry", "main", "nocook", "global"],
    replaces: "Cafe Grain Bowl (~₹350)",
    plainTag: "🌍 Mediterranean · 10g Fiber",
    hairNote: "Chickpeas + olive oil + lemon bring plant iron and folate.",
    layers: [
      { emoji: "🫘", name: "Chickpea Base", detail: "1 cup boiled kabuli chana (chickpeas)" },
      { emoji: "🥒", name: "Crisp Veggies", detail: "Cucumber, cherry tomatoes, red onion & 30g feta/paneer" },
      { emoji: "🍋", name: "Herb Dressing", detail: "1 tsp olive oil + ½ lemon + oregano + garlic" }
    ],
    steps: [
      { icon: "🥗", flame: "Toss · 3 min", timerSec: 90, qty: "Boiled chickpeas + chopped veggies + crumbled paneer/feta", line: "Toss chickpeas, crisp veggies & lemon-oregano dressing.", tip: "Roast chickpeas 5 mins with paprika for extra crunch." }
    ]
  },
  {
    id: "avocado-egg-toast",
    title: "Avocado & Soft Egg Sourdough Toast",
    category: "main",
    diet: "egg",
    costPerServing: 55,
    prepMins: 8,
    kcal: 340,
    protein: 17,
    fiber: 7,
    emoji: "🥑",
    gradient: "linear-gradient(135deg, #e4efe2 0%, #c1dab9 100%)",
    tags: ["main", "global", "hair"],
    replaces: "Cafe Croissant Sandwich (~₹340)",
    plainTag: "🌍 Cafe Brunch · Healthy Fats",
    hairNote: "Avocado Vitamin E + egg biotin nourishes hair & keeps you full.",
    layers: [
      { emoji: "🍞", name: "Crisp Base", detail: "1–2 slices toasted whole-wheat or sourdough bread" },
      { emoji: "🥑", name: "Creamy Mash", detail: "½ ripe avocado mashed with lemon, salt & chilli flakes" },
      { emoji: "🥚", name: "Protein Top", detail: "2 poached, boiled or sunny-side eggs" }
    ],
    steps: [
      { icon: "🥑", flame: "Toast & Mash · 4 min", timerSec: 180, qty: "Toasted bread + ½ mashed avocado + lemon", line: "Spread lemon-avocado mash onto warm crisp toast.", tip: "Add chilli flakes + sesame seeds on top for extra punch." },
      { icon: "🥚", flame: "Top & Serve", timerSec: 120, qty: "2 cooked eggs + black pepper", line: "Crown with warm eggs and cracked black pepper!", tip: "Can swap avocado for spiced hung-curd spread on budget days." }
    ]
  },
  {
    id: "teriyaki-salmon-bowl",
    title: "Teriyaki Salmon / Tofu Rice Bowl",
    category: "main",
    diet: "nonveg",
    costPerServing: 65,
    prepMins: 15,
    kcal: 420,
    protein: 32,
    fiber: 5,
    emoji: "🍱",
    gradient: "linear-gradient(135deg, #fae5d7 0%, #efc2a6 100%)",
    tags: ["main", "global", "hair"],
    replaces: "Takeout Teriyaki Bento (~₹480)",
    plainTag: "🌍 Japanese · 32g Protein",
    hairNote: "Rich in omega-3 fatty acids and complete protein for hair luster.",
    layers: [
      { emoji: "🐟", name: "Glazed Protein", detail: "150g pan-seared salmon/fish or firm tofu" },
      { emoji: "🍚", name: "Warm Rice", detail: "¾ cup steamed rice + edamame/green peas" },
      { emoji: "🥦", name: "Sesame Greens", detail: "Steamed broccoli/cucumber + 1 tbsp soy-ginger-honey glaze" }
    ],
    steps: [
      { icon: "🍳", flame: "Sear · 6 min", timerSec: 240, qty: "Fish/tofu + 1 tbsp soy sauce + grated ginger + 1 tsp honey", line: "Sear protein 3 mins per side and brush with glossy soy-ginger glaze.", tip: "Sprinkle toasted sesame seeds & spring onion right before serving." }
    ]
  },
  {
    id: "matcha-chia-pudding",
    title: "Matcha Coconut Chia Pudding",
    category: "dessert",
    diet: "veg",
    costPerServing: 40,
    prepMins: 5,
    kcal: 205,
    protein: 9,
    fiber: 9,
    emoji: "🍵",
    gradient: "linear-gradient(135deg, #e1efe5 0%, #bcd8c4 100%)",
    tags: ["pantry", "dessert", "nocook", "global", "hair"],
    replaces: "Sugary Boba / Iced Latte (~₹250)",
    plainTag: "🌍 Matcha · 9g Fiber + Calm",
    hairNote: "Matcha antioxidants + chia omega-3 give calm sustained energy.",
    layers: [
      { emoji: "🍵", name: "Matcha Whisk", detail: "½ tsp ceremonial/culinary matcha whisked in warm water" },
      { emoji: "🌱", name: "Chia Gel", detail: "2 tbsp chia seeds + ¾ cup light coconut or almond milk" },
      { emoji: "🍯", name: "Light Sweet", detail: "1 tsp honey or maple + sliced strawberries" }
    ],
    steps: [
      { icon: "🍵", flame: "Whisk & Chill", timerSec: 60, qty: "Matcha + milk + 2 tbsp chia + 1 tsp honey", line: "Whisk matcha smooth into milk, stir in chia seeds & chill 2 hours.", tip: "Stir again after 10 minutes so chia never clumps at the bottom." }
    ]
  },
  {
    id: "andhra-pepper-chicken",
    title: "Andhra Pepper Chicken & Cucumber",
    category: "main",
    diet: "nonveg",
    costPerServing: 48,
    prepMins: 18,
    kcal: 315,
    protein: 34,
    fiber: 4,
    emoji: "🍗",
    gradient: "linear-gradient(135deg, #f3e6da 0%, #e0c4aa 100%)",
    tags: ["pantry", "main", "hair"],
    replaces: "Oily Restaurant Chicken Fry (~₹280)",
    plainTag: "34g Protein · Spicy Ghar Roast",
    hairNote: "Lean chicken protein + black pepper & curry leaves support hair strength and metabolism.",
    layers: [
      { emoji: "🍗", name: "Chicken Cubes", detail: "180g boneless chicken breast/thigh cubes + turmeric & ginger-garlic" },
      { emoji: "🌶️", name: "Pepper Tadka", detail: "1 tsp crushed black pepper + curry leaves + 1 tsp cold-pressed oil" },
      { emoji: "🥒", name: "Cooling Crunch", detail: "Sliced red onion rings + fresh cucumber wedges + lemon" }
    ],
    steps: [
      { icon: "🍳", flame: "Tawa Roast · 10 min", timerSec: 360, qty: "180g chicken + 1 tsp oil + ginger-garlic + turmeric", line: "Sear marinated chicken on medium-high heat until juicy and browned.", tip: "Cover for 3 minutes halfway so chicken stays tender with minimal oil." },
      { icon: "🌶️", flame: "Pepper Toss · 2 min", timerSec: 120, qty: "1 tsp freshly cracked black pepper + 10 curry leaves", line: "Toss with cracked pepper and crisp curry leaves; serve with onion & cucumber.", tip: "Freshly crushed pepper gives restaurant aroma without heavy masala." }
    ]
  },
  {
    id: "chicken-shawarma-bowl",
    title: "Healthy Chicken Shawarma Bowl",
    category: "main",
    diet: "nonveg",
    costPerServing: 55,
    prepMins: 16,
    kcal: 365,
    protein: 33,
    fiber: 7,
    emoji: "🥙",
    gradient: "linear-gradient(135deg, #e7efe2 0%, #cbe0c4 100%)",
    tags: ["pantry", "main", "global"],
    replaces: "Mayo Shawarma Roll (~₹240)",
    plainTag: "🌍 33g Protein · Garlic Yogurt",
    hairNote: "High-protein chicken + probiotic dahi garlic sauce keep you full for hours.",
    layers: [
      { emoji: "🍗", name: "Spiced Chicken", detail: "160g grilled chicken strips marinated in cumin, paprika, lemon & garlic" },
      { emoji: "🥣", name: "Garlic Dahi Sauce", detail: "3 tbsp thick curd + 1 minced garlic clove + lemon + pinch salt" },
      { emoji: "🥗", name: "Fresh Crunch", detail: "Diced cucumber, tomato, lettuce & 2 tbsp roasted chickpeas" }
    ],
    steps: [
      { icon: "🔥", flame: "Pan Grill · 8 min", timerSec: 300, qty: "160g chicken + 1 tsp oil + cumin + paprika + lemon", line: "Grill spiced chicken strips in a hot pan 4 mins per side until charred.", tip: "Squeeze fresh lemon right after turning off heat for extra juiciness." },
      { icon: "🥣", flame: "Bowl Assemble", timerSec: 60, qty: "Salad base + chicken + 3 tbsp garlic dahi drizzle", line: "Layer greens, cucumber, chicken and top with cool garlic yogurt sauce.", tip: "Thick hung curd replaces 200 kcal of heavy mayo effortlessly." }
    ]
  },
  {
    id: "garlic-butter-prawns",
    title: "Garlic Herb Prawns & Zucchini",
    category: "main",
    diet: "nonveg",
    costPerServing: 65,
    prepMins: 12,
    kcal: 245,
    protein: 28,
    fiber: 3,
    emoji: "🍤",
    gradient: "linear-gradient(135deg, #fbe8de 0%, #f1cbb8 100%)",
    tags: ["pantry", "main", "global", "hair"],
    replaces: "Creamy Butter Garlic Prawns (~₹420)",
    plainTag: "🌍 28g Protein · 12-Min Low-Carb",
    hairNote: "Prawns are rich in zinc, selenium & B12 — great for hair thickness and energy.",
    layers: [
      { emoji: "🍤", name: "Cleaned Prawns", detail: "170g fresh prawns patted dry with paper towel" },
      { emoji: "🧄", name: "Garlic Herb Glaze", detail: "1 tsp butter + 1 tsp olive oil + 4 chopped garlic cloves + chilli flakes" },
      { emoji: "🥒", name: "Zucchini Ribbons", detail: "1 medium zucchini sliced into ribbons + fresh lemon juice" }
    ],
    steps: [
      { icon: "🍤", flame: "High Sear · 4 min", timerSec: 180, qty: "170g prawns + 1 tsp butter + 1 tsp olive oil + garlic", line: "Sauté garlic 20 seconds, add prawns and sear 2 mins per side until pink.", tip: "Do not overcook prawns — pull them off as soon as they curl into a C-shape." },
      { icon: "🥒", flame: "Toss · 2 min", timerSec: 90, qty: "Zucchini ribbons + lemon juice + fresh coriander/parsley", line: "Toss zucchini in the same garlic pan for 90 seconds and squeeze lemon.", tip: "High-volume, super low calorie dinner when you want something light." }
    ]
  },
  {
    id: "kerala-fish-curry-rice",
    title: "Light Kerala Fish Curry & Red Rice",
    category: "main",
    diet: "nonveg",
    costPerServing: 58,
    prepMins: 20,
    kcal: 380,
    protein: 29,
    fiber: 5,
    emoji: "🐟",
    gradient: "linear-gradient(135deg, #faebd7 0%, #edd0ad 100%)",
    tags: ["pantry", "main", "hair"],
    replaces: "Heavy Coconut Fish Thali (~₹320)",
    plainTag: "29g Protein · Omega-3 Glow",
    hairNote: "Omega-3 fatty acids in fish nourish hair follicles, skin & joint comfort.",
    layers: [
      { emoji: "🐟", name: "Firm Fish", detail: "160g seer/rohu/tilapia fillet cubes with turmeric & salt" },
      { emoji: "🥥", name: "Light Coconut Gravy", detail: "½ cup thin coconut milk + kudampuli/tamarind + curry leaves + ginger" },
      { emoji: "🍚", name: "Portioned Rice", detail: "¾ cup cooked red matta rice or brown rice" }
    ],
    steps: [
      { icon: "🍲", flame: "Simmer · 10 min", timerSec: 360, qty: "1 tsp coconut oil + shallots + ginger + curry leaves + chilli", line: "Sauté shallots, ginger & spices, add water + tamarind and bring to a simmer.", tip: "Swirl the pot gently instead of stirring with a spoon so fish stays intact." },
      { icon: "🐟", flame: "Poach · 6 min", timerSec: 240, qty: "160g fish + ½ cup thin coconut milk", line: "Slide fish in for 5 mins, finish with thin coconut milk & curry leaves.", tip: "Using thin coconut milk cuts saturated fat in half while keeping full flavor." }
    ]
  },
  {
    id: "peri-peri-chicken-wrap",
    title: "Peri-Peri Grilled Chicken Wrap",
    category: "main",
    diet: "nonveg",
    costPerServing: 52,
    prepMins: 14,
    kcal: 345,
    protein: 31,
    fiber: 6,
    emoji: "🌯",
    gradient: "linear-gradient(135deg, #f8e5dd 0%, #ecc4b4 100%)",
    tags: ["pantry", "main", "global"],
    replaces: "Fast-Food Crispy Chicken Wrap (~₹260)",
    plainTag: "🌍 31g Protein · Crispy & Light",
    hairNote: "Whole-wheat roti + lean grilled chicken give steady energy without food coma.",
    layers: [
      { emoji: "🍗", name: "Peri-Peri Chicken", detail: "140g chicken strips tossed in peri-peri spice + 1 tsp oil + lemon" },
      { emoji: "🫓", name: "Whole-Wheat Wrap", detail: "1 large soft whole-wheat roti or tortilla" },
      { emoji: "🥬", name: "Crunchy Veg", detail: "Shredded lettuce, bell pepper strips & 1 tbsp hung curd spread" }
    ],
    steps: [
      { icon: "🔥", flame: "Pan Sear · 7 min", timerSec: 300, qty: "140g chicken + 1 tbsp peri-peri seasoning + lemon", line: "Pan-sear spiced chicken strips until golden and cooked through.", tip: "Toast the filled wrap dry on the tawa for 30 seconds for a café crunch." }
    ]
  },
  {
    id: "chicken-keema-lettuce-cups",
    title: "Spiced Chicken Keema Cups",
    category: "snack",
    diet: "nonveg",
    costPerServing: 45,
    prepMins: 15,
    kcal: 255,
    protein: 27,
    fiber: 4,
    emoji: "🥬",
    gradient: "linear-gradient(135deg, #e5efe0 0%, #c6dec0 100%)",
    tags: ["pantry", "snack", "under30"],
    replaces: "Butter Keema Pav (~₹220)",
    plainTag: "27g Protein · Crunchy Low-Cal",
    hairNote: "Lean minced chicken with ginger, coriander & lime packs high protein under 260 kcal.",
    layers: [
      { emoji: "🍗", name: "Lean Chicken Keema", detail: "150g minced chicken + onion + tomato + garam masala" },
      { emoji: "🥬", name: "Crisp Lettuce Cups", detail: "4–5 washed iceberg or romaine lettuce leaves" },
      { emoji: "🍋", name: "Fresh Finish", detail: "Diced red onion, chopped coriander & fresh lime juice" }
    ],
    steps: [
      { icon: "🍳", flame: "Sauté · 9 min", timerSec: 300, qty: "150g chicken keema + 1 tsp oil + onion + tomato + spices", line: "Cook onion-tomato masala, crumble in chicken keema and sauté dry.", tip: "Spoon warm keema into cold crisp lettuce cups for hot-and-crunchy contrast." }
    ]
  }
];

export const WORKOUT_CATALOG = {
  youth: {
    label: "Youth Progressive Plan (18–34)",
    subtitle: "Build lean muscle, stamina & crisp posture from Day 1.",
    plans: {
      gym: [
        { id: "yg1", name: "Goblet / Barbell Squat", target: "Legs & Glutes", reps: "3 sets × 10–12", cue: "Chest proud, push knees gently outward as you sit back.", anim: "squat", swaps: ["Dumbbell Goblet Squat", "Leg Press Machine (Knee-Friendly)", "Bodyweight Slow Squat"] },
        { id: "yg2", name: "Incline Dumbbell Press", target: "Upper Chest & Shoulders", reps: "3 sets × 10", cue: "Control the lowering for 2 seconds, exhale smoothly as you press.", anim: "push", swaps: ["Machine Chest Press", "Floor Dumbbell Press", "Incline Push-Ups on Bench"] },
        { id: "yg3", name: "Lat Pulldown / Assisted Pull", target: "Back & Posture", reps: "3 sets × 12", cue: "Pull elbows toward your pockets, squeeze shoulder blades together.", anim: "row", swaps: ["Seated Cable Row", "One-Arm Dumbbell Row", "Resistance Band Pulldown"] },
        { id: "yg4", name: "Forearm Plank Hold", target: "Core Stability", reps: "3 × 35 sec", cue: "Squeeze glutes lightly so your lower back stays flat.", anim: "stretch", swaps: ["Knee Plank Hold", "Dead Bug Core March", "Wall Plank Hold"] }
      ],
      dumbbells: [
        { id: "yd1", name: "Dumbbell Goblet Squat", target: "Full Lower Body", reps: "3 sets × 12", cue: "Hold one dumbbell at chest height, sink hips between heels.", anim: "squat", swaps: ["Bodyweight Reverse Lunge", "Chair Touch Squat", "Glute Bridge Hold"] },
        { id: "yd2", name: "Push-Up + Dumbbell Floor Press", target: "Chest & Arms", reps: "3 sets × 10–12", cue: "Elbows at a comfortable 45° angle, never flared wide.", anim: "push", swaps: ["Knee Push-Ups", "Wall Push-Ups", "Dumbbell Overhead Press"] },
        { id: "yd3", name: "One-Arm Dumbbell Row", target: "Upper Back & Posture", reps: "3 sets × 12 each", cue: "Rest one hand on a chair/bed, pull dumbbell smoothly toward hip.", anim: "row", swaps: ["Bent-Over Two-Hand Row", "Towel Doorway Row", "Band Pull-Apart"] },
        { id: "yd4", name: "Dumbbell Romanian Deadlift", target: "Hamstrings & Back", reps: "3 sets × 10", cue: "Soft knee bend, slide hips backward keeping back tall.", anim: "squat", swaps: ["Glute Bridge March", "Superman Back Raise", "Single-Leg Balance Reach"] }
      ],
      mat: [
        { id: "ym1", name: "Tempo Bodyweight Squat", target: "Legs & Metabolism", reps: "3 sets × 15", cue: "Take 2 slow seconds going down, stand up strong.", anim: "squat", swaps: ["Wall Sit (30 sec)", "Chair Sit-to-Stand", "Step-Back Lunges"] },
        { id: "ym2", name: "Incline or Full Push-Up", target: "Chest, Arms & Core", reps: "3 sets × 8–12", cue: "Hands under shoulders; use a bed/desk edge if Day 1!", anim: "push", swaps: ["Knee Push-Ups", "Wall Push-Ups", "Slow Shoulder Taps"] },
        { id: "ym3", name: "Prone Y-T-W Back Squeeze", target: "Posture & Desk-Neck Relief", reps: "3 sets × 12", cue: "Lie on stomach, lift chest slightly and squeeze shoulder blades.", anim: "row", swaps: ["Doorframe Chest Opener", "Backpack Row (Filled with Books)", "Cat-Cow Spine Flow"] },
        { id: "ym4", name: "Glute Bridge + Core March", target: "Hips & Lower Back", reps: "3 sets × 12", cue: "Drive through heels, pause 2 seconds at the top.", anim: "stretch", swaps: ["Dead Bug Core", "Bird-Dog Balance", "Standing Knee Raise"] }
      ],
      cardio: [
        { id: "yc1", name: "Brisk Walk / Jog Intervals", target: "Heart & Fat Burn", reps: "20 min (2m brisk / 1m easy)", cue: "Keep shoulders relaxed and swing arms naturally.", anim: "walk", swaps: ["Shadow Boxing (10 min)", "Stair Climbing (8 min)", "Indoor Spot Jog"] },
        { id: "yc2", name: "Low-Impact Step Jacks", target: "Full-Body Warmth & Stamina", reps: "3 × 40 sec", cue: "Step side to side briskly — great even in a small room!", anim: "walk", swaps: ["High-Knee March", "Skipping / Imaginary Rope", "Mountain Climbers on Chair"] },
        { id: "yc3", name: "After-Meal 10-Min Walk", target: "Digestion & Belly-Fat Control", reps: "10 min steady", cue: "Walk right after lunch or dinner to flatten sugar spikes.", anim: "walk", swaps: ["Indoor Room Walk", "Terrace Walk", "Light Cycling"] }
      ]
    }
  },
  prime: {
    label: "Prime Balanced Plan (35–49)",
    subtitle: "Time-smart strength, fat loss & desk-stress recovery.",
    plans: {
      gym: [
        { id: "pg1", name: "Supported Leg Press", target: "Lower Body Strength", reps: "3 sets × 12", cue: "Smooth controlled push — keeps lower back supported.", anim: "squat", swaps: ["Goblet Squat", "Box Squat", "Step-Ups"] },
        { id: "pg2", name: "Seated Cable Row", target: "Back & Posture", reps: "3 sets × 12", cue: "Relax shoulders away from ears, pull cleanly to belly.", anim: "row", swaps: ["Dumbbell Row", "Chest-Supported Machine Row", "Band Row"] },
        { id: "pg3", name: "Dumbbell Shoulder Press", target: "Arms & Bone Density", reps: "3 sets × 10", cue: "Seated or standing tall without arching lower back.", anim: "push", swaps: ["Incline Push-Up", "Light Lateral Raise", "Wall Angels"] }
      ],
      dumbbells: [
        { id: "pd1", name: "Chair Box Goblet Squat", target: "Legs & Knees", reps: "3 sets × 12", cue: "Lightly tap a chair behind you so depth stays safe and repeatable.", anim: "squat", swaps: ["Glute Bridge", "Static Split Squat", "Calf Raises"] },
        { id: "pd2", name: "Suitcase Carry Walk", target: "Core, Grip & Spine", reps: "3 × 30 sec each side", cue: "Hold one dumbbell at your side and walk tall without leaning.", anim: "walk", swaps: ["Standing Farmer Hold", "Bird-Dog Hold", "Side Plank on Knee"] },
        { id: "pd3", name: "Dumbbell Row on Chair", target: "Posture & Upper Back", reps: "3 sets × 12", cue: "Keep spine long, lead with your elbow.", anim: "row", swaps: ["Band Pull-Apart", "Prone Back Raise", "Wall Push-Up"] }
      ],
      mat: [
        { id: "pm1", name: "Chair Sit-to-Stand + Calf Lift", target: "Everyday Leg Power", reps: "3 sets × 12", cue: "Stand cleanly without swinging arms, rise onto toes gently.", anim: "squat", swaps: ["Wall Sit (25 sec)", "Glute Bridge", "Slow March in Place"] },
        { id: "pm2", name: "Kitchen-Counter / Wall Push-Up", target: "Upper Body & Wrists", reps: "3 sets × 10", cue: "Zero wrist pain — keep body in one straight line.", anim: "push", swaps: ["Knee Push-Up", "Seated Arm Circles", "Shoulder Blade Squeeze"] },
        { id: "pm3", name: "Bird-Dog Spine Balance", target: "Core & Back Relief", reps: "3 sets × 8 each side", cue: "Extend opposite arm and leg slowly — pause 2 breaths.", anim: "stretch", swaps: ["Glute Bridge", "Standing Knee Lift", "Cat-Cow Stretch"] }
      ],
      cardio: [
        { id: "pc1", name: "Brisk Morning / Evening Walk", target: "Fat Loss & Stress Reset", reps: "25 min steady", cue: "Fast enough to feel warm, calm enough to speak short sentences.", anim: "walk", swaps: ["Stationary Cycle", "Indoor Spot March", "Badminton / Park Walk"] },
        { id: "pc2", name: "Step-Touch + Arm Swings", target: "Joint-Friendly Cardio", reps: "3 × 45 sec", cue: "Zero jumping — keeps knees happy while raising heart rate.", anim: "walk", swaps: ["Chair March", "Wall Mountain Climbers", "Terrace Walk"] }
      ]
    }
  },
  senior: {
    label: "50+ Evergreen Muscle & Bone Plan",
    subtitle: "Zero jumping. Keeps legs, back, balance & bones strong for life.",
    plans: {
      mat: [
        { id: "sm1", name: "Gentle Chair Sit-to-Stand", target: "Thigh Strength & Stairs", reps: "2–3 sets × 10", cue: "Use a sturdy chair; press through heels smoothly at your own pace.", anim: "squat", swaps: ["Seated Knee Extension (No Standing)", "Short Range Wall Squat", "Ankle & Calf Pumps"] },
        { id: "sm2", name: "Wall Push-Up", target: "Arms, Chest & Bone Support", reps: "2–3 sets × 10", cue: "Stand an arm's length from the wall — smooth, safe & steady.", anim: "push", swaps: ["Kitchen Counter Push-Up", "Seated Water-Bottle Press", "Gentle Shoulder Rolls"] },
        { id: "sm3", name: "Water-Bottle / Band Back Row", target: "Upper Back & Upright Posture", reps: "2 sets × 12", cue: "Hold two 1L water bottles, hinge slightly and squeeze shoulder blades.", anim: "row", swaps: ["Wall Angels Slide", "Seated Posture Squeeze", "Towel Overhead Stretch"] },
        { id: "sm4", name: "Counter-Supported Heel-Toe Balance", target: "Fall Prevention & Ankles", reps: "2 × 30 sec", cue: "Keep fingertips near kitchen counter/chair back for safety.", anim: "walk", swaps: ["Seated Calf Raises", "Gentle Ankle Circles", "Slow March Holding Chair"] }
      ],
      dumbbells: [
        { id: "sd1", name: "Light Dumbbell Chair Stand", target: "Leg Muscle Protection", reps: "3 sets × 10", cue: "Hold light weights (2–4kg) gently at sides, stand tall.", anim: "squat", swaps: ["No-Weight Chair Stand", "Seated Leg Lift", "Glute Bridge on Bed/Mat"] },
        { id: "sd2", name: "Seated Overhead Bottle/DB Press", target: "Shoulders & Bone Health", reps: "2 sets × 10", cue: "Sit tall with back supported, lift overhead smoothly.", anim: "push", swaps: ["Front Arm Raise", "Wall Push-Up", "Bicep Curls"] },
        { id: "sd3", name: "Farmer Grip Walk", target: "Grip & Everyday Carrying", reps: "3 × 25 sec", cue: "Walk slowly carrying light weights like grocery bags.", anim: "walk", swaps: ["Seated Squeeze Ball/Towel", "Slow Indoor Walk", "Calf Raises at Wall"] }
      ],
      gym: [
        { id: "sg1", name: "Light Leg Press Machine", target: "Safe Knee & Leg Strength", reps: "2–3 sets × 12", cue: "Do not lock knees straight at the top — keep motion smooth.", anim: "squat", swaps: ["Chair Sit-to-Stand", "Recumbent Bike 8 min", "Seated Hamstring Curl"] },
        { id: "sg2", name: "Seated Chest-Supported Row", target: "Spine & Posture", reps: "2–3 sets × 12", cue: "Chest pad holds your back steady while you strengthen posture.", anim: "row", swaps: ["Light Lat Pulldown", "Band Pull-Apart", "Wall Angels"] },
        { id: "sg3", name: "Treadmill Comfort Walk (No Incline)", target: "Heart, Mood & Sugar Balance", reps: "15 min steady", cue: "Easy conversational pace — you should be able to talk comfortably.", anim: "walk", swaps: ["Indoor Hallway Walk", "Stationary Cycle", "Garden Walk"] }
      ],
      cardio: [
        { id: "sc1", name: "Park / Terrace Comfort Walk", target: "Heart, Knees & Sugar Balance", reps: "20 min comfortable pace", cue: "Wear cushioned shoes; stop and rest anytime if knees feel tired.", anim: "walk", swaps: ["10-Min After-Dinner Indoor Walk", "Seated Arm & Leg March", "Gentle Pool Walk"] },
        { id: "sc2", name: "Seated March + Shoulder Rolls", target: "Safe Circulation & Mobility", reps: "2 × 60 sec", cue: "Sit tall on a sturdy chair and lift knees gently one by one.", anim: "walk", swaps: ["Counter-Supported Heel Raises", "Slow Hallway Stroll", "Deep Breathing Walk"] }
      ]
    }
  }
};

export const MEAL_SCAN_PRESETS = [
  {
    id: "thali",
    label: "🏠 Ghar Veg Thali",
    hint: "2 phulkas, 1 katori dal, sabzi, dahi (light ghee)",
    dishName: "Home Veg Thali (Dal, Sabzi, 2 Phulkas & Dahi)",
    homeStyle: true,
    confidence: "High visual clarity",
    plainVerdict: "Balanced ghar ka khana! Adding extra dahi or paneer gives even better hair & muscle fuel.",
    hairTip: "Squeeze ½ lemon on your dal/sabzi so your body absorbs more plant iron.",
    items: [
      { name: "2 Whole-Wheat Phulkas", portion: "2 medium", kcal: 210, protein: 6, fiber: 4 },
      { name: "1 Katori Yellow Dal Tadka", portion: "150ml bowl", kcal: 165, protein: 9, fiber: 5 },
      { name: "1 Katori Bhindi / Mix Sabzi", portion: "1 bowl", kcal: 115, protein: 3, fiber: 4 },
      { name: "½ Bowl Fresh Curd (Dahi)", portion: "100g", kcal: 70, protein: 4, fiber: 0 }
    ]
  },
  {
    id: "biryani",
    label: "🍛 Chicken / Paneer Bowl",
    hint: "Restaurant plate with rice & gravy",
    dishName: "Spiced Rice & Chicken/Paneer Bowl",
    homeStyle: false,
    confidence: "Medium — gravy oil varies",
    plainVerdict: "Tasty & filling! Restaurant gravies often hide extra oil/butter — tap 'Ghar Style' if homemade.",
    hairTip: "Good protein serving; pair with cucumber kachumber to keep digestion light.",
    items: [
      { name: "Steamed / Spiced Basmati Rice", portion: "1.5 katori", kcal: 260, protein: 5, fiber: 1 },
      { name: "Grilled Chicken / Kadai Paneer", portion: "1 bowl (130g)", kcal: 270, protein: 26, fiber: 2 },
      { name: "Onion Raita + Salad", portion: "½ bowl", kcal: 65, protein: 3, fiber: 2 }
    ]
  },
  {
    id: "dosa",
    label: "🥞 Idli / Masala Dosa",
    hint: "South Indian tiffin with sambhar & chutney",
    dishName: "Crisp Dosa with Sambhar & Coconut Chutney",
    homeStyle: true,
    confidence: "High visual clarity",
    plainVerdict: "Light & gut-friendly fermented meal! Extra sambhar adds fullness without heavy calories.",
    hairTip: "Add 1 boiled egg or a small bowl of curd/sprouts alongside for higher morning strength.",
    items: [
      { name: "1 Crisp Rice-Dal Dosa", portion: "1 regular", kcal: 185, protein: 5, fiber: 2 },
      { name: "1.5 Katori Drumstick Sambhar", portion: "200ml", kcal: 140, protein: 6, fiber: 5 },
      { name: "Coconut Chutney", portion: "2 tbsp", kcal: 95, protein: 2, fiber: 2 }
    ]
  },
  {
    id: "label",
    label: "🏷️ Packaged Snack Label",
    hint: "Biscuits / protein bar / namkeen packet",
    dishName: "Packaged Biscuit / Snack Serving Check",
    homeStyle: false,
    confidence: "Label scan read",
    plainVerdict: "Sneaky sugar & palm oil alert: 4 biscuits = almost 1 roti's energy with tiny fullness.",
    hairTip: "Try swapping to Masala Makhana & Chana when craving crunch with evening chai!",
    items: [
      { name: "4 Tea Biscuits / Small Pack", portion: "35g pack", kcal: 170, protein: 2, fiber: 1 }
    ]
  }
];

export const STARTER_CIRCLES = [
  {
    id: "family",
    name: "Family Parivar",
    badge: "Private · 4 Members",
    desc: "Amma, Nanna, Ananya & Rohan keeping each other healthy every day.",
    posts: [
      {
        id: "p1",
        author: "Amma (Lakshmi)",
        ageTag: "54 · Post-Menopause",
        avatar: "L",
        time: "7:15 AM",
        text: "Finished 25 min morning walk in the colony park + 2 rounds of wall push-ups! Knees feeling great 🙏",
        chip: "🚶 4,450 Steps · 50+ Strength",
        reactions: { "👏 Wah!": 4, "💪 Shabash!": 3, "❤️": 5 },
        likedByMe: false
      },
      {
        id: "p2",
        author: "Nanna (Ramesh)",
        ageTag: "58 · Morning Club",
        avatar: "N",
        time: "8:05 AM",
        text: "Had oats upma + 2 egg whites before tea. Who is joining for evening walk after dinner today?",
        chip: "🥚 Morning Fuel Done",
        reactions: { "👏 Wah!": 3, "🔥 Streak!": 2 },
        likedByMe: false
      },
      {
        id: "p3",
        author: "Ananya",
        ageTag: "24 · Kitchen Swaps",
        avatar: "A",
        time: "4:30 PM",
        text: "Made the ₹24 Ragi Cocoa Mug Cake in 90 seconds instead of ordering cake — Amma loved it too!",
        chip: "🍫 ₹24 Sweet Fix",
        reactions: { "👏 Wah!": 5, "🔥 Streak!": 4 },
        likedByMe: true
      }
    ]
  },
  {
    id: "walk50",
    name: "50+ Evergreen Walkers",
    badge: "Community · Uncles & Aunties",
    desc: "Zero-pressure morning walks, joint-safe stretches & ghar ka khana tips.",
    posts: [
      {
        id: "w1",
        author: "Murthy Uncle",
        ageTag: "61 · Hyderabad",
        avatar: "M",
        time: "6:45 AM",
        text: "5,200 comfortable steps completed before 7 AM! Chair sit-to-stands really helped my stairs strength.",
        chip: "🚶 5,200 Steps",
        reactions: { "👏 Wah!": 12, "💪 Shabash!": 8 },
        likedByMe: false
      },
      {
        id: "w2",
        author: "Suma Aunty",
        ageTag: "55 · Pune",
        avatar: "S",
        time: "1:10 PM",
        text: "Remembered Amma's tip — squeezed lemon over palak dal and added 1 bowl curd for extra strength!",
        chip: "🍲 Iron + Protein",
        reactions: { "❤️": 14, "👏 Wah!": 9 },
        likedByMe: false
      }
    ]
  },
  {
    id: "budget30",
    name: "Ghar Ka Khana Studio",
    badge: "Community · Students & Homes",
    desc: "Budget homemade protein meals, hostel hacks & guilt-free Indian desserts.",
    posts: [
      {
        id: "b1",
        author: "Karthik",
        ageTag: "21 · Hostel",
        avatar: "K",
        time: "1:40 PM",
        text: "Soya keema bowl cost literally ₹28 in my hostel kettle setup and kept me full till 7 PM!",
        chip: "🍲 ₹28 · 28g Fuel",
        reactions: { "🔥 Streak!": 18, "💪 Shabash!": 11 },
        likedByMe: false
      },
      {
        id: "b2",
        author: "Priya",
        ageTag: "26 · Bangalore",
        avatar: "P",
        time: "5:15 PM",
        text: "Swapped evening cream biscuits for masala makhana + chana with chai. Zero bloating!",
        chip: "🍿 Evening Chai Swap",
        reactions: { "👏 Wah!": 15, "❤️": 7 },
        likedByMe: false
      }
    ]
  },
  {
    id: "youthgym",
    name: "Day-1 Youth Strength",
    badge: "Community · 18–34",
    desc: "Beginner form checks, dumbbell swaps & consistency without toxic gym pressure.",
    posts: [
      {
        id: "y1",
        author: "Aarav",
        ageTag: "23 · Dumbbells",
        avatar: "A",
        time: "6:20 PM",
        text: "Gym bench was crowded so tapped 'Swap Move' and did incline push-ups + floor press. Still hit full session!",
        chip: "💪 4/4 Moves Done",
        reactions: { "💪 Shabash!": 9, "🔥 Streak!": 6 },
        likedByMe: false
      }
    ]
  }
];

export const COMMUNITY_PEOPLE = [
  { id: "amma", name: "Amma (Lakshmi)", handle: "@amma_54", avatar: "L", city: "Hyderabad", ageTag: "54 · 50+ Strong", bio: "Morning walks & calcium-rich ghar ka khana 🙏" },
  { id: "nanna", name: "Nanna (Ramesh)", handle: "@nanna_walks", avatar: "N", city: "Hyderabad", ageTag: "58 · Walk Club", bio: "6,500 daily steps & knee-safe strength" },
  { id: "ananya", name: "Ananya", handle: "@ananya_glow", avatar: "A", city: "Hyderabad", ageTag: "24 · Desserts", bio: "₹25 healthy desserts & cycle-synced meals ✨" },
  { id: "murthy", name: "Murthy Uncle", handle: "@murthy_61", avatar: "M", city: "Vizag", ageTag: "61 · Evergreen", bio: "Never too late to stay strong & mobile" },
  { id: "priya", name: "Priya", handle: "@priya_eats", avatar: "P", city: "Bangalore", ageTag: "26 · ₹30 Swaps", bio: "Easy office tiffin & hair-friendly food" },
  { id: "karthik", name: "Karthik", handle: "@karthik_hostel", avatar: "K", city: "Pune", ageTag: "21 · Hostel", bio: "Kettle soya bowls & Day-1 dumbbells 💪" },
  { id: "suma", name: "Suma Aunty", handle: "@suma_pune", avatar: "S", city: "Pune", ageTag: "55 · Ghar Food", bio: "Iron & calcium recipes for families" },
  { id: "aarav", name: "Aarav", handle: "@aarav_fit", avatar: "A", city: "Delhi", ageTag: "23 · Youth Gym", bio: "Beginner strength & hostel swaps" },
  { id: "sneha", name: "Sneha", handle: "@sneha_yoga", avatar: "S", city: "Chennai", ageTag: "28 · Mind & Hair", bio: "Morning stretches & dryfruit ladoos" },
  { id: "vikram", name: "Vikram", handle: "@vikram_52", avatar: "V", city: "Mumbai", ageTag: "52 · Walk Club", bio: "7,000 steps & knee-safe strength" }
];

export const STARTER_STORIES = [
  {
    id: "st1",
    authorId: "amma",
    authorName: "Amma",
    avatar: "L",
    streak: "14-Day Streak",
    time: "1h ago",
    emoji: "🚶‍♀️",
    bg: "linear-gradient(155deg, #e4efe8 0%, #c6e0cf 100%)",
    caption: "Finished 25 min park walk before 7 AM! Knees feeling super light today.",
    imageUrl: null
  },
  {
    id: "st2",
    authorId: "ananya",
    authorName: "Ananya",
    avatar: "A",
    streak: "9-Day Streak",
    time: "2h ago",
    emoji: "🍫",
    bg: "linear-gradient(155deg, #f6e7da 0%, #ead0b8 100%)",
    caption: "90-sec Ragi Cocoa Mug Cake for just ₹24! Best period craving rescue ever.",
    imageUrl: null
  },
  {
    id: "st3",
    authorId: "murthy",
    authorName: "Murthy",
    avatar: "M",
    streak: "21-Day Streak",
    time: "4h ago",
    emoji: "🥛",
    bg: "linear-gradient(155deg, #eeeaff 0%, #d8d0fb 100%)",
    caption: "Chair sit-to-stands + warm ragi malt after walk. 61 and feeling 45!",
    imageUrl: null
  },
  {
    id: "st4",
    authorId: "karthik",
    authorName: "Karthik",
    avatar: "K",
    streak: "6-Day Streak",
    time: "5h ago",
    emoji: "🍲",
    bg: "linear-gradient(155deg, #fcecc8 0%, #f4d695 100%)",
    caption: "₹28 Soya Keema Matar in hostel! Zero expensive protein tubs needed.",
    imageUrl: null
  }
];

export const STARTER_FEED_POSTS = [
  {
    id: "fp1",
    authorId: "ananya",
    authorName: "Ananya",
    handle: "@ananya_glow",
    avatar: "A",
    badge: "₹24 Sweet Fix",
    time: "45m ago",
    emoji: "🍫",
    bg: "linear-gradient(135deg, #f3e4d7 0%, #e7ccb5 100%)",
    imageUrl: null,
    caption: "Pre-period sweet cravings hit hard today — made the 90-second Ragi Cocoa Mug Cake instead of ordering cake. Warm, fudgy & zero guilt!",
    likes: 18,
    liked: false,
    saved: false,
    comments: [
      { author: "Amma", text: "Save one mug for me tonight too!" },
      { author: "Priya", text: "Literally my favorite 5 PM fix 😍" }
    ]
  },
  {
    id: "fp2",
    authorId: "murthy",
    authorName: "Murthy Uncle",
    handle: "@murthy_61",
    avatar: "M",
    badge: "🚶 5,800 Steps",
    time: "3h ago",
    emoji: "🌳",
    bg: "linear-gradient(135deg, #e1f0e5 0%, #bfdcca 100%)",
    imageUrl: null,
    caption: "Morning walk crew in Vizag! Adding 2 rounds of wall push-ups and chair stands after walking really helps leg strength after 55.",
    likes: 31,
    liked: true,
    saved: false,
    comments: [
      { author: "Nanna", text: "Shabash Murthy ji! Doing mine at 6:30 PM today." }
    ]
  },
  {
    id: "fp3",
    authorId: "karthik",
    authorName: "Karthik",
    handle: "@karthik_hostel",
    avatar: "K",
    badge: "🍲 ₹28 High Protein",
    time: "5h ago",
    emoji: "🍲",
    bg: "linear-gradient(135deg, #f7eedc 0%, #e5d4b3 100%)",
    imageUrl: null,
    caption: "Hostel dinner sorted in 15 mins: Soya Keema Matar + 2 phulkas. 28g strength fuel for ₹28!",
    likes: 24,
    liked: false,
    saved: true,
    comments: []
  }
];

export const STARTER_COMMUNITIES = [
  {
    id: "comm_hair",
    name: "Hair Growth & Biotin Kitchen",
    badge: "Community · 1.8k Members",
    desc: "Dryfruit ladoos, amla shots, iron-protein combos & zero-crash-diet hair recovery.",
    posts: [
      {
        id: "ch1",
        author: "Dr. Meera (Nutrition)",
        ageTag: "Hair & Food Coach",
        avatar: "M",
        time: "9:30 AM",
        text: "Reminder: Hair fall after weight loss usually happens when protein drops too low! Pair 1 Dryfruit Seed Ladoo with a protein-rich breakfast.",
        chip: "🌿 Hair Tip",
        reactions: { "❤️": 28, "👏 Wah!": 19 }
      }
    ]
  },
  {
    id: "comm_weight",
    name: "Ghar-Ka-Khana Fat Loss",
    badge: "Community · 3.2k Members",
    desc: "Steady, dietitian-guided Indian meal swaps — lose fat without losing hair or energy.",
    posts: [
      {
        id: "cw1",
        author: "Riya",
        ageTag: "29 · Lost 4kg in 9 wks",
        avatar: "R",
        time: "1:15 PM",
        text: "Swapped 1 extra roti for 1 extra katori dal + cucumber salad at lunch. Energy stayed high all afternoon!",
        chip: "🍲 Steady Pace",
        reactions: { "💪 Shabash!": 22, "🔥 Streak!": 15 }
      }
    ]
  },
  {
    id: "comm_menopause",
    name: "Menopause & 50+ Strong Women",
    badge: "Women 45+ · Safe Space",
    desc: "Bone density, joint-safe strength, cooling snacks & sleep support for moms and aunties.",
    posts: [
      {
        id: "cm1",
        author: "Padma Aunty",
        ageTag: "56 · Chennai",
        avatar: "P",
        time: "8:00 AM",
        text: "Ragi dosa + curd + 15 min gentle wall push-ups & chair stands. Joint stiffness is half of what it used to be!",
        chip: "🦴 Bone & Strength",
        reactions: { "🙏 Wah!": 31, "❤️": 24 }
      }
    ]
  }
];

export const DIETITIAN_PLANS = {
  lean: {
    title: "Lean / Fast-Metabolism Recomp Plan",
    pace: "Steady 0.25–0.35 kg/week · Zero Crash Cuts",
    why: "Your build burns energy quickly. Aggressive cutting shrinks muscle and triggers hair shedding — so we keep carbs steady around workouts and raise daily protein gently.",
    schedule: [
      { slot: "7:30 AM Wake-Up", meal: "Warm water + 4 soaked almonds + 2 walnuts" },
      { slot: "8:45 AM Breakfast", meal: "2 Stuffed Paneer Besan Chillas OR Poha + 2 Boiled Eggs" },
      { slot: "1:15 PM Lunch", meal: "2 Phulkas + 1 bowl Rajma/Dal + 100g Curd + Kachumber" },
      { slot: "5:00 PM Chai Fix", meal: "Chai + 1 Dryfruit Hair Ladoo (₹32) or Masala Makhana" },
      { slot: "8:00 PM Dinner", meal: "Soya Keema Bowl / Grilled Chicken + 1 Roti + 10m walk" }
    ],
    phases: [
      { week: "Weeks 1–2", focus: "Lock 3 balanced home meals + 1 protein anchor at breakfast." },
      { week: "Weeks 3–4", focus: "Add 3×/week progressive strength moves + 8,000 daily steps." },
      { week: "Weeks 5–8", focus: "Track waist/energy & photos rather than daily scale fluctuations." }
    ]
  },
  athletic: {
    title: "Athletic Fat-Loss & Muscle Tone Plan",
    pace: "Clean 0.4–0.5 kg/week · High Satiety",
    why: "Balanced builds respond fast to consistent protein + fiber + evening carb control. We trim hidden cooking oil while keeping full Indian flavor.",
    schedule: [
      { slot: "7:30 AM Wake-Up", meal: "Amla Curry-Leaf Shot + 5 soaked almonds" },
      { slot: "9:00 AM Breakfast", meal: "Masala Egg Bhurji Jowar Wrap OR Paneer Chilla" },
      { slot: "1:30 PM Lunch", meal: "1.5 Phulkas + Thick Dal + Sabzi + 150g Curd" },
      { slot: "5:00 PM Craving Slot", meal: "Sprouts Kachumber or Ragi Mug Cake" },
      { slot: "8:00 PM Dinner", meal: "Palak Sesame Paneer / Tandoori Chicken + Soup + 10m walk" }
    ],
    phases: [
      { week: "Weeks 1–2", focus: "Cut liquid/biscuit calories; swap to Masala Makhana & Chana." },
      { week: "Weeks 3–4", focus: "Hit 75%+ protein goal daily so fat drops while strength rises." },
      { week: "Weeks 5–8", focus: "Keep 1 weekly family treat meal guilt-free using weekly rhythm." }
    ]
  },
  endomorph: {
    title: "Belly-Fat & Insulin-Smart Recomp Plan",
    pace: "Gentle 0.4–0.6 kg/week · Anti-Craving Rhythm",
    why: "Many South Asian body types store stubborn belly fat when refined carbs spike insulin. Doubling fiber + protein and walking 10 mins after meals melts waist inches steadily.",
    schedule: [
      { slot: "7:30 AM Wake-Up", meal: "Jeera / Methi warm water + 4 soaked almonds" },
      { slot: "9:00 AM Breakfast", meal: "2 Moong/Besan Chillas with Paneer OR 2 Eggs + Veggies" },
      { slot: "1:00 PM Lunch", meal: "Start with Cucumber Salad first -> 1.5 Phulkas + Dal + Sabzi" },
      { slot: "5:00 PM Chai Swap", meal: "No-sugar Chai + Roasted Chana & Makhana" },
      { slot: "7:45 PM Early Dinner", meal: "Soya Keema / Palak Paneer + 10–15 min post-dinner walk" }
    ],
    phases: [
      { week: "Weeks 1–2", focus: "Eat salad/veg first before rice/roti + 10-min after-dinner walk." },
      { week: "Weeks 3–4", focus: "Use ₹22–₹26 homemade dessert swaps for sweet cravings." },
      { week: "Weeks 5–8", focus: "Protect sleep (7h+) so stress cortisol doesn't stall fat loss." }
    ]
  },
  senior50: {
    title: "50+ & Menopause Lean Strength Plan",
    pace: "Gentle 0.25–0.35 kg/week · Muscle & Bone First",
    why: "After 50 (and post-menopause), crash dieting causes rapid muscle and bone loss. Your plan keeps every meal rich in protein, calcium, and joint-friendly energy.",
    schedule: [
      { slot: "7:00 AM Morning", meal: "Warm water + 4 soaked almonds + 1 tsp soaked chia/flax" },
      { slot: "8:30 AM Breakfast", meal: "Ragi Dosa + Sambhar + Curd OR Oats Upma + Egg Whites" },
      { slot: "1:00 PM Lunch", meal: "2 Phulkas + Palak Dal + 150g Curd + Lemon squeeze" },
      { slot: "4:30 PM Chai Time", meal: "1 Dryfruit Seed Ladoo (₹32) or Roasted Makhana" },
      { slot: "7:30 PM Light Dinner", meal: "Moong Khichdi with Paneer/Veggies + 10 min slow walk" }
    ],
    phases: [
      { week: "Weeks 1–2", focus: "Anchor calcium + protein at breakfast; never skip meals." },
      { week: "Weeks 3–4", focus: "Chair sit-to-stands & wall push-ups 3×/week + 5,500 steps." },
      { week: "Weeks 5–8", focus: "Track stairs ease, sleep depth & daily medicine consistency." }
    ]
  }
};

export const STARTER_MEDS = {
  youth: [
    { id: "med1", name: "Vitamin D3 / Omega-3", time: "After Breakfast", taken: false },
    { id: "med2", name: "5 Soaked Almonds + Seeds", time: "Morning", taken: true }
  ],
  senior: [
    { id: "smed1", name: "Calcium + Vitamin D3", time: "After Breakfast", taken: true },
    { id: "smed2", name: "Vitamin B12 / Multivitamin", time: "After Lunch", taken: false },
    { id: "smed3", name: "Daily Prescription / BP Check", time: "Evening", taken: false }
  ]
};
