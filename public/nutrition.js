// nutrition.js

// ===== DATA =====

const trimesterData = {
  1: {
    focus: '🌱 Focus: Folic Acid, managing nausea, and light easy-to-digest foods.',
    eat: [
      { icon: '🥬', cat: 'Greens', title: 'Leafy Vegetables', items: ['Spinach', 'Broccoli', 'Kale', 'Methi (fenugreek)'] },
      { icon: '🍊', cat: 'Fruits', title: 'Citrus & Mild Fruits', items: ['Oranges, lemon', 'Banana', 'Apple', 'Pomegranate'] },
      { icon: '🌾', cat: 'Grains', title: 'Light Whole Grains', items: ['Dry toast', 'Oats', 'Whole wheat crackers', 'Khichdi'] },
      { icon: '🥜', cat: 'Protein', title: 'Nuts & Legumes', items: ['Soaked almonds', 'Lentils (dal)', 'Chickpeas', 'Sunflower seeds'] },
      { icon: '🫚', cat: 'Fluids', title: 'Soothing Drinks', items: ['Ginger tea (nausea relief)', 'Coconut water', 'Warm water + lemon', 'Buttermilk'] },
      { icon: '🧀', cat: 'Dairy', title: 'Light Dairy', items: ['Milk (warm)', 'Curd / yogurt', 'Paneer (small portions)'] },
    ],
    avoid: [
      { icon: '🍟', cat: 'Fried Food', title: 'Oily & Deep Fried', why: 'Worsens nausea and slows digestion' },
      { icon: '🌶️', cat: 'Spicy', title: 'Very Spicy Foods', why: 'Triggers heartburn and irritates stomach' },
      { icon: '🥩', cat: 'Raw Meat', title: 'Raw / Undercooked Meat', why: 'Risk of listeria and salmonella infections' },
      { icon: '🥛', cat: 'Unpasteurized', title: 'Raw Milk / Soft Cheeses', why: 'Harmful bacteria like listeria can harm fetus' },
      { icon: '☕', cat: 'Caffeine', title: 'Excess Caffeine', why: 'Limit to under 200mg/day; energy drinks strictly off' },
      { icon: '🚭', cat: 'Harmful', title: 'Alcohol & Smoking', why: 'No safe level — linked to birth defects' },
    ],
    meals: [
      { time: '6:30 AM', food: 'Warm water + 5–6 soaked almonds', why: 'Kickstarts metabolism, easy on empty stomach' },
      { time: '8:00 AM', food: 'Dry toast + ginger tea', why: 'Combats morning nausea gently' },
      { time: '10:30 AM', food: 'Oats porridge + banana', why: 'Folic acid, fiber, and sustained energy' },
      { time: '1:00 PM',  food: 'Roti + dal + light sabzi', why: 'Balanced iron and protein mid-day' },
      { time: '3:30 PM',  food: 'Coconut water + nuts', why: 'Electrolytes and healthy fats' },
      { time: '6:00 PM',  food: 'Fruits + small cup of curd', why: 'Vitamins and probiotics' },
      { time: '8:00 PM',  food: 'Khichdi or light soup', why: 'Easy to digest, prevents bloating at night' },
      { time: '10:00 PM', food: 'Warm milk', why: 'Calcium and helps sleep' },
    ]
  },
  2: {
    focus: '🌿 Focus: Iron + Calcium for bones and blood, protein for baby\'s growth, +300–350 extra calories/day.',
    eat: [
      { icon: '🥛', cat: 'Dairy', title: 'Calcium-Rich Dairy', items: ['Milk (1–2 glasses/day)', 'Curd / yogurt', 'Paneer', 'Pasteurized cheese'] },
      { icon: '🥚', cat: 'Protein', title: 'High Protein Foods', items: ['Eggs (fully cooked)', 'Chicken (lean)', 'Fish (low mercury)', 'Soya, tofu'] },
      { icon: '🫘', cat: 'Legumes', title: 'Pulses & Legumes', items: ['Dal (all types)', 'Rajma / kidney beans', 'Chickpeas (chole)', 'Moong sprouts'] },
      { icon: '🥬', cat: 'Iron Rich', title: 'Iron-Rich Greens', items: ['Spinach, palak', 'Beetroot', 'Dates + figs', 'Methi leaves'] },
      { icon: '🌾', cat: 'Grains', title: 'Whole Grains', items: ['Brown rice', 'Whole wheat roti', 'Oats', 'Bajra, jowar, ragi'] },
      { icon: '🍌', cat: 'Fruits', title: 'Nutrient Fruits', items: ['Banana (potassium)', 'Orange (iron absorption)', 'Watermelon', 'Papaya (ripe, limited)'] },
    ],
    avoid: [
      { icon: '🍬', cat: 'Sugar', title: 'Excess Sugar & Sweets', why: 'Raises gestational diabetes risk significantly' },
      { icon: '🐟', cat: 'Mercury', title: 'High-Mercury Fish', why: 'Shark, swordfish, king mackerel — toxic to baby\'s brain' },
      { icon: '🥡', cat: 'Processed', title: 'Packaged / Processed Food', why: 'High sodium, preservatives, low nutrition' },
      { icon: '🧀', cat: 'Unpasteurized', title: 'Soft Unpasteurized Cheeses', why: 'Brie, camembert, blue cheese — listeria risk' },
      { icon: '🏪', cat: 'Street Food', title: 'Street / Outside Food', why: 'Hygiene risk — food poisoning in 2nd trimester is serious' },
      { icon: '🍺', cat: 'Alcohol', title: 'Any Alcohol', why: 'Linked to fetal alcohol syndrome — zero is safe' },
    ],
    meals: [
      { time: '6:30 AM', food: 'Warm water + soaked almonds + walnuts', why: 'Omega-3 and healthy fats for brain development' },
      { time: '8:00 AM', food: 'Milk + paratha / oats with nuts', why: 'Calcium + energy to start the day right' },
      { time: '10:30 AM', food: 'Seasonal fruit + coconut water', why: 'Vitamins, fiber, and electrolytes' },
      { time: '1:00 PM',  food: '2 rotis + dal + paneer sabzi + curd', why: 'Iron, protein, calcium — the full trifecta' },
      { time: '3:30 PM',  food: 'Sprouts chaat or whole wheat sandwich', why: 'Protein snack to keep energy stable' },
      { time: '6:00 PM',  food: 'Buttermilk + small fruit', why: 'Probiotics, hydration, digestion aid' },
      { time: '8:00 PM',  food: 'Rice + mixed veggies + egg/chicken/dal', why: 'Balanced dinner with good protein' },
      { time: '10:00 PM', food: 'Warm turmeric milk', why: 'Anti-inflammatory + calcium for sleep' },
    ]
  },
  3: {
    focus: '🌸 Focus: Energy + fiber, preventing constipation and acidity, supporting baby\'s final weight gain.',
    eat: [
      { icon: '🌾', cat: 'Fiber', title: 'High-Fiber Foods', items: ['Oats, bran', 'Fruits (apple, pear, prune)', 'Flaxseeds, chia', 'All vegetables'] },
      { icon: '🥚', cat: 'Protein', title: 'Complete Proteins', items: ['Eggs', 'Chicken (not fried)', 'Dal + rice combo', 'Paneer, soya'] },
      { icon: '🥛', cat: 'Calcium', title: 'Strong Bone Foods', items: ['Milk', 'Sesame seeds (til)', 'Ragi (finger millet)', 'Curd'] },
      { icon: '🥜', cat: 'Healthy Fats', title: 'Brain-Boosting Fats', items: ['Walnuts', 'Almonds', 'Ghee (1 tsp)', 'Avocado'] },
      { icon: '🍵', cat: 'Liquids', title: 'Hydrating Foods', items: ['Soups (vegetable / lentil)', 'Smoothies', 'Coconut water', 'Warm herbal tea'] },
      { icon: '🍇', cat: 'Fruits', title: 'Energy Fruits', items: ['Dates (2–3/day for labor prep)', 'Banana', 'Watermelon', 'Grapes'] },
    ],
    avoid: [
      { icon: '🥩', cat: 'Heavy Meals', title: 'Large, Heavy Portions', why: 'Causes severe heartburn and pressure in 3rd trimester' },
      { icon: '🍟', cat: 'Fried', title: 'Deep Fried Foods', why: 'Hard to digest, worsens acid reflux' },
      { icon: '🧂', cat: 'Salt', title: 'Excess Salt', why: 'Leads to water retention (edema) and high blood pressure' },
      { icon: '🥤', cat: 'Carbonated', title: 'Fizzy / Carbonated Drinks', why: 'Causes bloating and gas — very uncomfortable now' },
      { icon: '☕', cat: 'Caffeine', title: 'Caffeine (strictly under 200mg)', why: 'Can reduce birth weight, disturb baby\'s sleep patterns' },
      { icon: '🛌', cat: 'Habits', title: 'Lying Down Right After Eating', why: 'Severe acidity and heartburn — wait 30–45 mins' },
    ],
    meals: [
      { time: '6:30 AM', food: 'Warm water + dates (2–3) + almonds', why: 'Dates help prepare cervix, almonds give energy' },
      { time: '8:00 AM', food: 'Oats porridge + milk + fruits', why: 'High fiber, calcium — prevents constipation' },
      { time: '10:30 AM', food: 'Nuts + seasonal fruit', why: 'Healthy fats and natural sugars for energy' },
      { time: '1:00 PM',  food: 'Roti + dal + sabzi + curd + salad', why: 'Complete balanced meal for afternoon' },
      { time: '3:30 PM',  food: 'Smoothie or vegetable soup', why: 'Light, easy to digest, hydrating' },
      { time: '6:00 PM',  food: 'Sprouts or light snack', why: 'Keep energy up without heaviness' },
      { time: '8:00 PM',  food: 'Khichdi / light rice + vegetables', why: 'Easy dinner, no pressure on stomach' },
      { time: '10:00 PM', food: 'Warm milk', why: 'Calms down for sleep, good calcium dose' },
    ]
  }
};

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
function renderEatGrid(trimNum) {
  const d = trimesterData[trimNum];
  const grid = document.getElementById('eatGrid');
  const focus = document.getElementById('panelFocus');

  focus.innerHTML = `<strong>🔑 Key Focus for Trimester ${trimNum}:</strong>&nbsp; ${d.focus}`;

  grid.innerHTML = d.eat.map(item => `
    <div class="eat-card">
      <span class="eat-card-icon">${item.icon}</span>
      <span class="eat-card-cat">${item.cat}</span>
      <h4>${item.title}</h4>
      <ul>${item.items.map(i => `<li>${i}</li>`).join('')}</ul>
    </div>
  `).join('');
}

