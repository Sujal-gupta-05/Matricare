const exercises = {
  'cat-cow': {
    title: 'Cat-Cow Stretch',
    img: 'https://theyogahub.ie/wp-content/uploads/2017/09/Cat-Cow-Pose-768x768.jpg',
    desc: 'A flowing spinal movement that gently massages the spine and relieves tension. Safe throughout all trimesters.',
    steps: [
      'Start on hands and knees with wrists under shoulders and knees under hips.',
      'Inhale slowly — let your belly drop toward the floor, lift your head and tailbone (Cow).',
      'Exhale slowly — round your spine toward the ceiling, tuck chin and tailbone (Cat).',
      'Flow between both positions for 8–10 slow breath cycles.',
      'Move gently — never force the arch or curl.'
    ]
  },
  'breathing': {
    title: 'Deep Breathing',
    img: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=700&q=80',
    desc: 'Diaphragmatic breathing to calm the nervous system, reduce nausea, and improve oxygen supply to baby.',
    steps: [
      'Sit comfortably cross-legged or in a chair with spine tall.',
      'Place one hand on chest, one on your belly.',
      'Inhale through your nose for 4 counts, letting belly rise first.',
      'Hold gently for 2 counts.',
      'Exhale slowly through your mouth for 6 counts.',
      'Repeat for 10 minutes, focusing only on your breath.'
    ]
  },
  'mountain': {
    title: 'Mountain Pose',
    img: 'https://images.unsplash.com/photo-1593811167562-9cef47bfc4d7?w=700&q=80',
    desc: 'The foundation of all standing poses — builds body awareness and counteracts poor posture from pregnancy weight.',
    steps: [
      'Stand with feet hip-width apart, toes pointing forward.',
      'Distribute weight evenly across both feet.',
      'Lengthen your spine, tuck tailbone slightly, relax shoulders down.',
      'Arms hang naturally at sides, palms facing forward.',
      'Breathe deeply, hold for 5–8 breaths.',
      'Use a wall for support if needed.'
    ]
  },
  'sidestretch': {
    title: 'Side Stretch',
    img: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=700&q=80',
    desc: 'Opens the side body and creates space in the ribcage — especially helpful as the uterus expands.',
    steps: [
      'Stand hip-width apart or sit tall in a chair.',
      'Raise your right arm overhead, palm facing in.',
      'Exhale and gently lean to the left, keeping hips square.',
      'Hold for 3–4 breaths, feeling the stretch along your right side.',
      'Return to centre on an inhale.',
      'Repeat on the other side. Do 2–3 rounds each.'
    ]
  },
  'neckrolls': {
    title: 'Neck Rolls',
    img: 'https://images.unsplash.com/photo-1588286840104-8957b019727f?w=700&q=80',
    desc: 'Relieves accumulated tension in the neck and shoulders — common in early pregnancy due to fatigue and posture changes.',
    steps: [
      'Sit tall with shoulders relaxed and down.',
      'Drop your right ear toward your right shoulder and breathe.',
      'Slowly roll your chin down toward your chest.',
      'Continue to the left, left ear toward left shoulder.',
      'Reverse direction — move slowly and avoid full backward neck circles.',
      'Do 3–4 gentle rolls in each direction.'
    ]
  },
  'balance': {
    title: 'Standing Balance',
    img: 'https://images.unsplash.com/photo-1552196563-55cd4e45efb3?w=700&q=80',
    desc: 'Improves proprioception and strengthens stabilising muscles as your centre of gravity shifts with a growing belly.',
    steps: [
      'Stand near a wall or chair for support.',
      'Shift your weight onto your right foot, rooting through all four corners.',
      'Slowly lift your left foot a few inches from the floor.',
      'Hold for 5 breaths, keeping core gently engaged.',
      'Lower and repeat on the other side.',
      'Always keep one hand available near a support surface.'
    ]
  },
  'butterfly': {
    title: 'Butterfly Pose',
    img: 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?w=700&q=80',
    desc: 'Opens the inner thighs and hips to create space in the pelvic region — wonderful preparation for the weeks ahead.',
    steps: [
      'Sit on the floor with your spine tall — use a folded blanket under hips if needed.',
      'Bring the soles of your feet together, letting knees fall out to sides.',
      'Hold your feet with both hands, sitting upright.',
      'Gently flap your knees like wings, 10–15 times.',
      'Then hold still, breathing into your inner thighs for 5–8 breaths.',
      'Never push knees down — let gravity do the work.'
    ]
  },
  'childs': {
    title: "Child's Pose",
    img: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=700&q=80',
    desc: 'A deeply restorative posture — modified for the second trimester by widening the knees to accommodate your belly.',
    steps: [
      'Kneel on the floor, then open knees wide apart.',
      'Bring your big toes together and sit back toward your heels.',
      'Walk hands forward, lowering chest toward the floor.',
      'Rest your forehead on the mat or a folded blanket.',
      'Breathe deeply into your back body for 5–10 breaths.',
      'To come out, walk hands back and rise slowly.'
    ]
  },
  'pelvictiits': {
    title: 'Pelvic Tilts',
    img: 'https://images.unsplash.com/photo-1518611012118-f9f2f1e0c5d7?w=700&q=80',
    desc: 'Gently mobilises the lower back and strengthens the deep core muscles to ease back pain as belly grows.',
    steps: [
      'Lie on your back with knees bent, feet flat on the floor.',
      'Breathe in to prepare.',
      'Exhale and gently flatten your lower back against the floor (posterior tilt).',
      'Inhale and return to neutral — a small natural curve remains.',
      'Repeat 10–12 times, moving slowly and with breath.',
      'After 20 weeks, do this against a wall while standing instead.'
    ]
  },
  'walking': {
    title: 'Prenatal Walking',
    img: 'https://images.unsplash.com/photo-1473091534298-04dcbce3278c?w=700&q=80',
    desc: 'One of the best exercises in pregnancy — improves cardiovascular health, mood, and stamina with minimal joint impact.',
    steps: [
      'Wear supportive footwear with good arch support.',
      'Start at a comfortable pace where you can hold a conversation.',
      'Keep posture tall — avoid leaning forward.',
      'Swing arms naturally to maintain balance.',
      'Walk on even surfaces and avoid uneven terrain.',
      'Aim for 15–20 minutes daily; rest if you feel breathless or have discomfort.'
    ]
  },
  'legraises': {
    title: 'Supported Leg Raises',
    img: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=700&q=80',
    desc: 'Strengthens the legs and improves venous circulation to reduce ankle and foot swelling common in the second trimester.',
    steps: [
      'Lie on your left side with a pillow supporting your head.',
      'Keep your bottom leg slightly bent for stability.',
      'Slowly raise the top leg to hip height, foot flexed.',
      'Hold for 2 seconds, then lower slowly.',
      'Do 10–12 reps, then switch sides.',
      'Breathe steadily throughout — do not hold your breath.'
    ]
  },
  'wallsquats': {
    title: 'Wall Squats',
    img: 'https://images.unsplash.com/photo-1593811167562-9cef47bfc4d7?w=700&q=80',
    desc: 'Builds leg and glute strength while the wall provides full back support — safe and effective for the second trimester.',
    steps: [
      'Stand with your back against a smooth wall, feet hip-width apart.',
      'Walk feet 18 inches away from the wall.',
      'Inhale and slowly slide down until thighs are parallel to the floor.',
      'Hold for 3–5 breaths, keeping weight in your heels.',
      'Exhale and press through your heels to rise.',
      'Do 8–10 reps. Stop if you feel any pelvic discomfort.'
    ]
  },
  'meditation': {
    title: 'Guided Meditation',
    img: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=700&q=80',
    desc: 'Mindfulness meditation reduces cortisol levels, eases birth anxiety, and creates a peaceful connection with your baby.',
    steps: [
      'Find a comfortable seated position with back supported.',
      'Close your eyes and take 3 deep cleansing breaths.',
      'Scan your body from head to toe, releasing tension with each exhale.',
      'Place hands on your belly and visualise sending warmth and love to your baby.',
      'Breathe naturally, returning attention to your breath when mind wanders.',
      'Sit for 8–10 minutes; open eyes slowly and take a moment before moving.'
    ]
  },
  'squat': {
    title: 'Squat Hold',
    img: 'https://images.unsplash.com/photo-1599447421416-3414500d18a5?w=700&q=80',
    desc: 'A powerful labour preparation pose that opens the pelvis, strengthens the legs, and trains the body position used in birth.',
    steps: [
      'Stand facing a chair or countertop for support.',
      'Feet slightly wider than hip-width, toes turned out 30–45°.',
      'Holding support, slowly lower into a deep squat position.',
      'Keep chest lifted and spine long — do not round forward.',
      'Hold for 5–10 slow breaths, feeling the pelvis open.',
      'Press through heels to rise. Do 3–5 holds.'
    ]
  },
  'chair': {
    title: 'Chair Pose',
    img: 'https://images.unsplash.com/photo-1552196563-55cd4e45efb3?w=700&q=80',
    desc: 'Builds functional strength in thighs and glutes that will support your body through the final weeks of pregnancy.',
    steps: [
      'Stand with feet hip-width apart, facing a wall for balance if needed.',
      'Raise arms to shoulder height or place hands on hips.',
      'Bend knees and lower hips as if sitting into an invisible chair.',
      'Keep chest lifted, weight in heels, knees tracking over toes.',
      'Hold for 3–5 breaths, then rise slowly.',
      'Do 5–8 reps. Modify depth as belly grows.'
    ]
  },
  'labourbreathing': {
    title: 'Labour Breathing',
    img: 'https://images.unsplash.com/photo-1474418397713-7ede21d49118?w=700&q=80',
    desc: 'Practising these breathing rhythms now means they will feel natural and automatic during contractions on the day.',
    steps: [
      'Sit or lie in a comfortable position.',
      'Practice slow breathing: inhale for 4 counts, exhale for 6–8 counts.',
      'Try "surge breathing" for contractions: deep inhale, long slow exhale.',
      'During the "peak" of a practice contraction, breathe in shallow "hee-hee-hoo" rhythm.',
      'Between contractions, return to slow, deep recovery breaths.',
      'Practice each pattern for 2 minutes with 1 minute rest between.'
    ]
  },
  'kegel': {
    title: 'Pelvic Floor (Kegel)',
    img: 'https://images.unsplash.com/photo-1518611012118-f9f2f1e0c5d7?w=700&q=80',
    desc: 'Strengthens the muscles that support the uterus, bladder, and bowel — vital for birth and postpartum recovery.',
    steps: [
      'Find the muscles: imagine stopping the flow of urine mid-stream.',
      'Do not hold your breath or tighten abdomen, buttocks, or thighs.',
      'Tighten the pelvic floor muscles and hold for 3–5 seconds.',
      'Relax fully for 5 seconds — the release is as important as the contraction.',
      'Repeat 10–15 times per set.',
      'Aim for 3 sets daily. Can be done sitting, standing, or lying down.'
    ]
  },
  'fullstretch': {
    title: 'Full Body Stretch',
    img: 'https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=700&q=80',
    desc: 'A gentle head-to-toe release to wind down before bed — reduces leg cramps, back tension, and promotes deeper sleep.',
    steps: [
      'Lie on your left side with a pillow between your knees and one under your head.',
      'Gently stretch your top arm overhead and reach through fingertips.',
      'Simultaneously flex your top foot, stretching calf and hamstring.',
      'Hold for 3 breaths, then relax.',
      'Roll shoulders back slowly, then draw each knee gently toward chest.',
      'Finish with 5 minutes of still, restful breathing.'
    ]
  }
};

function showSection(id, btn) {
  document.querySelectorAll('.section-panel').forEach(p => {
    p.classList.remove('active');
    p.style.display = 'none';
  });
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  const panel = document.getElementById(id);
  panel.style.display = 'block';
  requestAnimationFrame(() => panel.classList.add('active'));
  btn.classList.add('active');
}

function openModal(key) {
  const ex = exercises[key];
  if (!ex) return;
  document.getElementById('modal-img').src = ex.img;
  document.getElementById('modal-title').textContent = ex.title;
  document.getElementById('modal-desc').textContent = ex.desc;
  const list = document.getElementById('modal-steps');
  list.innerHTML = ex.steps.map((s, i) =>
    `<li><span class="step-num">${i+1}</span>${s}</li>`
  ).join('');
  document.getElementById('modalOverlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  document.body.style.overflow = '';
}

function closeModalOnOverlay(e) {
  if (e.target === document.getElementById('modalOverlay')) closeModal();
}

document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });