/* ============================================================
   Anshul's Pokémon Resume — Game Logic
   ============================================================ */

const SPRITE = id =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const ANI_SPRITE = name =>
  `https://play.pokemonshowdown.com/sprites/ani/${name.toLowerCase()}.gif`;
const ANI_BACK = name =>
  `https://play.pokemonshowdown.com/sprites/ani-back/${name.toLowerCase()}.gif`;

/* ============================================================
   AUDIO — Pokémon cries (Showdown CDN) + synthesized pokéball SFX
   ============================================================ */
const CRY = name =>
  `https://play.pokemonshowdown.com/audio/cries/${name.toLowerCase()}.mp3`;

const Audio_ = {
  ctx: null,
  muted: false,
  cryCache: {},
  ensureCtx() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  playCry(name) {
    if (this.muted) return;
    let a = this.cryCache[name];
    if (!a) {
      a = new Audio(CRY(name));
      a.volume = 0.55;
      a.crossOrigin = 'anonymous';
      this.cryCache[name] = a;
    }
    try { a.currentTime = 0; a.play().catch(() => {}); } catch (e) {}
  },
  // Synthesized "whoosh" for pokéball throw
  playThrow() {
    if (this.muted) return;
    const ctx = this.ensureCtx(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.4);
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.55);
  },
  // Wiggling "click" sound
  playWiggle() {
    if (this.muted) return;
    const ctx = this.ensureCtx(); if (!ctx) return;
    [0, 0.35, 0.7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(900, ctx.currentTime + t);
      o.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + t + 0.08);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.1);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.15);
    });
  },
  // Capture success — happy ding
  playCapture() {
    if (this.muted) return;
    const ctx = this.ensureCtx(); if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C E G C
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, ctx.currentTime + i * 0.12);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.12);
      g.gain.exponentialRampToValueAtTime(0.2, ctx.currentTime + i * 0.12 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.12 + 0.3);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.12); o.stop(ctx.currentTime + i * 0.12 + 0.35);
    });
  },
  // UI click
  playClick() {
    if (this.muted) return;
    const ctx = this.ensureCtx(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1200, ctx.currentTime);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.06);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.08);
  },
  // Thunder zap for evolution
  playThunder() {
    if (this.muted) return;
    const ctx = this.ensureCtx(); if (!ctx) return;
    const noise = ctx.createBufferSource();
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2);
    noise.buffer = buf;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
    const f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 1200;
    noise.connect(f); f.connect(g); g.connect(ctx.destination);
    noise.start(); noise.stop(ctx.currentTime + 0.6);
  },
  // Fanfare for champion screen
  playFanfare() {
    if (this.muted) return;
    const ctx = this.ensureCtx(); if (!ctx) return;
    const notes = [523, 659, 784, 1046, 880, 1046, 1318];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(f, ctx.currentTime + i * 0.18);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.25);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18); o.stop(ctx.currentTime + i * 0.18 + 0.3);
    });
  },
  toggle() {
    this.muted = !this.muted;
    return this.muted;
  }
};

const ROUTES = [
  {
    id: 1,
    route: "ROUTE 1 — UIUC SCHOLAR'S TOWER (PRESENT)",
    intro: "A legendary MEWTWO materializes from a swirl of psychic energy — Anshul's Master's pursuit!",
    pokemon: { name: "MEWTWO", num: "#150", id: 150, type: "🌀 Psychic", hp: 160, badge: "🎓" },
    theme: { sky: "linear-gradient(180deg, #2c1e5e 0%, #5b3a9e 100%)", ground: "linear-gradient(180deg, #4a2f8b 0%, #2a1a4e 100%)", tint: "rgba(170,140,255,.15)" },
    experience: {
      role: "Master of Computer Science (MCS)",
      company: "University of Illinois Urbana-Champaign (UIUC)",
      meta: "📅 Aug 2026 — Present · Illinois, USA",
      tools: ["Advanced Algorithms", "Distributed Systems", "Machine Learning", "Systems Research"],
      bullets: [
        "Currently pursuing a Master's in Computer Science at the University of Illinois Urbana-Champaign.",
        "Focusing on advanced systems, ML, and distributed computing — building on prior FinTech and conversational-AI engineering experience at American Express."
      ]
    }
  },
  {
    id: 2,
    route: "ROUTE 2 — AMEX SKY CITADEL (PRESENT)",
    intro: "A mythical MEW floats into view — Anshul's current SWE 2 role on Conversational AI!",
    pokemon: { name: "MEW", num: "#151", id: 151, type: "🌸 Psychic", hp: 130, badge: "🎤" },
    theme: { sky: "linear-gradient(180deg, #ffb1d8 0%, #6a82c8 100%)", ground: "linear-gradient(180deg, #4a5a90 0%, #2a3358 100%)", tint: "rgba(255,180,220,.12)" },
    experience: {
      role: "Software Engineer 2 (SWE 2) — Conversational AI",
      company: "American Express",
      meta: "📅 June 2025 — August 2026 · Gurgaon, India",
      tools: ["Java", "SpringBoot", "React.js", "Cache", "Vertex Toolkit"],
      bullets: [
        "Developed a multimodal voice-response platform enabling synchronized over-call voice + in-app visual UI across internet and intranet channels — executing FinTech flows like Payments with enterprise security controls. Drove ~20% increase in self-service rate while handling up to 100,000 calls at 99.9% availability.",
        "Designed and delivered an API orchestration and session-planning framework that supports the parallel voice and web ecosystem."
      ]
    }
  },
  {
    id: 3,
    route: "ROUTE 3 — AMEX VOLCANIC RIDGE",
    intro: "A wild CHARIZARD bursts from the corporate skyline — Anshul's SWE 1 Conversational AI era!",
    pokemon: { name: "CHARIZARD", num: "#006", id: 6, type: "🔥 Fire / Flying", hp: 120, badge: "🔥" },
    theme: { sky: "linear-gradient(180deg, #ff7b29 0%, #c0341a 100%)", ground: "linear-gradient(180deg, #6e2b1a 0%, #3a1408 100%)", tint: "rgba(255,140,40,.18)" },
    experience: {
      role: "Software Engineer 1 (SWE 1) — Conversational AI",
      company: "American Express",
      meta: "📅 July 2023 — June 2025 · Gurgaon, India",
      tools: ["LLM (Gemini)", "RASA", "Flask", "Whisper AI (TTS)", "Microsoft Nuance (STT)"],
      bullets: [
        "Built an LLM-based self-servicing voice-bot engine integrating RASA and OpenAI models — replacing static IVR scripts with dynamic prompts inside Amex's strict regulatory environment.",
        "Fine-tuned intent and entity recognition for enterprise customers using LLMs, increasing match rate by 29% over the classic ML engine.",
        "Led Acquisition Promotions and Card Freeze/Unfreeze microservices + call-flow development globally — supporting 5,000+ calls/month at 99.9% availability, achieving 150% higher call volume than projected, enabling 8K–10K annual call containment and $80K–$100K in yearly savings."
      ]
    }
  },
  {
    id: 4,
    route: "ROUTE 4 — AMEX PSYCHIC LAB",
    intro: "A wild ALAKAZAM appears, surrounded by tweet streams — Anshul's SWE Intern data-science era!",
    pokemon: { name: "ALAKAZAM", num: "#065", id: 65, type: "🔮 Psychic", hp: 100, badge: "💼" },
    theme: { sky: "linear-gradient(180deg, #0a3d4a 0%, #134e6f 100%)", ground: "linear-gradient(180deg, #0d2a36 0%, #06181f 100%)", tint: "rgba(80,220,255,.12)" },
    experience: {
      role: "Software Engineering Intern",
      company: "American Express",
      meta: "📅 2022 · Gurgaon, India",
      tools: ["Python", "Tableau", "SQL", "PyTorch", "TensorFlow", "Pandas", "NumPy", "Scikit-learn", "Matplotlib"],
      bullets: [
        "Built a real-time social media interaction bot using Python + Tweepy to monitor 99.99% of tweets mentioning Amex.",
        "Applied multi-factor classification across 5+ signals — sentiment, virality, bot probability, prior engagement — to automate actions.",
        "Analyzed 50,000+ customer & competitor tweets while prototyping an agent context layer to improve pre-interaction visibility."
      ]
    }
  },
  {
    id: 5,
    route: "ROUTE 5 — PRJ CARE FOUNDATION (NURSE JOY'S CENTER)",
    intro: "Ash meets DOCTOR MAY at the Pokémon Center. She summons a strong BLASTOISE — Anshul's NGO journey!",
    pokemon: { name: "BLASTOISE", num: "#009", id: 9, type: "💧 Water", hp: 95, badge: "💖" },
    theme: { sky: "linear-gradient(180deg, #ffd1a8 0%, #ff9d6e 100%)", ground: "linear-gradient(180deg, #c97a4e 0%, #6e3a20 100%)", tint: "rgba(255,200,160,.15)" },
    experience: {
      role: "Co-Founder",
      company: "PRJ Care Foundation · Self-employed",
      meta: "📅 2017 — Present · New Delhi, India",
      tools: ["NGO Operations", "Crowdfunding", "Partnerships", "Education", "Healthcare Outreach"],
      bullets: [
        "Co-founded and scaled an NGO impacting 500+ underprivileged children across 9+ years — driving 50+ health camps, planting 1000+ trees, earning 15+ recognitions.",
        "Built and launched a crowdfunding platform to diversify funding streams and sustain operations at scale.",
        "Spearheaded education initiatives enabling 100+ children to achieve foundational literacy (English, Hindi, Math) and facilitated 25 first-time school admissions.",
        "Recruited and managed 100 college interns; forged institutional partnerships with Manipal Hospital and DAV Public School."
      ]
    }
  },
  {
    id: 6,
    route: "ROUTE 6 — SEREKO CELADON BOUTIQUE",
    intro: "A wild BULBASAUR emerges from a garden of new launches — Anshul's go-to-market consulting era!",
    pokemon: { name: "BULBASAUR", num: "#001", id: 1, type: "🌿 Grass / Poison", hp: 80, badge: "🎀" },
    theme: { sky: "linear-gradient(180deg, #ffd6e8 0%, #ffb7d5 100%)", ground: "linear-gradient(180deg, #7ed957 0%, #3f8f2a 100%)", tint: "rgba(255,200,225,.2)" },
    experience: {
      role: "Technical Advisor & Business Development Analyst",
      company: "SEREKO Skincare — India's First Psychodermatology Brand",
      meta: "📅 December 2022 — February 2023 · India",
      tools: ["Price Benchmarking", "SEO", "LLM Discovery Strategy", "Marketplace Strategy"],
      bullets: [
        "Conducted price benchmarking across 50+ competitor SKUs and finalized 20+ launch SKUs.",
        "Designed an SEO + LLM-based discovery strategy and evaluated 10+ marketplaces for listing — supporting the pre-launch 0→1 go-to-market setup."
      ]
    }
  },
  {
    id: 7,
    route: "ROUTE 7 — RESEARCH SAFFRON LIBRARY",
    intro: "A gentle CHANSEY appears, cradling stacks of published papers — Anshul's IEEE research!",
    pokemon: { name: "CHANSEY", num: "#113", id: 113, type: "📜 Normal", hp: 70, badge: "📜" },
    theme: { sky: "linear-gradient(180deg, #f5e9c8 0%, #d4b878 100%)", ground: "linear-gradient(180deg, #8a6a3d 0%, #4a361e 100%)", tint: "rgba(220,180,120,.15)" },
    experience: {
      role: "Research Publications (IEEE)",
      company: "IEEE Conferences",
      meta: "📅 May 2023 & August 2024",
      tools: ["Swarm Intelligence", "PSO", "ANN", "Metaheuristics", "ML"],
      bullets: [
        "Credit Scoring using Swarm Intelligence for Feature Selection and PSO-Trained ANN Classification — International Conference on Vision Towards Emerging Trends in Communication and Networking (ViTECoN), May 2023. DOI: 10.1109/ViTECoN58111.2023.10157909",
        "Social Media Interactive Resource Planner for Students (SMIRP) — International Conference on Advance Computing and Innovative Technologies in Engineering (ICACITE), Aug 2024. DOI: 10.1109/ICACITE60783.2024.10616807"
      ]
    }
  },
  {
    id: 8,
    route: "ROUTE 8 — DTU PALLET TOWN (THE ORIGIN)",
    intro: "Where it all began — a wild JIGGLYPUFF appears, full of potential! This is Anshul's bachelor's journey.",
    pokemon: { name: "JIGGLYPUFF", num: "#039", id: 39, type: "🎵 Normal / Fairy", hp: 60, badge: "🎓" },
    theme: { sky: "linear-gradient(180deg, #b6dcff 0%, #6fb1f0 100%)", ground: "linear-gradient(180deg, #58c452 0%, #2e8b3d 100%)", tint: "rgba(180,220,255,.15)" },
    experience: {
      role: "Bachelor of Technology (B.Tech), Computer Science & Engineering — and DTU Research Fellow",
      company: "Delhi Technological University (DTU) — New Delhi, India",
      meta: "📅 August 2019 — May 2023 · New Delhi, India",
      tools: ["Algorithms", "Data Structures", "ML", "Metaheuristic Optimization", "Mathematics"],
      bullets: [
        "🏅 Awarded Department Rank 1 & DTU Merit Scholar in Computer Science (2020–21).",
        "🔬 Research Intern Fellow at DTU (May 2021 — Aug 2021): researched “Fake News Detection Using Machine Learning and Metaheuristic Optimization Techniques,” benchmarking state-of-the-art optimization algorithms and developing a novel hybrid metaheuristic model.",
        "Foundation for everything that followed — 2 IEEE publications, GrowthHack 2024 (Top 5%), and the launch of PRJ Care Foundation."
      ]
    }
  }
];

/* ============================================================
   State + DOM
   ============================================================ */
const state = {
  routeIdx: 0,
  caught: new Set(),
  currentHp: 0,
  capturing: false
};

const $ = id => document.getElementById(id);
const screens = {
  title: $('titleScreen'),
  battle: $('battleScreen'),
  victory: $('victoryScreen'),
  honors: $('honorsScreen')
};

/* ============================================================
   HONORS & ACHIEVEMENTS
   ============================================================ */
/* Multiple résumés — labels derived from filenames. */
const RESUMES = [
  {
    icon: "📄",
    title: "Full Résumé · One-pager + Summary",
    desc: "The full one-page CV with an executive summary up top — best for recruiters skimming quickly.",
    file: "resumes/full-resume-one-pager-with-summary.pdf"
  },
  {
    icon: "📃",
    title: "Full Résumé · One-pager",
    desc: "Clean one-page version without the summary — for ATS / form uploads.",
    file: "resumes/full-resume-one-pager.pdf"
  },
  {
    icon: "📑",
    title: "Full Résumé · Two-pager",
    desc: "Extended two-page version with more detail on every role and project.",
    file: "resumes/full-resume-two-pager.pdf"
  },
  {
    icon: "🏫",
    title: "On-campus Jobs · UIUC",
    desc: "Tailored for UIUC on-campus roles (front-desk, admin, library, etc.).",
    file: "resumes/oncampus-jobs.pdf"
  },
  {
    icon: "🔬",
    title: "Research Assistant (RA) · UIUC",
    desc: "Optimized for UIUC research assistantships — research, publications, and methods up top.",
    file: "resumes/ra-jobs.pdf"
  },
  {
    icon: "👨‍🏫",
    title: "Teaching Assistant (TA) · UIUC",
    desc: "Tailored for UIUC TA roles — coursework, mentoring, and teaching experience emphasized.",
    file: "resumes/ta-jobs.pdf"
  },
  {
    icon: "🚀",
    title: "Startups / Non-tech · UIUC",
    desc: "For startup roles or non-technical opportunities — focuses on NGO founding, GTM, and product work.",
    file: "resumes/startups-non-tech.pdf"
  }
];

/* Honors & Achievements — exact items from Anshul's resume. */
const HONORS = [
  { icon: "🧮", title: "GRE", body: "170/170 Quantitative (96+ percentile) · 155/170 Verbal." },
  { icon: "🗣", title: "IELTS", body: "8.5 band." },
  { icon: "📈", title: "CAT 2025", body: "99.3 percentile among 4 lakh+ applicants." },
  { icon: "💡", title: "GROWTHHACK 2024", body: "Top 5% among 450+ teams in American Express's largest company-wide hackathon." },
  { icon: "📊", title: "CFA LEVEL 1 SCHOLAR", body: "Finance Forward Quiz 2026 winner (Rank 1) — demonstrated equity valuation and financial strategies for cost predictability and P&L analysis on trade orders." },
  { icon: "🥇", title: "DEPARTMENT RANK 1 & DTU MERIT SCHOLAR", body: "Computer Science Department, Delhi Technological University (2020–21)." },
  { icon: "🎯", title: "JEE MAINS", body: "99+ percentile." },
  { icon: "🔬", title: "DELHI GOVERNMENT SCHOLAR", body: "Junior Science Talent Search — Rank 76." },
  { icon: "🧠", title: "SILVERZONE INTERNATIONAL MATHS OLYMPIAD", body: "State Rank — Top 10." }
];

function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

/* ============================================================
   Init
   ============================================================ */
function init() {
  $('totalCount').textContent = ROUTES.length;
  renderBadgeStrip();
  renderTitleDecor();
  $('startBtn').addEventListener('click', () => { Audio_.playClick(); startAdventure(); });
  $('throwBallBtn').addEventListener('click', throwPokeball);
  $('inspectBtn').addEventListener('click', () => { Audio_.playClick(); inspectPokemon(); });
  $('closeModal').addEventListener('click', () => { Audio_.playClick(); $('modal').classList.add('hidden'); });
  $('nextRouteBtn').addEventListener('click', () => { Audio_.playClick(); nextRoute(); });
  $('pokedexBtn').addEventListener('click', () => { Audio_.playClick(); openPokedex(); });
  $('closePokedex').addEventListener('click', () => { Audio_.playClick(); $('pokedexModal').classList.add('hidden'); });
  $('replayBtn').addEventListener('click', () => { Audio_.playClick(); location.reload(); });
  $('toHonorsBtn').addEventListener('click', () => { Audio_.playClick(); showHonors(); });
  $('thunderStoneBtn').addEventListener('click', evolvePikachu);
  $('hallOpenResumes').addEventListener('click', () => { Audio_.playClick(); openResumePicker(); });

  // Sound toggle
  $('muteBtn').addEventListener('click', () => {
    const muted = Audio_.toggle();
    $('muteBtn').textContent = muted ? '🔇' : '🔊';
  });

  // Résumé picker
  $('resumeBtn').addEventListener('click', () => { Audio_.playClick(); openResumePicker(); });
  $('closeResumePicker').addEventListener('click', () => { Audio_.playClick(); $('resumePickerModal').classList.add('hidden'); });

  // Pokédex modal footer — link to the résumé picker (multiple versions).
  const dex = document.querySelector('#pokedexModal .modal-card');
  if (dex && !document.getElementById('dexResumeBar')) {
    const bar = document.createElement('div');
    bar.id = 'dexResumeBar';
    bar.style.cssText = 'padding:14px 18px;border-top:4px solid var(--border);background:#f8f8f8;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;';
    bar.innerHTML = `
      <span style="font-size:18px;color:#333;">📕 ${RESUMES.length} résumés attached — pick the right one for your role.</span>
      <button id="dexOpenResumes" class="pixel-btn small">📄 PICK A RÉSUMÉ</button>
    `;
    dex.appendChild(bar);
    document.getElementById('dexOpenResumes').addEventListener('click', () => {
      Audio_.playClick();
      $('pokedexModal').classList.add('hidden');
      openResumePicker();
    });
  }
}

function openResumePicker() {
  const list = $('resumeList');
  list.innerHTML = RESUMES.map(r => `
    <div class="resume-card">
      <div class="resume-icon">${r.icon}</div>
      <div class="resume-title">${r.title}</div>
      <div class="resume-desc">${r.desc}</div>
      <div class="resume-actions">
        <a class="pixel-btn small" href="${r.file}" target="_blank" rel="noopener">OPEN ↗</a>
        <a class="pixel-btn small ghost" href="${r.file}" download>DOWNLOAD ↓</a>
      </div>
    </div>
  `).join('');
  $('resumePickerModal').classList.remove('hidden');
}

function startAdventure() {
  showScreen('battle');
  loadRoute(0);
}

/* ============================================================
   Route loading + UI
   ============================================================ */
function loadRoute(idx) {
  state.routeIdx = idx;
  const r = ROUTES[idx];
  state.currentHp = r.pokemon.hp;

  $('routeBanner').textContent = r.route;
  $('enemyName').textContent = r.pokemon.name;
  // Animated wild-Pokémon GIF (Showdown). Fallback to PokeAPI artwork on error.
  const enemy = $('enemySprite');
  enemy.src = ANI_SPRITE(r.pokemon.name);
  enemy.onerror = () => { enemy.onerror = null; enemy.src = SPRITE(r.pokemon.id); };
  enemy.classList.remove('captured');

  // Apply per-route battle theme via CSS variables.
  const scene = document.querySelector('.battle-scene');
  if (r.theme) {
    scene.style.setProperty('--scene-sky', r.theme.sky);
    scene.style.setProperty('--scene-ground', r.theme.ground);
    scene.style.setProperty('--scene-tint', r.theme.tint || 'transparent');
  }
  $('enemyHpFill').style.width = '100%';
  $('enemyHpFill').style.background = 'var(--hp-green)';
  $('enemyHpText').textContent = `${r.pokemon.hp}/${r.pokemon.hp}`;
  $('dialogText').textContent = r.intro;
  // Restore the encounter actions (they get replaced after a capture).
  $('dialogActions').innerHTML = `
    <button class="pixel-btn" id="throwBallBtn">🔴 THROW POKÉBALL</button>
    <button class="pixel-btn ghost" id="inspectBtn">👁 INSPECT</button>
  `;
  $('throwBallBtn').addEventListener('click', throwPokeball);
  $('inspectBtn').addEventListener('click', () => { Audio_.playClick(); inspectPokemon(); });
  $('throwBallBtn').disabled = false;
  state.capturing = false;
  // Wild Pokémon cry on appearance
  setTimeout(() => Audio_.playCry(r.pokemon.name), 250);
}

function renderTitleDecor() {
  // Floating pokéballs in background
  const balls = $('floatingBalls');
  if (balls) {
    balls.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('div');
      b.className = 'fball';
      const size = 22 + Math.random() * 26;
      b.style.width = size + 'px';
      b.style.height = size + 'px';
      b.style.left = Math.random() * 95 + '%';
      b.style.animationDuration = (10 + Math.random() * 12) + 's';
      b.style.animationDelay = (-Math.random() * 12) + 's';
      balls.appendChild(b);
    }
  }
  // Team lineup at the bottom of title
  const row = $('lineupRow');
  if (row) {
    row.innerHTML = ROUTES.map(r => `
      <img class="lineup-sprite" src="${SPRITE(r.pokemon.id)}" alt="${r.pokemon.name}" title="${r.pokemon.name} — ${r.experience.role}"/>
    `).join('');
  }
}