function renderAvoidGrid(trimNum) {
  const d = trimesterData[trimNum];
  const grid = document.getElementById('avoidGrid');
  grid.innerHTML = d.avoid.map(item => `
    <div class="avoid-card">
      <span class="avoid-card-icon">${item.icon}</span>
      <span class="avoid-card-cat">${item.cat}</span>
      <h4>${item.title}</h4>
      <p>${item.why}</p>
    </div>
  `).join('');
}

function renderMealPlan(trimNum) {
  const d = trimesterData[trimNum];
  const wrap = document.getElementById('mealPlanWrap');
  wrap.innerHTML = d.meals.map(m => `
    <div class="meal-row">
      <span class="meal-row-time">${m.time}</span>
      <div class="meal-row-dot"></div>
      <div class="meal-row-text">
        <div class="meal-row-food">${m.food}</div>
        <div class="meal-row-why">${m.why}</div>
      </div>
    </div>
  `).join('');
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

    renderEatGrid(trimNum);
    renderAvoidGrid(trimNum);
    renderMealPlan(trimNum);

    // Reset to eat tab
    document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.ptab-content').forEach(c => c.classList.remove('active'));
    document.querySelector('.ptab[data-ptab="eat"]').classList.add('active');
    document.getElementById('ptab-eat').classList.add('active');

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
