// nutrition.js
// Trimester content compiled from ACOG, CDC and FDA guidance (see Verified Sources on the page).

// ===== DATA =====

const trimesterData = {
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
const foodsToAvoid = [
  {
    "icon": "🍺",
    "cat": "Alcohol",
    "foods": "All beer, wine, spirits, mixed drinks",
    "why": "No safe amount — causes Fetal Alcohol Spectrum Disorders"
  },
  {
    "icon": "🧀",
    "cat": "Dairy",
    "foods": "Unpasteurized milk, brie, camembert, feta, blue cheese, queso fresco (unless pasteurized)",
    "why": "Risk of Listeria infection"
  },
  {
    "icon": "🥩",
    "cat": "Meat, Poultry & Eggs",
    "foods": "Raw or undercooked meat, poultry, eggs; refrigerated deli meat/pâté unless steaming hot",
    "why": "Listeria, Salmonella, Toxoplasma risk"
  },
  {
    "icon": "🍣",
    "cat": "Seafood",
    "foods": "Sushi, raw oysters/clams, ceviche, high-mercury fish (shark, swordfish, king mackerel, tilefish)",
    "why": "Parasites, bacteria, and mercury harm fetal nervous system"
  },
  {
    "icon": "🥬",
    "cat": "Produce",
    "foods": "Raw sprouts (alfalfa, clover, mung bean), unwashed fruits/vegetables",
    "why": "Bacterial contamination (Salmonella, E. coli)"
  },
  {
    "icon": "🧃",
    "cat": "Juice",
    "foods": "Unpasteurized (raw) juice or cider",
    "why": "Risk of E. coli and Salmonella"
  },
  {
    "icon": "☕",
    "cat": "Caffeine",
    "foods": "More than 200 mg/day (~1 cup of coffee)",
    "why": "Crosses placenta; fetus cannot metabolize it efficiently"
  },
  {
    "icon": "🏪",
    "cat": "Street Food",
    "foods": "Anything unrefrigerated, raw, or of uncertain hygiene/sourcing",
    "why": "Elevated foodborne illness risk during pregnancy"
  }
];

const cravingData = {
  sweet: {
    reason: 'Your body may be low on blood sugar or magnesium.',
    good: [
      { emoji: '🍫', name: 'Dark chocolate (70%+)', tip: '1–2 squares — antioxidants & magnesium' },
      { emoji: '🍇', name: 'Fresh fruits', tip: 'Grapes, banana, mango — natural sweetness' },
      { emoji: '🍯', name: 'Yogurt with honey', tip: 'Protein + probiotics + sweetness combo' },
      { emoji: '🫘', name: 'Dates (2–3)', tip: 'Iron-rich, natural energy boost' },
    ],
    avoid: [
      { emoji: '🍰', name: 'Cakes & pastries', tip: 'Refined sugar spikes gestational diabetes risk' },
      { emoji: '🍬', name: 'Candies & sweets', tip: 'Empty calories, no nutrition' },
    ]
  },
  salty: {
    reason: 'Could signal sodium imbalance, or you\'re just dehydrated.',
    good: [
      { emoji: '🍿', name: 'Roasted makhana', tip: 'Lightly salted — calcium-rich, low fat' },
      { emoji: '🥜', name: 'Lightly salted nuts', tip: 'Almonds or peanuts — healthy fats + sodium' },
      { emoji: '🥒', name: 'Cucumber with chaat masala', tip: 'Hydrating + satisfies salty craving' },
      { emoji: '🧀', name: 'Homemade popcorn', tip: 'Whole grain, fiber-rich snack' },
    ],
    avoid: [
      { emoji: '🍟', name: 'Chips & namkeen', tip: 'Excess sodium causes dangerous water retention' },
      { emoji: '🥡', name: 'Instant noodles', tip: 'Ultra-processed, high sodium, zero nutrition' },
    ]
  },
  cold: {
    reason: 'Very common in 2nd trimester — body temperature rises and seeks relief.',
    good: [
      { emoji: '🫐', name: 'Frozen fruit bites', tip: 'Freeze grapes or berries — delicious & nutritious' },
      { emoji: '🥛', name: 'Yogurt smoothie', tip: 'Blend curd + banana + honey — cool & creamy' },
      { emoji: '🍋', name: 'Chilled nimbu pani', tip: 'No sugar, rock salt — hydrating & vitamin C' },
      { emoji: '🥥', name: 'Cold coconut water', tip: 'Best electrolyte drink for pregnancy' },
    ],
    avoid: [
      { emoji: '🍦', name: 'Ice cream (excess)', tip: 'Too much sugar + cold can cause throat issues' },
      { emoji: '🧊', name: 'Eating ice directly', tip: 'Can signal iron deficiency (pica) — check with doctor' },
    ]
  },
  junk: {
    reason: 'Comfort-seeking — often emotional or hormonal.',
    good: [
      { emoji: '🍕', name: 'Homemade whole wheat pizza', tip: 'Baked, control the toppings — much healthier' },
      { emoji: '🍟', name: 'Air-fried potato fries', tip: '90% less oil, same crunch, safe for baby' },
      { emoji: '🌯', name: 'Whole wheat wrap / frankie', tip: 'Stuffed with veggies and paneer' },
      { emoji: '🧆', name: 'Baked samosa or cutlet', tip: 'Homemade versions — satisfying & safe' },
    ],
    avoid: [
      { emoji: '🍔', name: 'Fast food burgers', tip: 'High sodium, trans fat, food safety risk' },
      { emoji: '🥤', name: 'Soft drinks & cola', tip: 'Sugar + caffeine + zero nutrition — avoid completely' },
    ]
  },
  sour: {
    reason: 'Extremely common in 1st trimester — linked to nausea and rising HCG hormone.',
    good: [
      { emoji: '🍋', name: 'Lime / lemon water', tip: 'Vitamin C + curbs nausea effectively' },
      { emoji: '🫐', name: 'Amla (Indian gooseberry)', tip: 'Highest natural Vitamin C source' },
      { emoji: '🥒', name: 'Raw mango chutney (homemade)', tip: 'In moderation — vitamin C, safe if fresh' },
      { emoji: '🍓', name: 'Tamarind (small amount)', tip: 'Rich in iron, magnesium — 1 tsp is fine' },
    ],
    avoid: [
      { emoji: '🧃', name: 'Packaged sour candies', tip: 'Full of artificial acids and sugar' },
      { emoji: '🥫', name: 'Pickles (excess)', title: 'Very high sodium — swelling and BP risk' },
    ]
  },
  spicy: {
    reason: 'Hormone-driven craving — but the stomach is extra sensitive now.',
    good: [
      { emoji: '🫚', name: 'Mildly spiced home food', tip: 'Ginger, jeera, ajwain — actually helps digestion' },
      { emoji: '🍲', name: 'Dal tadka (light)', tip: 'Spiced with healthy whole spices, safe' },
      { emoji: '🌿', name: 'Green chutney (homemade)', tip: 'Coriander + mint — fresh and mild spice' },
      { emoji: '🥘', name: 'Light curry with veggies', tip: 'Home-cooked is always safe — avoid excess chilli' },
    ],
    avoid: [
      { emoji: '🌶️', name: 'Very spicy chilli food', tip: 'Severe heartburn and acidity — especially 3rd trimester' },
      { emoji: '🏪', name: 'Spicy street food', tip: 'Hygiene risk + too much oil and chilli' },
    ]
  },
  meat: {
    reason: 'Your body likely needs protein or iron — both critical for baby.',
    good: [
      { emoji: '🍳', name: 'Boiled / scrambled eggs', tip: 'Most bioavailable protein — have 1–2 daily' },
      { emoji: '🍗', name: 'Grilled chicken (lean)', tip: 'High protein, low fat — excellent for 2nd trimester' },
      { emoji: '🫘', name: 'Dal + rice combo', tip: 'Complete plant protein — great veg alternative' },
      { emoji: '🥦', name: 'Soya chunks curry', tip: 'Best plant-based meat substitute, very high protein' },
    ],
    avoid: [
      { emoji: '🥩', name: 'Raw or rare meat', tip: 'Serious listeria and toxoplasma risk to fetus' },
      { emoji: '🌭', name: 'Processed meats (salami, hot dogs)', tip: 'Nitrates + sodium — avoid throughout pregnancy' },
    ]
  },
  crunchy: {
    reason: 'Texture craving — often a sign your body wants more fiber.',
    good: [
      { emoji: '🥕', name: 'Raw carrot / cucumber sticks', tip: 'Fiber, beta-carotene, satisfying crunch' },
      { emoji: '🍿', name: 'Roasted makhana or chana', tip: 'High protein, low fat, calcium-rich' },
      { emoji: '🌰', name: 'Mixed nuts', tip: 'Almonds, walnuts — healthy fats + crunch' },
      { emoji: '🫘', name: 'Roasted chickpeas', tip: 'Iron + protein + fiber — perfect crunchy snack' },
    ],
    avoid: [
      { emoji: '🍪', name: 'Cookies & biscuits (maida)', tip: 'Refined flour, sugar, trans fat — low nutrition' },
      { emoji: '🍟', name: 'Fried chips', tip: 'Excess salt and oil — not worth the crunch' },
    ]
  }
};

// ===== HELPERS =====
function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const ordinal = { 1: '1st', 2: '2nd', 3: '3rd' };

function renderOverview(n) {
  const d = trimesterData[n];
  document.getElementById('ptab-overview').innerHTML = `
    <div class="panel-focus">
      <strong>🔑 Primary nutritional focus — ${ordinal[n]} trimester:</strong>&nbsp; ${esc(d.focus)}
    </div>
    <div class="nut-stat-grid">
      <div class="nut-stat">
        <span class="nut-stat-icon">🔥</span>
        <span class="nut-stat-label">Extra Calories / Day</span>
        <span class="nut-stat-value">${esc(d.calories)}</span>
      </div>
      <div class="nut-stat">
        <span class="nut-stat-icon">⚖️</span>
        <span class="nut-stat-label">Weight Gain Guide</span>
        <span class="nut-stat-value">${esc(d.weight)}</span>
      </div>
    </div>`;
}

function renderListWithNote(id, icon, listCat, listTitle, items, noteLabel, note) {
  document.getElementById(id).innerHTML = `
    <div class="eat-grid two-col">
      <div class="eat-card">
        <span class="eat-card-icon">${icon}</span>
        <span class="eat-card-cat">${esc(listCat)}</span>
        <h4>${esc(listTitle)}</h4>
        <ul>${items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      </div>
      <div class="note-card">
        <span class="note-label">${esc(noteLabel)}</span>
        <p>${esc(note)}</p>
      </div>
    </div>`;
}

function renderGuidance(id, icon, heading, n, text) {
  document.getElementById(id).innerHTML = `
    <div class="guide-card">
      <div class="guide-card-head">
        <span class="guide-card-icon">${icon}</span>
        <div>
          <span class="guide-card-cat">${ordinal[n]} Trimester</span>
          <h4>${esc(heading)}</h4>
        </div>
      </div>
      <p>${esc(text)}</p>
    </div>`;
}

function renderAvoid() {
  document.getElementById('ptab-avoid').innerHTML = `
    <p class="avoid-intro">These foods should be avoided in <strong>all trimesters</strong>.</p>
    <div class="avoid-grid">
      ${foodsToAvoid
        .map(
          (a) => `
        <div class="avoid-card">
          <span class="avoid-card-icon">${a.icon}</span>
          <span class="avoid-card-cat">${esc(a.cat)}</span>
          <h4>${esc(a.foods)}</h4>
          <p><strong>Why:</strong> ${esc(a.why)}</p>
        </div>`
        )
        .join('')}
    </div>`;
}

function renderTrimester(n) {
  const d = trimesterData[n];
  document.getElementById('panelTrimTitle').innerHTML =
    `<strong>${ordinal[n]} Trimester</strong> <span>· Weeks ${esc(d.weeks)}</span>`;
  renderOverview(n);
  renderListWithNote('ptab-produce', '🥗', 'Recommended', 'Fruits & Vegetables', d.produce.items, 'Why', d.produce.why);
  renderListWithNote('ptab-protein', '🥩', 'Sources', 'Protein, Dairy & Fish', d.protein.items, 'Notes', d.protein.note);
  renderGuidance('ptab-street', '🍟', 'Fast Food / Street Food Guidance', n, d.street);
  renderGuidance('ptab-sweets', '🍬', 'Sweet / Sugary Food Guidance', n, d.sweets);
  renderAvoid();
}

// ===== TRIMESTER CARDS =====
const trimCards = document.querySelectorAll('.trim-card');
const detailSection = document.getElementById('detailSection');
const backBtn = document.getElementById('backBtn');
let activeTrim = null;

trimCards.forEach(card => {
  card.addEventListener('click', function () {
    const trimNum = parseInt(this.dataset.trim);
    activeTrim = trimNum;

    trimCards.forEach(c => c.classList.remove('active'));
    this.classList.add('active');

    renderTrimester(trimNum);

    // Reset to the first tab
    document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.ptab-content').forEach(c => c.classList.remove('active'));
    document.querySelector('.ptab[data-ptab="overview"]').classList.add('active');
    document.getElementById('ptab-overview').classList.add('active');

    detailSection.classList.add('open');

    setTimeout(() => {
      detailSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  });
});

backBtn.addEventListener('click', () => {
  detailSection.classList.remove('open');
  trimCards.forEach(c => c.classList.remove('active'));
  activeTrim = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ===== PANEL TABS =====
document.querySelectorAll('.ptab').forEach(btn => {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.ptab-content').forEach(c => c.classList.remove('active'));
    this.classList.add('active');
    document.getElementById('ptab-' + this.dataset.ptab).classList.add('active');
  });
});

// ===== CRAVING DRAWER =====
const cravingFab     = document.getElementById('cravingFab');
const cravingDrawer  = document.getElementById('cravingDrawer');
const cravingOverlay = document.getElementById('cravingOverlay');
const drawerClose    = document.getElementById('drawerClose');
const cravingResult  = document.getElementById('cravingResult');

function openDrawer() {
  cravingDrawer.classList.add('open');
  cravingOverlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  cravingDrawer.classList.remove('open');
  cravingOverlay.classList.remove('show');
  document.body.style.overflow = '';
}

cravingFab.addEventListener('click', openDrawer);
drawerClose.addEventListener('click', closeDrawer);
cravingOverlay.addEventListener('click', closeDrawer);

// Chips
const chips = document.querySelectorAll('.chip');

chips.forEach(chip => {
  chip.addEventListener('click', function () {
    chips.forEach(c => c.classList.remove('selected'));
    this.classList.add('selected');
    const key = this.dataset.craving;
    const data = cravingData[key];

    cravingResult.classList.remove('show');
    void cravingResult.offsetWidth;

    cravingResult.innerHTML = `
      <div class="craving-result-inner">
        <div class="cr-section good">
          <h4>✅ Eat These Instead</h4>
          <div class="cr-reason">${data.reason}</div>
          <div class="cr-items">
            ${data.good.map(g => `
              <div class="cr-item good">
                <span class="cr-item-emoji">${g.emoji}</span>
                <div class="cr-item-text">
                  <strong>${g.name}</strong>
                  <span>${g.tip}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="cr-section caution">
          <h4>⚠️ Avoid These</h4>
          <div class="cr-reason">The unhealthy versions of this craving to skip.</div>
          <div class="cr-items">
            ${data.avoid.map(a => `
              <div class="cr-item bad">
                <span class="cr-item-emoji">${a.emoji}</span>
                <div class="cr-item-text">
                  <strong>${a.name}</strong>
                  <span>${a.tip}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    cravingResult.classList.add('show');
  });
});