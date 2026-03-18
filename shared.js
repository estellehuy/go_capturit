/* ── GoCapturit Shared JS ── */

/* ══════════════════════════════════
   MOCK DATABASE
══════════════════════════════════ */
const GC = {

  photographers: [
    { id:1, name:"Sophie Martin", location:"Montreal, QC", initials:"SM", avatarBg:"#dcfce7", avatarFg:"#15803d",
      styles:["Editorial","Minimalist","Natural light"], rating:4.9, reviews:214, hourlyRate:150,
      bio:"Specializes in brand identity and product photography. 6 years with Fortune 500 clients.", available:true,
      portfolioUrl:"#", coverEmoji:"🏙️", experienceYears:6, languages:["English","French"],
      specialties:["Product","Brand","Corporate"], equipment:"Sony A7IV + Prime lenses" },
    { id:2, name:"Lucas Durand", location:"Montreal, QC", initials:"LD", avatarBg:"#eff6ff", avatarFg:"#1d4ed8",
      styles:["Documentary","Candid","Vibrant"], rating:4.8, reviews:187, hourlyRate:120,
      bio:"Event and conference specialist. Known for capturing authentic moments in high-energy environments.", available:true,
      portfolioUrl:"#", coverEmoji:"📸", experienceYears:4, languages:["French","English"],
      specialties:["Events","Conferences","Social"], equipment:"Canon R6 + 24-70mm" },
    { id:3, name:"Aisha Okafor", location:"Montreal, QC", initials:"AO", avatarBg:"#fdf4ff", avatarFg:"#7e22ce",
      styles:["Moody","Editorial","Studio"], rating:4.9, reviews:156, hourlyRate:180,
      bio:"Fine-art-inspired commercial photography. Works with fashion and lifestyle brands.", available:false,
      portfolioUrl:"#", coverEmoji:"🎨", experienceYears:7, languages:["English"],
      specialties:["Fashion","Editorial","Beauty"], equipment:"Hasselblad X2D + Studio flash" },
    { id:4, name:"James Leclerc", location:"Laval, QC", initials:"JL", avatarBg:"#fff7ed", avatarFg:"#c2410c",
      styles:["Studio","Minimalist","Product"], rating:4.7, reviews:98, hourlyRate:100,
      bio:"E-commerce and product photography specialist. Efficient turnaround for online stores.", available:true,
      portfolioUrl:"#", coverEmoji:"🛍️", experienceYears:3, languages:["French","English"],
      specialties:["E-commerce","Product","Food"], equipment:"Nikon Z7 + Macro lenses" },
    { id:5, name:"Nina Kovač", location:"Montreal, QC", initials:"NK", avatarBg:"#fef2f2", avatarFg:"#b91c1c",
      styles:["Natural light","Candid","Documentary"], rating:4.8, reviews:134, hourlyRate:130,
      bio:"Social media content creator with a warm, lifestyle aesthetic. Ideal for restaurants and small businesses.", available:true,
      portfolioUrl:"#", coverEmoji:"☀️", experienceYears:5, languages:["English","Serbian"],
      specialties:["Restaurant","Lifestyle","Social"], equipment:"Sony A7C + 35mm f/1.4" },
    { id:6, name:"Theo Bergmann", location:"Longueuil, QC", initials:"TB", avatarBg:"#f0fdf4", avatarFg:"#15803d",
      styles:["Vibrant","Editorial","Fashion"], rating:4.6, reviews:72, hourlyRate:140,
      bio:"Fashion-forward visual storyteller. Partners with local designers and cultural events.", available:true,
      portfolioUrl:"#", coverEmoji:"✨", experienceYears:4, languages:["French","German"],
      specialties:["Fashion","Culture","Branding"], equipment:"Fujifilm GFX 50S + Telephoto" },
  ],

  /* ── AUTH STORE (localStorage-backed) ── */
  auth: {
    STORAGE_KEY: 'gc_user',

    save(user) { localStorage.setItem(this.STORAGE_KEY, JSON.stringify(user)); },
    load() {
      try { return JSON.parse(localStorage.getItem(this.STORAGE_KEY)); }
      catch { return null; }
    },
    clear() { localStorage.removeItem(this.STORAGE_KEY); },
    isLoggedIn() { return !!this.load(); },
    getUser() { return this.load(); },

    /* Mock sign-up */
    async signUp(email, password, role, name, org) {
      await sleep(800);
      const user = { id: Math.random().toString(36).slice(2), email, role, name, org: org||'', createdAt: Date.now() };
      this.save(user);
      return { ok: true, user };
    },

    /* Mock login - accepts any password for demo */
    async login(email, password) {
      await sleep(600);
      const existing = this.load();
      if (existing && existing.email === email) return { ok: true, user: existing };
      /* demo: create session for any email */
      const role = email.includes('school') || email.includes('.edu') ? 'school' : 'business';
      const user = { id: Math.random().toString(36).slice(2), email, role, name: email.split('@')[0], org: '', createdAt: Date.now() };
      this.save(user);
      return { ok: true, user };
    },

    logout() { this.clear(); window.location.href = 'index.html'; }
  },

  /* ── BOOKING STORE ── */
  bookings: {
    KEY: 'gc_bookings',
    getAll() {
      try { return JSON.parse(localStorage.getItem(this.KEY)) || []; }
      catch { return []; }
    },
    add(booking) {
      const all = this.getAll();
      booking.id = 'bk_' + Math.random().toString(36).slice(2);
      booking.createdAt = Date.now();
      booking.status = 'confirmed';
      all.push(booking);
      localStorage.setItem(this.KEY, JSON.stringify(all));
      return booking;
    }
  },

  /* ── AI MATCHING via Claude API ── */
  ai: {
    async analyzeAndMatch(brandUrl, eventType, budget, styles, brief) {
      const prompt = `You are GoCapturit's AI matching engine. Analyze this business's needs and score our photographer roster.

BUSINESS INPUT:
- Website URL: ${brandUrl || 'Not provided'}
- Event type: ${eventType || 'General'}
- Budget: ${budget}
- Preferred styles: ${styles.length ? styles.join(', ') : 'No preference'}
- Brief: ${brief || 'None provided'}

PHOTOGRAPHER ROSTER:
${GC.photographers.map(p => `ID:${p.id} | ${p.name} | Styles: ${p.styles.join(', ')} | Specialties: ${p.specialties.join(', ')} | $${p.hourlyRate}/h | ${p.experienceYears}yrs exp`).join('\n')}

${brandUrl ? `First, briefly imagine what aesthetic a brand at "${brandUrl}" likely has based on the URL/domain name. Infer their industry, vibe (luxury, casual, tech, food, etc.) and visual style preferences.` : ''}

Return ONLY valid JSON (no markdown) in this exact shape:
{
  "brandAnalysis": "2-3 sentence description of the inferred brand aesthetic and what they likely need",
  "matches": [
    { "photographerId": 1, "score": 94, "rationale": "One compelling sentence why this photographer fits this brand specifically" },
    ...all 6 photographers ranked by score...
  ]
}`;

      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'claude-sonnet-4-20250514',
            max_tokens: 1000,
            messages: [{ role: 'user', content: prompt }]
          })
        });
        const data = await res.json();
        const text = data.content?.find(b => b.type === 'text')?.text || '';
        const clean = text.replace(/```json|```/g, '').trim();
        return JSON.parse(clean);
      } catch(e) {
        /* Fallback: deterministic scoring if API unavailable */
        return GC.ai.fallbackMatch(styles);
      }
    },

    fallbackMatch(styles) {
      const scored = GC.photographers.map(p => {
        const overlap = styles.length ? p.styles.filter(s => styles.includes(s)).length : 0;
        const base = [97,91,88,83,79,74][GC.photographers.indexOf(p)];
        return { photographerId: p.id, score: Math.min(99, base + overlap * 2), rationale: `Strong match based on portfolio style alignment and availability in your area.` };
      });
      scored.sort((a,b) => b.score - a.score);
      return { brandAnalysis: "Based on your preferences, here are your best-matched photographers.", matches: scored };
    }
  },

  /* ── CALENDAR HELPERS ── */
  calendar: {
    /* Generate next 14 available slots */
    getAvailableSlots(photographerId) {
      const slots = [];
      const now = new Date();
      for (let d = 1; d <= 21; d++) {
        const date = new Date(now);
        date.setDate(now.getDate() + d);
        if (date.getDay() === 0) continue; // skip Sundays
        const times = ['09:00','10:00','11:00','14:00','15:00','16:00'];
        // pseudo-random availability based on photographer id
        const available = times.filter((_, i) => ((photographerId + d + i) % 3) !== 0);
        if (available.length) slots.push({ date: date.toISOString().split('T')[0], times: available });
        if (slots.length >= 10) break;
      }
      return slots;
    },

    formatDate(dateStr) {
      return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-CA', { weekday:'short', month:'short', day:'numeric' });
    }
  },

  /* ── PRICING ── */
  pricing: {
    packages: [
      { id:'2h', label:'2 Hours', hours:2, multiplier:1 },
      { id:'4h', label:'Half Day (4h)', hours:4, multiplier:1.8 },
      { id:'8h', label:'Full Day (8h)', hours:8, multiplier:3.2 },
    ],
    calculate(hourlyRate, packageId) {
      const pkg = this.packages.find(p => p.id === packageId) || this.packages[0];
      const subtotal = Math.round(hourlyRate * pkg.hours * pkg.multiplier);
      const platformFee = Math.round(subtotal * 0.12);
      const deposit = Math.round(subtotal * 0.3);
      return { subtotal, platformFee, total: subtotal + platformFee, deposit, balance: subtotal + platformFee - deposit };
    }
  }
};

/* ── UTILITIES ── */
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function renderNav(activePage) {
  const user = GC.auth.getUser();
  const isSchool = user?.role === 'school';
  const dashLink = isSchool ? 'school-dashboard.html' : 'dashboard.html';
  return `
  <nav class="nav">
    <a href="index.html" class="nav-logo">
      <div class="logo-box">${isSchool ? '🎓' : '◎'}</div>
      Go<span style="color:${isSchool ? 'var(--gc-school-primary)' : 'var(--gc-green)'}">Capturit</span>
      ${isSchool ? '<span class="badge badge-school" style="margin-left:4px;font-size:0.65rem">School</span>' : ''}
    </a>
    <ul class="nav-links">
      ${user ? `
        <li><a href="${dashLink}" class="${activePage==='dashboard'?'active':''}">Dashboard</a></li>
        <li><a href="match.html" class="${activePage==='match'?'active':''}">Find a Match</a></li>
        ${!isSchool ? `<li><a href="photographers.html" class="${activePage==='photographers'?'active':''}">Browse</a></li>` : ''}
        <li><a href="bookings.html" class="${activePage==='bookings'?'active':''}">My Bookings</a></li>
      ` : `
        <li><a href="match.html">How it works</a></li>
        <li><a href="photographers.html">Photographers</a></li>
        <li><a href="pricing.html">Pricing</a></li>
      `}
    </ul>
    <div class="nav-actions">
      ${user ? `
        <div class="avatar avatar-sm" style="background:${isSchool?'var(--gc-school-light)':'var(--gc-green-light)'};color:${isSchool?'var(--gc-school-dark)':'var(--gc-green-dark)'};cursor:pointer;" onclick="GC.auth.logout()" title="Log out (${user.email})">
          ${user.name.slice(0,2).toUpperCase()}
        </div>
      ` : `
        <a href="auth.html?mode=login" class="btn btn-outline btn-sm">Log in</a>
        <a href="auth.html?mode=signup" class="btn btn-primary btn-sm">Get started</a>
      `}
    </div>
  </nav>`;
}

function showToast(msg, type='success') {
  const existing = document.getElementById('gc-toast');
  if (existing) existing.remove();
  const colors = { success:'var(--gc-green)', error:'var(--color-danger)', info:'var(--color-info)' };
  const t = document.createElement('div');
  t.id = 'gc-toast';
  t.style.cssText = `position:fixed;bottom:1.5rem;right:1.5rem;z-index:9999;background:var(--gc-black);color:white;padding:.75rem 1.25rem;border-radius:12px;font-size:.875rem;font-weight:500;box-shadow:var(--shadow-lg);display:flex;align-items:center;gap:8px;animation:fadeUp .3s ease;`;
  t.innerHTML = `<span style="color:${colors[type]||colors.success};font-size:1rem">${type==='error'?'✕':type==='info'?'ℹ':'✓'}</span> ${msg}`;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

function requireAuth(role) {
  const user = GC.auth.getUser();
  if (!user) { window.location.href = 'auth.html?mode=login'; return null; }
  if (role && user.role !== role) { window.location.href = user.role === 'school' ? 'school-dashboard.html' : 'dashboard.html'; return null; }
  return user;
}
