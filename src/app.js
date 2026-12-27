/* App shell, state, router and study views (home, sprint, learn, lesson, labs). */
(function () {
  'use strict';
  const DP = window.DP, esc = DP.esc, fmt = DP.fmt, icon = DP.icon, DOM = DP.domains;
  const DPUI = window.DPUI = window.DPUI || {};
  const KEY = 'dp800-sprint-v1';

  /* ------------------------------------------------------------------ state */
  function defaults() {
    return {
      v: 1, examDate: '2026-12-31', intensity: 'standard',
      doneLessons: {}, sprintDone: {}, labsDone: {},
      domainStats: { 1: { a: 0, c: 0 }, 2: { a: 0, c: 0 }, 3: { a: 0, c: 0 } },
      qstats: {}, missed: {}, attempts: 0, mocks: 0,
      lastResult: null, session: null
    };
  }
  let state = defaults();
  let railEl, topbarEl, viewEl, overlayEl, toastEl;
  let currentNav = 'home', currentCrumb = { main: 'Home', sub: '' };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return;
      const p = JSON.parse(raw), d = defaults();
      if (!p || typeof p !== 'object') return;
      state = Object.assign(d, p);
      state.domainStats = Object.assign({ 1: { a: 0, c: 0 }, 2: { a: 0, c: 0 }, 3: { a: 0, c: 0 } }, p.domainStats || {});
      [1, 2, 3].forEach(k => { if (!state.domainStats[k]) state.domainStats[k] = { a: 0, c: 0 }; });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(state.examDate || '')) state.examDate = '2026-12-31';
    } catch (e) { state = defaults(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: session-only */ } }

  /* ----------------------------------------------------------- shared helpers */
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }
  function copyText(text, cb) {
    function fallback() {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy'); ta.remove(); return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { cb(fallback()); });
    } else cb(fallback());
  }
  function ring(pct, label, color) {
    const p = Math.max(0, Math.min(100, Math.round(pct)));
    const c = 2 * Math.PI * 44, off = c * (1 - p / 100);
    return '<div class="ring" role="img" aria-label="' + p + '% ' + esc(label) + '">' +
      '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="ring-bg" cx="50" cy="50" r="44" fill="none" stroke-width="9"/>' +
      '<circle class="ring-fg" cx="50" cy="50" r="44" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"' + (color ? ' style="stroke:' + color + '"' : '') + '/></svg>' +
      '<div class="ring-val"><b>' + p + '%</b><span>' + esc(label) + '</span></div></div>';
  }
  function readiness() {
    const out = { domains: {}, overall: 0 };
    [1, 2, 3].forEach(function (d) {
      const lessons = DP.lessons.filter(function (l) { return l.domain === d; });
      const lessonsDone = lessons.filter(function (l) { return state.doneLessons[l.id]; }).length;
      const qs = DP.questions.filter(function (q) { return q.domain === d; });
      const qSeen = qs.filter(function (q) { return state.qstats[q.id] && state.qstats[q.id].a > 0; }).length;
      const st = state.domainStats[d] || { a: 0, c: 0 };
      const lc = lessons.length ? lessonsDone / lessons.length : 0;
      const acc = st.a ? st.c / st.a : 0;
      const qc = qs.length ? qSeen / qs.length : 0;
      out.domains[d] = {
        lesson: lc, acc: acc, qcov: qc, score: 0.4 * lc + 0.4 * acc + 0.2 * qc,
        attempts: st.a, correct: st.c, lessonsDone: lessonsDone, lessonsTotal: lessons.length, qSeen: qSeen, qTotal: qs.length
      };
    });
    out.overall = 0.375 * out.domains[1].score + 0.375 * out.domains[2].score + 0.25 * out.domains[3].score;
    return out;
  }
  function domainBars(r) {
    return '<div class="bar-stack">' + [1, 2, 3].map(function (d) {
      const x = r.domains[d], pct = Math.round(x.score * 100);
      return '<div class="bar-row"><span class="bar-label">' + esc(DOM[d].short) + '</span><span class="bar-value">' + pct + '%</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;background:' + DOM[d].color + '"></div></div></div>';
    }).join('') + '</div>';
  }
  function domainColors(d) {
    return d === 1 ? '--dc:#2348F5;--dc-soft:#E9EEFF' : d === 2 ? '--dc:#007E77;--dc-soft:#E4F5F3' : '--dc:#6D3DE6;--dc-soft:#F0EAFF';
  }
  const LESSON_NUM = {};
  DP.lessons.forEach(function (l, i) { LESSON_NUM[l.id] = i + 1; });
  function lessonNum(id) { return DP.pad(LESSON_NUM[id] || 0); }

  function examCountdown() {
    const exam = new Date(state.examDate + 'T00:00:00');
    const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const days = Math.round((exam - today) / 86400000);
    if (isNaN(days)) return { days: null, html: 'Set exam date' };
    if (days > 1) return { days: days, html: 'Exam in <strong>' + days + ' days</strong>' };
    if (days === 1) return { days: 1, html: 'Exam is <strong>tomorrow</strong>' };
    if (days === 0) return { days: 0, html: 'Exam is <strong>today</strong>' };
    return { days: days, html: 'Exam date <strong>passed</strong>' };
  }

  const TIER = { light: 1, standard: 2, full: 3 };
  function tierOf() { return TIER[state.intensity] || 2; }
  function taskVisible(t) { return (t.tier || 1) <= tierOf(); }
  const SPRINT_START = new Date(2026, 11, 27);
  function todayDay() {
    const now = new Date(), a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const idx = Math.round((a - SPRINT_START) / 86400000), days = DP.sprint.days;
    if (idx >= 0 && idx < days.length) return { day: days[idx], idx: idx, inRange: true, when: '' };
    if (idx < 0) {
      const first = days.find(function (d) { return d.tasks.some(function (t) { return taskVisible(t) && !state.sprintDone[t.id]; }); }) || days[0];
      return { day: first, idx: days.indexOf(first), inRange: false, when: 'before' };
    }
    const firstInc = days.find(function (d) { return d.tasks.some(function (t) { return taskVisible(t) && !state.sprintDone[t.id]; }); }) || days[days.length - 1];
    return { day: firstInc, idx: days.indexOf(firstInc), inRange: false, when: 'after' };
  }
  const ALL_TASK_TITLES = {};
  DP.sprint.days.forEach(function (d) { d.tasks.forEach(function (t) { ALL_TASK_TITLES[t.id] = t.title; }); });
  function footNote() {
    return '<div class="footer-note"><span>Independent study companion for Microsoft Exam DP-800 · not affiliated with Microsoft · exam facts checked against Microsoft Learn, December 2026.</span>' +
      '<span><a href="' + DP.links.guide + '" target="_blank" rel="noopener">Study guide</a> · <a href="' + DP.links.course + '" target="_blank" rel="noopener">DP-800T00 course</a></span></div>';
  }
  function extAttr(href) { return /^https?:/i.test(href || '') ? ' target="_blank" rel="noopener"' : ''; }
  function emptyState(title, text, href, label) {
    return '<div class="empty-state"><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' + (href ? '<a class="btn btn-primary" href="' + href + '">' + esc(label) + ' ' + icon('arrowRight') + '</a>' : '') + '</div>';
  }

  /* ------------------------------------------------------------- rail + topbar */
  const LAB_COUNT = 6;
  function railHtml() {
    const r = readiness(), pct = Math.round(r.overall * 100);
    const doneL = DP.lessons.filter(function (l) { return state.doneLessons[l.id]; }).length;
    const doneLabs = Object.keys(state.labsDone).filter(function (k) { return state.labsDone[k]; }).length;
    const nav = [
      { key: 'home', label: 'Home', href: '#/home', icon: 'home' },
      { key: 'sprint', label: 'Sprint plan', href: '#/sprint', icon: 'calendar', count: '4 days' },
      { key: 'learn', label: 'Lessons', href: '#/learn', icon: 'book', count: doneL + '/' + DP.lessons.length },
      { key: 'lab', label: 'Labs', href: '#/lab/vector', icon: 'beaker', count: Math.min(doneLabs, LAB_COUNT) + '/' + LAB_COUNT },
      { key: 'practice', label: 'Practice', href: '#/practice', icon: 'target' },
      { key: 'cheat', label: 'Cheat sheet', href: '#/cheat', icon: 'file' }
    ];
    const note = pct >= 80 ? 'Practice target reached — keep it warm with one mock a day.'
      : pct >= 50 ? 'Solid base. Drills raise the 40% accuracy share fastest.'
      : 'Estimate only: 40% lessons + 40% accuracy + 20% questions seen. Start a drill to move it.';
    return '<a class="brand" href="#/home" aria-label="DP-800 study hub home">' +
      '<svg class="brand-mark" viewBox="0 0 38 38" aria-hidden="true"><rect width="38" height="38" rx="11" fill="#2348F5"/><path d="M11 26 19 11l8 15" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/><circle cx="27" cy="25" r="3.2" fill="#C9F73A"/><circle cx="11" cy="26" r="2" fill="#fff"/><circle cx="19" cy="11" r="2" fill="#fff"/></svg>' +
      '<span class="brand-text"><b>DP-800</b><span>SQL AI Sprint</span></span></a>' +
      '<div><div class="rail-section-label">Study</div><nav class="nav" aria-label="Study sections">' +
      nav.map(function (n) {
        return '<a class="nav-btn" href="' + n.href + '" data-nav="' + n.key + '"' + (currentNav === n.key ? ' aria-current="page"' : '') + '>' + icon(n.icon) + '<span>' + n.label + '</span>' + (n.count ? '<span class="nav-count">' + n.count + '</span>' : '') + '</a>';
      }).join('') + '</nav></div>' +
      '<div class="rail-bottom">' +
      '<div class="rail-card"><div class="rc-top"><span class="rc-label">Readiness estimate</span><span class="rc-val">' + pct + '%</span></div>' +
      '<div class="bar-track"><div class="bar-fill" style="width:' + pct + '%;background:var(--lime)"></div></div>' +
      '<div class="rc-note">' + esc(note) + '</div></div>' +
      '<div class="rail-date"><label for="exam-date">Exam date</label><input type="date" id="exam-date" value="' + esc(state.examDate) + '"></div>' +
      '<button type="button" class="rail-reset" data-reset-progress>Reset all progress</button>' +
      '</div>';
  }
  function topbarHtml() {
    const r = readiness(), pct = Math.round(r.overall * 100), cd = examCountdown();
    return '<button type="button" class="menu-btn" id="menuBtn" aria-label="Open navigation" aria-expanded="false" aria-controls="rail">' + icon('menu') + '</button>' +
      '<div class="crumb">' + esc(currentCrumb.main) + (currentCrumb.sub ? '<span>' + esc(currentCrumb.sub) + '</span>' : '') + '</div>' +
      '<div class="topbar-right">' +
      '<span class="pill countdown">' + icon('clock') + '<span>' + cd.html + '</span></span>' +
      '<a class="pill readiness" href="#/practice" title="Readiness estimate — opens Practice">' + icon('target') + 'Readiness <strong>' + pct + '%</strong></a>' +
      '</div>';
  }
  function refreshShell() {
    railEl.innerHTML = railHtml();
    topbarEl.innerHTML = topbarHtml();
  }
  function closeRail() {
    if (!railEl) return;
    railEl.classList.remove('open');
    overlayEl.classList.remove('show');
    const b = topbarEl.querySelector('#menuBtn');
    if (b) { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Open navigation'); }
  }
  function toggleRail() {
    const open = !railEl.classList.contains('open');
    railEl.classList.toggle('open', open);
    overlayEl.classList.toggle('show', open);
    const b = topbarEl.querySelector('#menuBtn');
    if (b) { b.setAttribute('aria-expanded', String(open)); b.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation'); }
    if (open) { const first = railEl.querySelector('.nav-btn'); if (first) first.focus(); }
  }

  /* ------------------------------------------------------------------ router */
  function parseHash() {
    const raw = (location.hash || '#/home').replace(/^#\/?/, '');
    const qi = raw.indexOf('?');
    const path = qi >= 0 ? raw.slice(0, qi) : raw;
    let parts = path.split('/').filter(Boolean);
    try { parts = parts.map(decodeURIComponent); } catch (e) { /* keep raw */ }
    return { parts: parts, query: new URLSearchParams(qi >= 0 ? raw.slice(qi + 1) : '') };
  }
  function render() {
    if (DPUI.clearTimer) DPUI.clearTimer();
    closeRail();
    const ctx = parseHash(), sec = (ctx.parts[0] || 'home').toLowerCase();
    let key, crumb, sub, nav;
    if (!ctx.parts.length || sec === 'home') { key = 'home'; crumb = 'Home'; sub = 'Sprint dashboard'; nav = 'home'; }
    else if (sec === 'sprint') { key = 'sprint'; crumb = 'Sprint plan'; sub = 'Dec 27–30, 2026'; nav = 'sprint'; }
    else if (sec === 'learn') {
      if (ctx.parts[1]) {
        key = 'lesson'; crumb = 'Lessons'; nav = 'learn';
        const l = DP.lessons.find(function (x) { return x.id === ctx.parts[1]; });
        sub = l ? 'Lesson ' + lessonNum(l.id) + ' · ' + DOM[l.domain].short : 'Not found';
      } else { key = 'learn'; crumb = 'Lessons'; sub = DP.lessons.length + ' lessons · 3 domains'; nav = 'learn'; }
    }
    else if (sec === 'lab') { key = 'labs'; crumb = 'Labs'; sub = '6 interactive labs'; nav = 'lab'; }
    else if (sec === 'practice') { key = 'practice'; crumb = 'Practice'; sub = 'Mock · drills · review'; nav = 'practice'; }
    else if (sec === 'quiz') { key = 'quiz'; crumb = 'Practice'; sub = quizSub(ctx.parts); nav = 'practice'; }
    else if (sec === 'result') { key = 'result'; crumb = 'Result'; sub = 'Attempt review'; nav = 'practice'; }
    else if (sec === 'cheat') { key = 'cheat'; crumb = 'Cheat sheet'; sub = 'One page · print-ready'; nav = 'cheat'; }
    else { key = 'notfound'; crumb = 'Not found'; sub = ''; nav = ''; }
    currentNav = nav; currentCrumb = { main: crumb, sub: sub };
    refreshShell();
    const fn = DPUI.views[key] || DPUI.views.notfound;
    document.title = crumb + ' · DP-800 SQL AI Sprint';
    fn(viewEl, ctx);
    try { viewEl.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  }
  function quizSub(parts) {
    const m = (parts[1] || '').toLowerCase();
    if (m === 'mock') return 'Mock exam · 40 questions';
    if (m === 'drill') return 'Domain drill' + (parts[2] ? ' · D' + parts[2] : '');
    if (m === 'missed') return 'Missed questions';
    return 'Quiz';
  }
  function go(hash) {
    if (location.hash === hash) render(); else location.hash = hash;
  }
  function wrapView(html) { viewEl.innerHTML = '<div class="view-enter">' + html + '</div>'; }
  function viewHead(kicker, title, lead, actionsHtml) {
    return '<div class="view-head"><div><div class="kicker">' + kicker + '</div><h1>' + title + '</h1>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + '</div>' +
      (actionsHtml ? '<div class="view-head-actions">' + actionsHtml + '</div>' : '') + '</div>';
  }

  /* -------------------------------------------------------------------- HOME */
  DPUI.views = DPUI.views || {};
  DPUI.views.home = function (view) {
    const r = readiness(), t = todayDay(), day = t.day, cd = examCountdown(), pct = Math.round(r.overall * 100);
    const missions = day.tasks.filter(function (x) { return x.mission && taskVisible(x); });
    const mDone = missions.filter(function (x) { return state.sprintDone[x.id]; }).length;
    const totalAttempts = r.domains[1].attempts + r.domains[2].attempts + r.domains[3].attempts;
    const dayIdx = DP.sprint.days.indexOf(day) + 1;
    const whenLabel = t.inRange ? 'Today · Day ' + dayIdx + ' of 4' : t.when === 'before' ? 'Sprint starts Dec 27 · previewing Day ' + dayIdx : 'Sprint window ended · showing Day ' + dayIdx;

    const hero =
      '<section class="hero">' +
      '<div class="hero-copy">' +
      '<span class="hero-kicker"><span class="dot"></span>Microsoft DP-800 · SQL AI Developer Associate</span>' +
      '<h1>Four days to <span class="hero-2">exam ready.</span></h1>' +
      '<p class="hero-lead">A focused sprint through the official DP-800T00 course — three learning paths, eleven modules, rebuilt into interactive lessons, simulators and a 40-question mock. Rusty SQL is expected: rebuild the foundation first, then let the labs make the rules stick.</p>' +
      '<div class="hero-cta-row"><a class="btn btn-lime" href="#mission">' + icon('play') + 'Start today’s mission</a><a class="btn btn-light" href="#/quiz/mock">' + icon('target') + 'Take the mock exam</a><a class="btn btn-ghost-light" href="#/sprint">' + icon('calendar') + 'See the 4-day plan</a></div>' +
      '<div class="hero-meta">' +
      '<div><b>' + (cd.days != null && cd.days > 0 ? cd.days + (cd.days === 1 ? ' day' : ' days') : cd.days === 0 ? 'Today' : '—') + '</b><span>' + (cd.days === 1 ? 'until exam day' : cd.days === 0 ? 'is exam day' : cd.days > 1 ? 'until exam day' : 'exam date passed') + '</span></div>' +
      '<div><b>11 modules</b><span>official DP-800T00 course</span></div><div><b>18h 22m</b><span>Microsoft Learn path time</span></div><div><b>3 domains</b><span>35–40 · 35–40 · 25–30%</span></div>' +
      '</div></div>' +
      '<div class="hero-lab"><div class="arena-top"><div><h2>Nearest-neighbour probe</h2><p class="arena-sub">Drag the query point across 18 live product vectors</p></div></div>' +
      '<div data-hero-arena></div>' +
      '<div class="hero-lab-foot"><span>Exact KNN — VECTOR_DISTANCE over every row.</span><button type="button" data-open-vector>Open the Vector Arena ' + icon('arrowRight') + '</button></div></div>' +
      '</section>';

    const missionItems = missions.map(function (x) {
      const done = !!state.sprintDone[x.id];
      return '<div class="mission-item' + (done ? ' done' : '') + '" data-task-row="' + x.id + '">' +
        '<button type="button" class="mission-check" data-task="' + x.id + '" aria-pressed="' + done + '" aria-label="' + (done ? 'Mark not done: ' : 'Mark done: ') + esc(x.title) + '">' + icon('check') + '</button>' +
        '<div><p class="mission-title">' + esc(x.title) + '</p><p class="mission-desc">' + esc(x.desc) + '</p></div>' +
        '<div class="mission-side"><span class="min-chip">' + x.min + ' min</span><a class="mission-go" href="' + esc(x.link.href) + '"' + extAttr(x.link.href) + '>' + esc(x.link.label) + ' ' + icon('arrowRight') + '</a></div>' +
        '</div>';
    }).join('');

    const grid =
      '<div class="home-grid">' +
      '<section class="card mission-card" id="mission">' +
      '<div class="mission-head"><div><div class="kicker">' + esc(whenLabel) + ' · ' + esc(day.short || (day.dow + ', ' + day.date)) + '</div><h2>' + esc(day.theme) + '</h2><p>' + esc(day.blurb) + '</p></div>' +
      '<span class="pill soft-cobalt" data-mission-count>' + icon('check') + ' ' + mDone + ' / ' + missions.length + ' done</span></div>' +
      '<div class="mission-list">' + missionItems + '</div>' +
      '<div class="btn-row" style="margin-top:12px"><a class="btn btn-primary" href="#/sprint/' + day.id + '">Open the full day plan ' + icon('arrowRight') + '</a><a class="btn btn-outline" href="#/learn">Browse lessons</a></div>' +
      '</section>' +
      '<div class="side-stack">' +
      '<section class="card readiness-card"><div class="readiness-top">' + ring(pct, 'estimate') + '<div class="readiness-copy"><h3>Readiness estimate</h3><p>40% lesson coverage + 40% practice accuracy + 20% questions seen, weighted across domains. Based on ' + totalAttempts + ' answered question attempt' + (totalAttempts === 1 ? '' : 's') + ' so far — drills and mocks both count. Aim for 80%+.</p></div></div>' + domainBars(r) + '</section>' +
      '<section class="card exam-snap"><h3>Exam snapshot</h3><div class="snap-grid"><div class="snap"><b>120</b><span>minutes</span></div><div class="snap"><b>700</b><span>scaled pass score</span></div><div class="snap"><b>1–1,000</b><span>score scale</span></div></div>' +
      '<div class="resource-links">' +
      '<a class="resource-link" href="' + DP.links.guide + '" target="_blank" rel="noopener">' + icon('file') + 'Official study guide<span class="arrow">' + icon('external') + '</span></a>' +
      '<a class="resource-link" href="' + DP.links.course + '" target="_blank" rel="noopener">' + icon('book') + 'DP-800T00 training course<span class="arrow">' + icon('external') + '</span></a>' +
      '<a class="resource-link" href="' + DP.links.practice + '" target="_blank" rel="noopener">' + icon('target') + 'Microsoft practice assessment<span class="arrow">' + icon('external') + '</span></a>' +
      '<a class="resource-link" href="' + DP.links.sandbox + '" target="_blank" rel="noopener">' + icon('play') + 'Exam sandbox demo<span class="arrow">' + icon('external') + '</span></a>' +
      '</div></section></div></div>';

    const dayButtons = DP.sprint.days.map(function (d, i) {
      const vis = d.tasks.filter(taskVisible), dn = vis.filter(function (x) { return state.sprintDone[x.id]; }).length;
      return '<button type="button" class="week-day' + (d.id === day.id ? ' today' : '') + '" data-goday="' + d.id + '"><span class="wd">' + esc(d.short || (d.dow + ', ' + d.date)) + (d.id === day.id ? '<em>' + (t.inRange ? 'Today' : 'Suggested') + '</em>' : '') + '</span><b>' + esc(d.theme) + '</b><span>' + dn + ' / ' + vis.length + ' tasks done</span></button>';
    }).join('');

    const domainBlurb = { 1: 'Objects, indexes, JSON, programmability, advanced T-SQL, regex/fuzzy/graph and AI-assisted development.', 2: 'Encryption, masking, RLS, permissions, performance tuning, isolation, CI/CD, DAB and Azure integration.', 3: 'External models, embeddings, chunking, vector search, full-text &amp; hybrid RRF, and RAG end to end.' };
    const domainIcon = { 1: 'layers', 2: 'shield', 3: 'sparkles' };
    const blueprint = '<section class="section"><div class="section-head"><div><div class="kicker">The blueprint</div><h2>Three domains, one exam</h2><p>Official weights from the study guide. Each card shows your live readiness for that domain — lessons, accuracy and question coverage together.</p></div><a class="btn btn-outline btn-sm" href="#/cheat">Open the cheat sheet ' + icon('arrowRight') + '</a></div>' +
      '<div class="mode-grid">' + [1, 2, 3].map(function (d) {
        const x = r.domains[d], dp = Math.round(x.score * 100);
        return '<article class="mode-card"><div class="mode-icon' + (d === 3 ? ' violet' : d === 2 ? ' teal' : '') + '">' + icon(domainIcon[d]) + '</div>' +
          '<div class="kicker" style="color:' + DOM[d].color + '">Domain ' + d + ' · ' + DOM[d].weight + ' of the exam</div>' +
          '<h3>' + esc(DOM[d].name) + '</h3><p>' + domainBlurb[d] + '</p>' +
          '<div class="bar-row" style="width:100%"><span class="bar-label">Domain readiness</span><span class="bar-value">' + dp + '%</span><div class="bar-track"><div class="bar-fill" style="width:' + dp + '%;background:' + DOM[d].color + '"></div></div></div>' +
          '<div class="btn-row" style="margin-top:6px"><a class="btn btn-soft btn-sm" href="#/learn?d=' + d + '">' + icon('book') + 'Lessons</a><a class="btn btn-outline btn-sm" href="#/quiz/drill/' + d + '">' + icon('target') + 'Drill (' + DP.questions.filter(function (q) { return q.domain === d; }).length + ')</a></div></article>';
      }).join('') + '</div></section>';

    const week = '<section class="section"><div class="section-head"><div><div class="kicker">Dec 27–30, 2026</div><h2>Your four-day route</h2><p>Each day mixes lessons with a hands-on lab or drill. Switch intensity any time from the sprint page.</p></div></div><div class="week-strip">' + dayButtons + '</div></section>';

    wrapView(hero + grid + week + blueprint + footNote());

    /* bind home */
    DP.labs.heroArena(view.querySelector('[data-hero-arena]'));
    const openVector = view.querySelector('[data-open-vector]');
    if (openVector) openVector.addEventListener('click', function () { go('#/lab/vector'); });
    view.querySelectorAll('[data-goday]').forEach(function (b) { b.addEventListener('click', function () { go('#/sprint/' + b.dataset.goday); }); });
    view.querySelectorAll('[data-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.task, on = !state.sprintDone[id];
        if (on) state.sprintDone[id] = true; else delete state.sprintDone[id];
        save();
        const row = view.querySelector('[data-task-row="' + id + '"]');
        if (row) row.classList.toggle('done', on);
        btn.setAttribute('aria-pressed', String(on));
        const title = ALL_TASK_TITLES[id] || '';
        btn.setAttribute('aria-label', (on ? 'Mark not done: ' : 'Mark done: ') + title);
        const nowDone = missions.filter(function (x) { return state.sprintDone[x.id]; }).length;
        const count = view.querySelector('[data-mission-count]');
        if (count) count.innerHTML = icon('check') + ' ' + nowDone + ' / ' + missions.length + ' done';
        refreshShell();
        toast(on ? 'Task ticked — ' + nowDone + ' of ' + missions.length + ' mission items done' : 'Task reopened');
      });
    });
  };

  /* ------------------------------------------------------------------ SPRINT */
  function drawSprint(view, dayId) {
    const days = DP.sprint.days;
    const day = days.find(function (d) { return d.id === dayId; }) || todayDay().day;
    const idx = days.indexOf(day);
    const vis = day.tasks.filter(taskVisible);
    const doneN = vis.filter(function (x) { return state.sprintDone[x.id]; }).length;
    const totalMin = vis.reduce(function (s, x) { return s + x.min; }, 0);
    const tier = tierOf(), inten = DP.sprint.intensity[state.intensity] || DP.sprint.intensity.standard;

    const tabs = days.map(function (d, i) {
      const dv = d.tasks.filter(taskVisible), dn = dv.filter(function (x) { return state.sprintDone[x.id]; }).length;
      return '<button type="button" class="day-tab" role="tab" aria-selected="' + (d.id === day.id) + '" data-day="' + d.id + '">' +
        '<span class="dt-dow">' + esc(d.dow) + '<em>' + (i === 0 ? 'Day 1' : 'Day ' + (i + 1)) + '</em></span>' +
        '<span class="dt-num">' + esc(d.date) + '</span><span class="dt-theme">' + esc(d.theme) + '</span>' +
        '<span class="dt-prog">' + dn + '/' + dv.length + ' tasks · ' + dv.reduce(function (s, x) { return s + x.min; }, 0) + ' min</span></button>';
    }).join('');

    const items = vis.map(function (t) {
      const done = !!state.sprintDone[t.id];
      return '<div class="tl-item' + (done ? ' done' : '') + '">' +
        '<div class="tl-time">' + t.min + ' min</div><div class="tl-rail"><span class="tl-dot"></span></div>' +
        '<div class="tl-content"><button type="button" class="tl-check" data-task="' + t.id + '" aria-pressed="' + done + '" aria-label="' + (done ? 'Mark not done: ' : 'Mark done: ') + esc(t.title) + '">' + icon('check') + '</button>' +
        '<div><p class="tl-title">' + esc(t.title) + '</p><p class="tl-desc">' + esc(t.desc) + '</p>' +
        '<div class="tl-meta"><span class="pill">Tier ' + t.tier + '</span><span class="pill">' + esc(t.tag) + '</span>' + (t.mission ? '<span class="pill soft-cobalt">' + icon('zap') + 'Mission item</span>' : '') +
        '<a class="tl-link" href="' + esc(t.link.href) + '"' + extAttr(t.link.href) + '>' + esc(t.link.label) + ' ' + icon('arrowRight') + '</a></div></div></div></div>';
    }).join('');

    const html =
      viewHead('Four days · Dec 27–30, 2026', 'The sprint plan', 'Sunday rebuilds the SQL foundation, Monday adds advanced T-SQL, AI-assisted development and security, Tuesday covers performance, delivery, Azure and AI search, and Wednesday finishes with RAG, a full mock and final polish.') +
      '<div class="sprint-toolbar"><div class="seg" role="group" aria-label="Sprint intensity">' +
      Object.keys(DP.sprint.intensity).map(function (k) { return '<button type="button" data-intensity="' + k + '" aria-pressed="' + (state.intensity === k) + '">' + esc(DP.sprint.intensity[k].label) + '</button>'; }).join('') +
      '</div><span class="sprint-total" data-sprint-total>' + esc(inten.desc) + ' <b>' + totalMin + ' min</b> planned today.</span></div>' +
      '<div class="day-tabs" role="tablist" aria-label="Sprint days">' + tabs + '</div>' +
      '<div class="sprint-layout"><section class="card timeline-card">' +
      '<div class="timeline-head"><div><div class="kicker">Day ' + (idx + 1) + ' of 4 · ' + esc(day.short || (day.dow + ', ' + day.date)) + '</div><h2>' + esc(day.theme) + '</h2><p>' + esc(day.blurb) + '</p></div>' +
      '<span class="pill soft-cobalt">' + icon('check') + ' ' + doneN + ' / ' + vis.length + ' tasks done</span></div>' +
      '<div class="timeline">' + items + '</div></section>' +
      '<aside class="sprint-side">' +
      '<div class="card side-card"><h3>The daily loop</h3><ul class="triage-rules">' +
      '<li><span class="num">1</span><span><b>Skim, then prove it.</b> Read the lesson, then tick it only when you can explain the rule without looking.</span></li>' +
      '<li><span class="num">2</span><span><b>Run the lab or drill.</b> Interactive steps expose the traps that reading alone hides.</span></li>' +
      '<li><span class="num">3</span><span><b>Log every miss.</b> Re-read the explanation and retry missed questions the next morning.</span></li>' +
      '<li><span class="num">4</span><span><b>Protect exam conditions.</b> The mock is 40 questions in 45 minutes — closed book, phone away.</span></li>' +
      '</ul></div>' +
      '<div class="card side-card"><h3>Exam-day checklist</h3><ul class="exam-check">' +
      '<li>' + icon('check') + '<span>120 minutes, proctored through Pearson VUE. Confirm your appointment, ID and testing setup.</span></li>' +
      '<li>' + icon('check') + '<span>Score is scaled 1–1,000; 700 passes. Treat 80%+ on practice as your working target.</span></li>' +
      '<li>' + icon('check') + '<span>The exam may include interactive components and labs — keep an eye on the clock.</span></li>' +
      '<li>' + icon('check') + '<span>Try the official practice assessment and exam sandbox before exam day.</span></li>' +
      '<li>' + icon('check') + '<span>Microsoft’s live study guide is headed “skills measured as of January 14, 2027” and flags only a minor RAG change. Confirm scope when you schedule.</span></li>' +
      '</ul></div></aside></div>' + footNote();

    wrapView(html);

    view.querySelectorAll('[data-intensity]').forEach(function (b) {
      b.addEventListener('click', function () {
        const val = b.dataset.intensity;
        if (state.intensity === val) return;
        state.intensity = val; save(); refreshShell(); drawSprint(view, day.id);
        const nb = view.querySelector('[data-intensity="' + val + '"]'); if (nb) nb.focus();
        toast(DP.sprint.intensity[val].label + ' pace selected — task list updated');
      });
    });
    view.querySelectorAll('[data-day]').forEach(function (b) {
      b.addEventListener('click', function () { go('#/sprint/' + b.dataset.day); });
    });
    view.querySelectorAll('[data-task]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.dataset.task, on = !state.sprintDone[id];
        if (on) state.sprintDone[id] = true; else delete state.sprintDone[id];
        save(); refreshShell(); drawSprint(view, day.id);
        const nb = view.querySelector('[data-task="' + id + '"]'); if (nb) nb.focus();
        const left = vis.filter(function (x) { return state.sprintDone[x.id]; }).length;
        if (left === vis.length) toast('Day complete — every task at this intensity is ticked');
      });
    });
  }
  DPUI.views.sprint = function (view, ctx) { drawSprint(view, (ctx.parts[1] || todayDay().day.id).toLowerCase()); };

  /* ------------------------------------------------------------------- LEARN */
  let learnUI = { domain: 0, q: '' };
  function lessonMatches(l) {
    const q = learnUI.q.trim().toLowerCase();
    if (!q) return true;
    const hay = [l.title, l.hook, (l.tags || []).join(' '), l.traps.map(function (t) { return t.t + ' ' + t.d; }).join(' ')].join(' ').toLowerCase();
    return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
  }
  function learnListHtml() {
    const r = readiness();
    return [1, 2, 3].map(function (d) {
      const all = DP.lessons.filter(function (l) { return l.domain === d; });
      const list = all.filter(function (l) { return (learnUI.domain === 0 || learnUI.domain === d) && lessonMatches(l); });
      if (!list.length) return '';
      const dn = all.filter(function (l) { return state.doneLessons[l.id]; }).length;
      const cards = list.map(function (l) {
        const done = !!state.doneLessons[l.id];
        return '<a class="lesson-card" href="#/learn/' + l.id + '" style="' + domainColors(d) + '">' +
          '<div class="lc-top"><span class="lesson-num">' + lessonNum(l.id) + '</span>' + (done ? '<span class="done-tag">' + icon('check') + 'Done</span>' : '') + '</div>' +
          '<h3>' + esc(l.title) + '</h3><p>' + fmt(l.hook) + '</p>' +
          '<div class="lc-foot"><span>' + icon('clock') + ' ' + l.minutes + ' min · ' + (l.tags || []).length + ' key terms</span><span class="lc-go">Open lesson ' + icon('arrowRight') + '</span></div></a>';
      }).join('');
      const badge = learnUI.domain === d ? all.length : all.length;
      return '<section class="domain-section" style="--dc:' + DOM[d].color + '"><div class="domain-band"><span class="domain-mark"></span><div><div class="kicker" style="color:' + DOM[d].color + '">Domain ' + d + ' · ' + DOM[d].weight + '</div><h2>' + esc(DOM[d].name) + '</h2><p>' + esc(domainBlurbForLearn(d)) + '</p></div>' +
        '<span class="pill domain-count">' + (learnUI.q ? list.length + ' of ' + all.length : all.length) + ' lessons · ' + dn + ' done · ' + Math.round(r.domains[d].score * 100) + '% ready</span></div>' +
        '<div class="lesson-grid">' + cards + '</div></section>';
    }).join('');
  }
  function domainBlurbForLearn(d) {
    return d === 1 ? 'Design tables, indexes, JSON, programmability, advanced queries and AI-assisted development — 35–40% of the exam.'
      : d === 2 ? 'Protect, tune and ship: security controls, performance, isolation, CI/CD, Data API Builder and Azure integration — 35–40%.'
      : 'Embeddings, vector and hybrid search, and RAG end to end — 25–30%.';
  }
  DPUI.views.learn = function (view, ctx) {
    const qd = Number(ctx.query.get('d'));
    learnUI = { domain: (qd >= 1 && qd <= 3) ? qd : 0, q: '' };
    const r = readiness();
    const doneN = DP.lessons.filter(function (l) { return state.doneLessons[l.id]; }).length;
    const chips = [{ v: 0, t: 'All domains' }, { v: 1, t: 'Domain 1 · Design & develop' }, { v: 2, t: 'Domain 2 · Secure, optimize & deploy' }, { v: 3, t: 'Domain 3 · AI capabilities' }];
    wrapView(
      viewHead('Curriculum', '19 lessons, built for the exam', 'Every lesson maps to Microsoft’s official DP-800T00 modules and ends with exam traps and a self-check. Tick lessons complete as you go — that feeds 40% of your readiness estimate.',
        '<span class="pill">' + icon('book') + doneN + ' / ' + DP.lessons.length + ' complete</span><a class="btn btn-primary" href="#/sprint">' + icon('calendar') + 'Open the sprint plan</a>') +
      '<div class="learn-toolbar"><div class="search-wrap">' + icon('search') + '<input type="search" id="lesson-search" placeholder="Search lessons: RRF, RLS, DiskANN, window functions…" aria-label="Search lessons" autocomplete="off"></div>' +
      '<div class="filter-chips" role="group" aria-label="Filter by domain">' + chips.map(function (c) { return '<button type="button" class="chip" data-domain="' + c.v + '" aria-pressed="' + (learnUI.domain === c.v) + '">' + esc(c.t) + '</button>'; }).join('') + '</div></div>' +
      '<div data-learn-list>' + learnListHtml() + '</div>' + footNote());

    const listEl = view.querySelector('[data-learn-list]');
    const input = view.querySelector('#lesson-search');
    function redraw() { listEl.innerHTML = learnListHtml() || emptyState('No lessons match', 'Try a shorter term, or clear the domain filter.', null, null); }
    input.addEventListener('input', function () { learnUI.q = input.value; redraw(); });
    view.querySelectorAll('[data-domain]').forEach(function (b) {
      b.addEventListener('click', function () {
        learnUI.domain = Number(b.dataset.domain);
        view.querySelectorAll('[data-domain]').forEach(function (x) { x.setAttribute('aria-pressed', String(Number(x.dataset.domain) === learnUI.domain)); });
        redraw();
      });
    });
  };

  /* ------------------------------------------------------------------ LESSON */
  function renderTable(t) {
    return '<div class="table-wrap"><table class="ref"><thead><tr>' + t.head.map(function (h) { return '<th scope="col">' + fmt(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      t.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + fmt(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function renderFlow(nodes, row) {
    return '<div class="diagram"><div class="diagram-label">FLOW</div><div class="flow' + (row ? ' flow-row' : '') + '">' +
      nodes.map(function (n, i) {
        const tone = n.tone === 'hot' ? ' hot' : n.tone === 'lime' ? ' lime' : n.tone === 'violet' ? ' violet' : n.tone === 'cobalt' ? ' cobalt' : '';
        return (i ? '<span class="flow-arrow" aria-hidden="true">→</span>' : '') + '<span class="flow-node' + tone + '">' + fmt(n.t) + '</span>';
      }).join('') + '</div></div>';
  }
  function renderCols(cols) {
    const cls = cols.length >= 3 ? 'three-col' : 'two-col';
    return '<div class="' + cls + '">' + cols.map(function (c) {
      const tone = c.tone === 'good' ? ' good' : c.tone === 'bad' ? ' bad' : c.tone === 'cobalt' ? ' cobalt' : '';
      return '<div class="mini-card' + tone + '"><h4>' + fmt(c.h) + '</h4><p>' + fmt(c.p) + '</p></div>';
    }).join('') + '</div>';
  }
  function renderBlock(b) {
    if (b.note) {
      const tone = b.note.tone === 'trap' ? 'trap' : b.note.tone === 'tip' ? 'tip' : 'exam';
      const ic = tone === 'trap' ? 'alert' : tone === 'tip' ? 'sparkles' : 'target';
      const lbl = tone === 'trap' ? 'Trap' : tone === 'tip' ? 'Tip' : 'Exam lens';
      return '<div class="callout ' + tone + '"><span class="callout-icon">' + icon(ic) + '</span><div><b class="callout-title">' + lbl + ' · ' + esc(b.note.title) + '</b><p>' + fmt(b.note.text) + '</p></div></div>';
    }
    const onlyCode = b.code && !b.h && !b.p && !b.ul && !b.table && !b.cols && !b.flow;
    if (onlyCode) return DP.codeCard(b.code, b.label || 'T-SQL');
    let inner = '';
    if (b.h) inner += '<h3>' + fmt(b.h) + '</h3>';
    if (b.p) inner += '<p>' + fmt(b.p) + '</p>';
    if (b.ul) inner += '<ul>' + b.ul.map(function (li) { return '<li>' + fmt(li) + '</li>'; }).join('') + '</ul>';
    if (b.table) inner += renderTable(b.table);
    if (b.cols) inner += renderCols(b.cols);
    if (b.flow) inner += renderFlow(b.flow, b.flowRow);
    if (b.code) inner += DP.codeCard(b.code, b.label || 'T-SQL');
    if (b.label && !b.code) inner += '<div class="diagram-label">' + esc(b.label) + '</div>';
    return '<section class="lblock">' + inner + '</section>';
  }
  DPUI.views.lesson = function (view, ctx) {
    const id = (ctx.parts[1] || '').toLowerCase();
    const l = DP.lessons.find(function (x) { return x.id === id; });
    if (!l) {
      wrapView('<div class="lesson-detail"><a class="back-link" href="#/learn">' + icon('arrowLeft') + ' All lessons</a>' + emptyState('Lesson not found', 'That lesson id does not exist. Browse the 19 lessons instead.', '#/learn', 'Browse lessons') + '</div>');
      return;
    }
    const d = l.domain, dom = DOM[d], mod = DP.modules[l.module] || { title: '', url: '' };
    const idx = DP.lessons.indexOf(l), prev = DP.lessons[idx - 1], next = DP.lessons[idx + 1];
    const done = !!state.doneLessons[l.id];
    const body = l.body.map(renderBlock).join('');
    const traps = l.traps && l.traps.length ? '<section class="lblock lesson-exam"><h3>Exam traps to recognise</h3><ul>' + l.traps.map(function (t) { return '<li><b>' + fmt(t.t) + '</b> — ' + fmt(t.d) + '</li>'; }).join('') + '</ul></section>' : '';
    const checklist = l.checklist && l.checklist.length ? '<section class="lblock"><h3>Before you move on, you can…</h3><ul class="check-list">' + l.checklist.map(function (c) { return '<li>' + icon('check') + '<span>' + fmt(c) + '</span></li>'; }).join('') + '</ul></section>' : '';

    const html = '<div class="lesson-detail">' +
      '<a class="back-link" href="#/learn">' + icon('arrowLeft') + ' All lessons</a>' +
      '<header class="lesson-hero" style="' + domainColors(d) + '">' +
      '<div class="kicker">Domain ' + d + ' · ' + esc(dom.short) + ' · Lesson ' + lessonNum(l.id) + ' of ' + DP.lessons.length + '</div>' +
      '<h1>' + esc(l.title) + '</h1><p class="lh-hook">' + fmt(l.hook) + '</p>' +
      '<div class="lesson-meta-row">' + (done ? '<span class="done-tag" data-done-pill>' + icon('check') + 'Completed</span>' : '<span class="pill" data-done-pill>' + icon('clock') + 'Not marked complete</span>') +
      '<span class="pill">' + icon('clock') + l.minutes + ' min read</span>' +
      '<a class="pill soft-cobalt" href="' + mod.url + '" target="_blank" rel="noopener" title="Official Microsoft Learn module">' + icon('external') + esc(mod.title || 'Official module') + '</a>' +
      (l.lab ? '<a class="pill soft-violet" href="' + l.lab.hash + '">' + icon('beaker') + esc(l.lab.label) + '</a>' : '') +
      '</div></header>' +
      '<div class="lesson-body">' + body + traps + checklist + '</div>' +
      '<div class="lesson-footer"><button type="button" class="btn ' + (done ? 'btn-ink' : 'btn-primary') + '" data-complete aria-pressed="' + done + '">' + icon('check') + (done ? 'Completed — click to undo' : 'Mark lesson complete') + '</button>' +
      '<span class="small muted">' + esc(dom.name) + ' · ' + esc(dom.weight) + ' of the exam</span></div>' +
      '<div class="lesson-nav">' + (prev ? '<a class="btn btn-outline btn-sm" href="#/learn/' + prev.id + '">' + icon('arrowLeft') + ' ' + lessonNum(prev.id) + ' · ' + esc(prev.title) + '</a>' : '<span></span>') +
      (next ? '<a class="btn btn-outline btn-sm" href="#/learn/' + next.id + '">' + lessonNum(next.id) + ' · ' + esc(next.title) + ' ' + icon('arrowRight') + '</a>' : '<a class="btn btn-outline btn-sm" href="#/practice">' + icon('target') + 'Practice questions ' + icon('arrowRight') + '</a>') + '</div>' +
      '</div>' + footNote();

    wrapView(html);

    function markDone(on) {
      if (on) state.doneLessons[l.id] = true; else delete state.doneLessons[l.id];
      save(); refreshShell();
      view.querySelectorAll('[data-complete]').forEach(function (b) {
        b.classList.toggle('btn-ink', on); b.classList.toggle('btn-primary', !on);
        b.setAttribute('aria-pressed', String(on));
        b.innerHTML = icon('check') + (on ? 'Completed — click to undo' : 'Mark lesson complete');
      });
      const pill = view.querySelector('[data-done-pill]');
      if (pill) pill.outerHTML = on ? '<span class="done-tag" data-done-pill>' + icon('check') + 'Completed</span>' : '<span class="pill" data-done-pill>' + icon('clock') + 'Not marked complete</span>';
      const r = readiness();
      toast(on ? 'Lesson complete — ' + dom.short + ' readiness ' + Math.round(r.domains[d].score * 100) + '%' : 'Lesson reopened');
    }
    view.querySelectorAll('[data-complete]').forEach(function (b) {
      b.addEventListener('click', function () { markDone(!state.doneLessons[l.id]); });
    });
  };

  /* -------------------------------------------------------------------- LABS */
  const LABS = [
    { id: 'vector', label: 'Vector Arena', icon: 'target', title: 'Vector search arena', desc: 'Drag a query vector across six product clusters. Switch cosine, Euclidean and dot metrics, compare exact KNN with a simplified DiskANN approximate search, and watch recall change as you move the query.' },
    { id: 'hybrid', label: 'Hybrid Search', icon: 'layers', title: 'Hybrid search &amp; RRF lab', desc: 'Run BM25-style keyword search, cosine vector search, raw score summing and Reciprocal Rank Fusion on ten outdoor products. Move k and see why ranks beat raw scores.' },
    { id: 'rag', label: 'RAG Pipeline', icon: 'sparkles', title: 'Build the RAG pipeline', desc: 'Six decisions from embedding the question to parsing the model’s answer. Pick an option at each stage — the live T-SQL preview assembles and wrong picks explain what would break.' },
    { id: 'triage', label: 'Security Triage', icon: 'shield', title: 'Security triage', desc: 'Ten real-world scenarios. Choose the control that actually satisfies the requirement — TDE, Always Encrypted, DDM, RLS, permissions, auditing or endpoint security.' },
    { id: 'order', label: 'Query Order', icon: 'sliders', title: 'Logical clause order', desc: 'A valid T-SQL statement with GROUP BY and a window function. Click the clauses into the order SQL Server logically evaluates them, then check your sequence.' },
    { id: 'join', label: 'JOIN Lab', icon: 'database', title: 'The seven joins', desc: 'One Customers table, one Orders table with an orphan row. Flip through INNER, LEFT, RIGHT, FULL, CROSS, SEMI and ANTI joins and watch which rows survive, vanish or fill with NULL.' }
  ];
  DPUI.views.labs = function (view, ctx) {
    const key = (ctx.parts[1] || 'vector').toLowerCase();
    const meta = LABS.find(function (x) { return x.id === key; }) || LABS[0];
    const done = !!state.labsDone[meta.id];
    const tabs = LABS.map(function (x) { return '<a class="lab-tab" role="tab" aria-selected="' + (x.id === meta.id) + '" href="#/lab/' + x.id + '">' + icon(x.icon) + esc(x.label) + '</a>'; }).join('');
    wrapView(
      viewHead('Interactive labs', 'Learn by moving the pieces', 'Six hands-on simulators for the rules the exam loves to test. Each lab marks itself complete when you have explored it; nothing is graded or sent anywhere.',
        '<span class="pill soft-violet" data-lab-status>' + icon('beaker') + (done ? 'Completed' : 'In progress') + '</span>') +
      '<div class="lab-tabs" role="tablist" aria-label="Labs">' + tabs + '</div>' +
      '<div class="card lab-intro"><span class="badge">' + icon(meta.icon) + '</span><div><h2>' + meta.title + '</h2><p>' + meta.desc + '</p></div></div>' +
      '<div data-lab-body></div>' + footNote());
    const body = view.querySelector('[data-lab-body]');
    try {
      const mount = DP.labs[meta.id];
      if (typeof mount === 'function') mount(body, false);
      else body.innerHTML = emptyState('Lab unavailable', 'This lab could not be loaded.', null, null);
    } catch (err) {
      body.innerHTML = '<div class="callout trap"><div><b class="callout-title">Lab hit an error</b><p>' + esc(String(err && err.message || err)) + '</p></div></div>';
    }
  };

  /* ---------------------------------------------------------------- NOT FOUND */
  DPUI.views.notfound = function () {
    wrapView('<div class="lesson-detail" style="padding-top:18px">' + emptyState('This page does not exist', 'The link may be old or mistyped. Head back to the dashboard to pick up the sprint.', '#/home', 'Back to home') + '</div>');
  };

  /* ------------------------------------------------------------------ LAB EVENTS */
  const LAB_NAMES = {};
  LABS.forEach(function (x) { LAB_NAMES[x.id] = x.label; });
  function onLabDone(id) {
    if (!id || state.labsDone[id]) return;
    state.labsDone[id] = true; save(); refreshShell();
    toast('Lab complete: ' + (LAB_NAMES[id] || id));
    const status = viewEl.querySelector('[data-lab-status]');
    if (status) status.innerHTML = icon('beaker') + 'Completed';
  }

  /* --------------------------------------------------------------- copy + shell events */
  document.addEventListener('click', function (e) {
    const btn = e.target.closest ? e.target.closest('[data-copy]') : null;
    if (!btn) return;
    const card = btn.closest('.code-card'), code = card && card.querySelector('pre code');
    if (!code) return;
    copyText(code.textContent || '', function (ok) { toast(ok ? 'Copied to clipboard' : 'Copy failed — select the code and copy manually'); });
  });

  /* -------------------------------------------------------------------- boot */
  DPUI.KEY = KEY;
  DPUI.state = function () { return state; };
  DPUI.save = save;
  DPUI.refreshShell = refreshShell;
  DPUI.render = render;
  DPUI.go = go;
  DPUI.toast = toast;
  DPUI.ring = ring;
  DPUI.readiness = readiness;
  DPUI.domainBars = domainBars;
  DPUI.examCountdown = examCountdown;
  DPUI.todayDay = todayDay;
  DPUI.footNote = footNote;
  DPUI.wrapView = wrapView;
  DPUI.viewHead = viewHead;
  DPUI.emptyState = emptyState;
  DPUI.extAttr = extAttr;
  DPUI.escape = esc;
  DPUI.icons = icon;
  DPUI.SPRINT_START = SPRINT_START;
  DPUI.load = load;
  DPUI.defaults = defaults;
  DPUI.start = function () {
    railEl = document.getElementById('rail'); topbarEl = document.getElementById('topbar');
    viewEl = document.getElementById('view'); overlayEl = document.getElementById('overlay'); toastEl = document.getElementById('toast');
    if (!viewEl) return;
    load();
    topbarEl.addEventListener('click', function (e) {
      const b = e.target.closest ? e.target.closest('#menuBtn') : null;
      if (b) { toggleRail(); }
    });
    railEl.addEventListener('click', function (e) {
      const reset = e.target.closest ? e.target.closest('[data-reset-progress]') : null;
      if (reset) {
        if (window.confirm('Reset all progress? Lessons, sprint ticks, lab completions, quiz stats and missed questions will be cleared.')) {
          const keepDate = state.examDate, d = defaults(); d.examDate = keepDate; d.intensity = state.intensity;
          state = d; save(); refreshShell(); render(); toast('All progress reset');
        }
        return;
      }
      if (e.target.closest && e.target.closest('a')) closeRail();
    });
    railEl.addEventListener('change', function (e) {
      if (e.target && e.target.id === 'exam-date' && e.target.value) {
        state.examDate = e.target.value; save();
        const active = document.activeElement; refreshShell();
        const p = parseHash(); if (!p.parts.length || p.parts[0] === 'home') render();
      }
    });
    overlayEl.addEventListener('click', closeRail);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeRail(); });
    window.addEventListener('dp:lab', function (e) { onLabDone(e.detail && e.detail.id); });
    window.addEventListener('hashchange', function () { render(); window.scrollTo(0, 0); });
    if (!location.hash) { try { history.replaceState(null, '', '#/home'); } catch (err) { /* file:// may refuse */ } }
    render();
  };
  window.DPUI = DPUI;
})();