function renderBadgeStrip() {
  const strip = $('badgeStrip');
  strip.innerHTML = '';
  ROUTES.forEach(r => {
    const b = document.createElement('span');
    b.className = 'badge';
    b.dataset.id = r.id;
    b.textContent = r.pokemon.badge;
    b.title = r.pokemon.name;
    strip.appendChild(b);
  });
}

function updateBadge(id) {
  const b = document.querySelector(`.badge[data-id="${id}"]`);
  if (b) b.classList.add('earned');
}

/* ============================================================
   Actions
   ============================================================ */
function inspectPokemon() {
  const r = ROUTES[state.routeIdx];
  $('dialogText').textContent = `${r.pokemon.name} — ${r.pokemon.type}. Weaken its HP with a Pokéball to reveal its experience.`;
}

function throwPokeball() {
  if (state.capturing) return;
  state.capturing = true;
  $('throwBallBtn').disabled = true;

  Audio_.ensureCtx();
  Audio_.playThrow();

  const layer = $('ballLayer');
  const ball = document.createElement('div');
  ball.className = 'pokeball thrown';
  layer.appendChild(ball);

  setTimeout(() => animateHpDrain(), 200);

  // After ball lands -> wiggle (with click-click-click sfx)
  setTimeout(() => {
    ball.classList.remove('thrown');
    ball.classList.add('wiggling');
    ball.style.left = '70%';
    ball.style.top = '170px';
    $('dialogText').textContent = "The Pokéball wiggles... 1... 2... 3...";
    Audio_.playWiggle();
  }, 900);

  // After wiggle -> capture flash
  setTimeout(() => {
    ball.classList.remove('wiggling');
    ball.classList.add('burst');
    flashScreen();
    $('enemySprite').classList.add('captured');
    Audio_.playCapture();
  }, 2200);

  // Show modal with experience
  setTimeout(() => {
    ball.remove();
    showCaptureModal();
  }, 2900);
}

function animateHpDrain() {
  const r = ROUTES[state.routeIdx];
  const max = r.pokemon.hp;
  let hp = max;
  const tick = () => {
    hp = Math.max(0, hp - max * 0.12);
    const pct = (hp / max) * 100;
    $('enemyHpFill').style.width = pct + '%';
    $('enemyHpText').textContent = `${Math.round(hp)}/${max}`;
    if (pct < 50 && pct >= 20) $('enemyHpFill').style.background = 'var(--hp-yellow)';
    if (pct < 20) $('enemyHpFill').style.background = 'var(--hp-red)';
    if (hp > 0) setTimeout(tick, 110);
  };
  tick();
}

function flashScreen() {
  const scene = document.querySelector('.battle-scene');
  const f = document.createElement('div');
  f.className = 'flash on';
  scene.appendChild(f);
  setTimeout(() => f.remove(), 700);
}

/* ============================================================
   Capture modal
   ============================================================ */
