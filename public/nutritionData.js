// Trimester content compiled from ACOG, CDC and FDA guidance (see Verified Sources on the page).

export const trimesterData = {
  "1": {
    "weeks": "1–12",
    "calories": "None needed",
    "weight": "1–5 lbs total (or none)",
    "focus": "Folic acid, managing nausea, food safety",
    "produce": {
      "items": [
        "Citrus fruits",
        "Spinach",
        "Broccoli",
        "Tomatoes",
        "Peppers"
      ],
      "why": "Vitamin C, folate, supports early fetal development"
    },
    "protein": {
      "items": [
        "Lentils",
        "Kidney beans",
        "Pumpkin seeds",
        "Lean cooked meat"
      ],
      "note": "Avoid raw/undercooked meat, fish, eggs"
    },
    "street": "Best minimized. Nausea already increases vulnerability; avoid anything undercooked, unrefrigerated, or of uncertain hygiene.",
    "sweets": "Limit caffeine to under 200 mg/day. Prefer fruit-based sweetness over processed sugar."
  },
  "2": {
    "weeks": "13–27",
    "calories": "+340 kcal/day",
    "weight": "~0.5–1 lb/week (healthy BMI)",
    "focus": "Iron, protein, calcium",
    "produce": {
      "items": [
        "Leafy greens (spinach, kale)",
        "Beans",
        "Peas",
        "Citrus"
      ],
      "why": "Iron and folate for increased blood volume"
    },
    "protein": {
      "items": [
        "Lean meat",
        "Poultry",
        "Cooked seafood",
        "Eggs",
        "Milk",
        "Yogurt",
        "Cottage cheese",
        "Nuts",
        "Soy"
      ],
      "note": "~71g protein/day needed in 2nd & 3rd trimester; 8–12 oz low-mercury fish/week"
    },
    "street": "Occasional fully-cooked, hot food is generally acceptable. Avoid raw chutneys, cut fruit left unrefrigerated, roadside juices, and unpasteurized items.",
    "sweets": "Moderate added sugar; excess intake is linked to unhealthy gestational weight gain."
  },
  "3": {
    "weeks": "28–40",
    "calories": "+450 kcal/day",
    "weight": "~0.5–1 lb/week (healthy BMI)",
    "focus": "Calcium, Vitamin D, DHA/Omega-3",
    "produce": {
      "items": [
        "Leafy greens",
        "Citrus",
        "Berries",
        "Fortified vegetables"
      ],
      "why": "Supports continued iron/calcium needs, fiber for digestion"
    },
    "protein": {
      "items": [
        "Salmon",
        "Walnuts",
        "Fortified eggs",
        "Milk",
        "Yogurt",
        "Pasteurized cheese"
      ],
      "note": "Focus on DHA and calcium (~30g calcium needed for fetal bones, mostly in 3rd trimester)"
    },
    "street": "Keep portions small and infrequent — heavy, greasy, or spicy food can worsen heartburn/bloating. Same hygiene cautions apply (Listeria risk is elevated throughout pregnancy).",
    "sweets": "Keep added sugar moderate — linked to higher gestational diabetes risk. Choose fruit, dates, or yogurt-based sweets over processed sweets."
  }
};

// Applies in every trimester
export const foodsToAvoid = [
  {
    "cat": "Alcohol",
    "foods": "All beer, wine, spirits, mixed drinks",
    "why": "No safe amount — causes Fetal Alcohol Spectrum Disorders"
  },
  {
    "cat": "Dairy",
    "foods": "Unpasteurized milk, brie, camembert, feta, blue cheese, queso fresco (unless pasteurized)",
    "why": "Risk of Listeria infection"
  },
  {
    "cat": "Meat, Poultry & Eggs",
    "foods": "Raw or undercooked meat, poultry, eggs; refrigerated deli meat/pâté unless steaming hot",
    "why": "Listeria, Salmonella, Toxoplasma risk"
  },
  {
    "cat": "Seafood",
    "foods": "Sushi, raw oysters/clams, ceviche, high-mercury fish (shark, swordfish, king mackerel, tilefish)",
    "why": "Parasites, bacteria, and mercury harm fetal nervous system"
  },
  {
    "cat": "Produce",
    "foods": "Raw sprouts (alfalfa, clover, mung bean), unwashed fruits/vegetables",
    "why": "Bacterial contamination (Salmonella, E. coli)"
  },
  {
    "cat": "Juice",
    "foods": "Unpasteurized (raw) juice or cider",
    "why": "Risk of E. coli and Salmonella"
  },
  {
    "cat": "Caffeine",
    "foods": "More than 200 mg/day (~1 cup of coffee)",
    "why": "Crosses placenta; fetus cannot metabolize it efficiently"
  },
  {
    "cat": "Street Food",
    "foods": "Anything unrefrigerated, raw, or of uncertain hygiene/sourcing",
    "why": "Elevated foodborne illness risk during pregnancy"
  }
];

export const cravingData = {
  sweet: {
    reason: 'Your body may be low on blood sugar or magnesium.',
    good: [
      { name: 'Dark chocolate (70%+)', tip: '1–2 squares — antioxidants & magnesium' },
      { name: 'Fresh fruits', tip: 'Grapes, banana, mango — natural sweetness' },
      { name: 'Yogurt with honey', tip: 'Protein + probiotics + sweetness combo' },
      { name: 'Dates (2–3)', tip: 'Iron-rich, natural energy boost' },
    ],
    avoid: [
      { name: 'Cakes & pastries', tip: 'Refined sugar spikes gestational diabetes risk' },
      { name: 'Candies & sweets', tip: 'Empty calories, no nutrition' },
    ]
  },
  salty: {
    reason: 'Could signal sodium imbalance, or you\'re just dehydrated.',
    good: [
      { name: 'Roasted makhana', tip: 'Lightly salted — calcium-rich, low fat' },
      { name: 'Lightly salted nuts', tip: 'Almonds or peanuts — healthy fats + sodium' },
      { name: 'Cucumber with chaat masala', tip: 'Hydrating + satisfies salty craving' },
      { name: 'Homemade popcorn', tip: 'Whole grain, fiber-rich snack' },
    ],
    avoid: [
      { name: 'Chips & namkeen', tip: 'Excess sodium causes dangerous water retention' },
      { name: 'Instant noodles', tip: 'Ultra-processed, high sodium, zero nutrition' },
    ]
  },
  cold: {
    reason: 'Very common in 2nd trimester — body temperature rises and seeks relief.',
    good: [
      { name: 'Frozen fruit bites', tip: 'Freeze grapes or berries — delicious & nutritious' },
      { name: 'Yogurt smoothie', tip: 'Blend curd + banana + honey — cool & creamy' },
      { name: 'Chilled nimbu pani', tip: 'No sugar, rock salt — hydrating & vitamin C' },
      { name: 'Cold coconut water', tip: 'Best electrolyte drink for pregnancy' },
    ],
    avoid: [
      { name: 'Ice cream (excess)', tip: 'Too much sugar + cold can cause throat issues' },
      { name: 'Eating ice directly', tip: 'Can signal iron deficiency (pica) — check with doctor' },
    ]
  },
  junk: {
    reason: 'Comfort-seeking — often emotional or hormonal.',
    good: [
      { name: 'Homemade whole wheat pizza', tip: 'Baked, control the toppings — much healthier' },
      { name: 'Air-fried potato fries', tip: '90% less oil, same crunch, safe for baby' },
      { name: 'Whole wheat wrap / frankie', tip: 'Stuffed with veggies and paneer' },
      { name: 'Baked samosa or cutlet', tip: 'Homemade versions — satisfying & safe' },
    ],
    avoid: [
      { name: 'Fast food burgers', tip: 'High sodium, trans fat, food safety risk' },
      { name: 'Soft drinks & cola', tip: 'Sugar + caffeine + zero nutrition — avoid completely' },
    ]
  },
  sour: {
    reason: 'Extremely common in 1st trimester — linked to nausea and rising HCG hormone.',
    good: [
      { name: 'Lime / lemon water', tip: 'Vitamin C + curbs nausea effectively' },
      { name: 'Amla (Indian gooseberry)', tip: 'Highest natural Vitamin C source' },
      { name: 'Raw mango chutney (homemade)', tip: 'In moderation — vitamin C, safe if fresh' },
      { name: 'Tamarind (small amount)', tip: 'Rich in iron, magnesium — 1 tsp is fine' },
    ],
    avoid: [
      { name: 'Packaged sour candies', tip: 'Full of artificial acids and sugar' },
      { name: 'Pickles (excess)', title: 'Very high sodium — swelling and BP risk' },
    ]
  },
  spicy: {
    reason: 'Hormone-driven craving — but the stomach is extra sensitive now.',
    good: [
      { name: 'Mildly spiced home food', tip: 'Ginger, jeera, ajwain — actually helps digestion' },
      { name: 'Dal tadka (light)', tip: 'Spiced with healthy whole spices, safe' },
      { name: 'Green chutney (homemade)', tip: 'Coriander + mint — fresh and mild spice' },
      { name: 'Light curry with veggies', tip: 'Home-cooked is always safe — avoid excess chilli' },
    ],
    avoid: [
      { name: 'Very spicy chilli food', tip: 'Severe heartburn and acidity — especially 3rd trimester' },
      { name: 'Spicy street food', tip: 'Hygiene risk + too much oil and chilli' },
    ]
  },
  meat: {
    reason: 'Your body likely needs protein or iron — both critical for baby.',
    good: [
      { name: 'Boiled / scrambled eggs', tip: 'Most bioavailable protein — have 1–2 daily' },
      { name: 'Grilled chicken (lean)', tip: 'High protein, low fat — excellent for 2nd trimester' },
      { name: 'Dal + rice combo', tip: 'Complete plant protein — great veg alternative' },
      { name: 'Soya chunks curry', tip: 'Best plant-based meat substitute, very high protein' },
    ],
    avoid: [
      { name: 'Raw or rare meat', tip: 'Serious listeria and toxoplasma risk to fetus' },
      { name: 'Processed meats (salami, hot dogs)', tip: 'Nitrates + sodium — avoid throughout pregnancy' },
    ]
  },
  crunchy: {
    reason: 'Texture craving — often a sign your body wants more fiber.',
    good: [
      { name: 'Raw carrot / cucumber sticks', tip: 'Fiber, beta-carotene, satisfying crunch' },
      { name: 'Roasted makhana or chana', tip: 'High protein, low fat, calcium-rich' },
      { name: 'Mixed nuts', tip: 'Almonds, walnuts — healthy fats + crunch' },
      { name: 'Roasted chickpeas', tip: 'Iron + protein + fiber — perfect crunchy snack' },
    ],
    avoid: [
      { name: 'Cookies & biscuits (maida)', tip: 'Refined flour, sugar, trans fat — low nutrition' },
      { name: 'Fried chips', tip: 'Excess salt and oil — not worth the crunch' },
    ]
  }
};