function showCaptureModal() {
  const r = ROUTES[state.routeIdx];
  state.caught.add(r.id);
  $('caughtCount').textContent = state.caught.size;
  updateBadge(r.id);

  // Replace battle-scene dialog with post-capture actions so closing the
  // modal never strands the player.
  $('dialogText').textContent = `Gotcha! ${r.pokemon.name} was caught — Anshul's "${r.experience.role}" entry is now in the Pokédex.`;
  $('dialogActions').innerHTML = '';
  const continueBtn = document.createElement('button');
  continueBtn.className = 'pixel-btn';
  continueBtn.textContent = state.routeIdx + 1 < ROUTES.length ? '▶ CONTINUE JOURNEY' : '🏆 ENTER VICTORY';
  continueBtn.addEventListener('click', () => { Audio_.playClick(); nextRoute(); });
  const reopenBtn = document.createElement('button');
  reopenBtn.className = 'pixel-btn ghost';
  reopenBtn.textContent = '👁 VIEW DETAILS';
  reopenBtn.addEventListener('click', () => { Audio_.playClick(); $('modal').classList.remove('hidden'); });
  $('dialogActions').appendChild(continueBtn);
  $('dialogActions').appendChild(reopenBtn);

  const body = $('modalBody');
  const tools = r.experience.tools.map(t => `<span class="chip">${t}</span>`).join('');
  const bullets = r.experience.bullets.map(b => `<li>${b}</li>`).join('');

  body.innerHTML = `
    <div class="exp-card">
      <div class="sprite-col">
        <img src="${SPRITE(r.pokemon.id)}" alt="${r.pokemon.name}"/>
        <div class="poke-name">${r.pokemon.num} ${r.pokemon.name}</div>
        <div class="poke-type">${r.pokemon.type}</div>
      </div>
      <div class="exp-details">
        <div class="exp-header">
          <div class="exp-role">${r.experience.role}</div>
          <div class="exp-company">${r.experience.company}</div>
          <div class="exp-meta">${r.experience.meta}</div>
        </div>
        <div class="tool-chips">${tools}</div>
        <ul class="exp-bullets">${bullets}</ul>
      </div>
    </div>
  `;

  $('modal').classList.remove('hidden');
}

function nextRoute() {
  $('modal').classList.add('hidden');
  if (state.routeIdx + 1 < ROUTES.length) {
    loadRoute(state.routeIdx + 1);
  } else {
    showScreen('victory');
    Audio_.playFanfare();
  }
}

/* ============================================================
   Honors / Champion's Hall
   ============================================================ */
function showHonors() {
  showScreen('honors');
  const grid = $('honorsGrid');
  grid.innerHTML = HONORS.map(h => `
    <div class="honor-card">
      <div class="honor-icon">${h.icon}</div>
      <div>
        <span class="honor-title">${h.title}</span>
        ${h.body}
      </div>
    </div>
  `).join('');
  Audio_.playFanfare();
}

function evolvePikachu() {
  const btn = $('thunderStoneBtn');
  if (btn.classList.contains('used')) return;
  btn.classList.add('used');

  Audio_.playThunder();
  Audio_.playCry('pikachu');

  const sprite = $('evoSprite');
  sprite.classList.add('evolving');
  spawnSparkles();

  // Mid-flash: swap sprite
  setTimeout(() => {
    sprite.src = SPRITE(26); // Raichu
    sprite.alt = 'Raichu';
  }, 1200);

  // After evolution complete: play Raichu cry + update label
  setTimeout(() => {
    sprite.classList.remove('evolving');
    $('evoLabel').textContent = '⚡ RAICHU — Anshul has evolved into his next form!';
    Audio_.playCry('raichu');
    Audio_.playFanfare();
  }, 2500);
}

function spawnSparkles() {
  const stage = document.querySelector('.evolution-stage');
  for (let i = 0; i < 24; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 140;
    s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
    s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
    s.style.left = '50%';
    s.style.top = '50%';
    stage.appendChild(s);
    setTimeout(() => s.remove(), 1700);
  }
}

/* ============================================================
   Pokédex
   ============================================================ */
function openPokedex() {
  const grid = $('pokedexGrid');
  grid.innerHTML = ROUTES.map(r => {
    const caught = state.caught.has(r.id);
    return `
      <div class="dex-entry ${caught ? '' : 'locked'}">
        <div class="dex-num">${r.pokemon.num}</div>
        <img src="${SPRITE(r.pokemon.id)}" alt="${r.pokemon.name}"/>
        <div class="dex-name">${caught ? r.pokemon.name : '???'}</div>
      </div>
    `;
  }).join('');
  $('pokedexModal').classList.remove('hidden');
}

/* ============================================================ */
document.addEventListener('DOMContentLoaded', init);
