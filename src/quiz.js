/* Practice hub, quiz engine (MC + ordering), timed mock, scoring, results. */
(function () {
  'use strict';
  const DP = window.DP, UI = window.DPUI, V = UI.views, esc = DP.esc, fmt = DP.fmt, icon = DP.icon, DOM = DP.domains;
  const QMAP = {};
  DP.questions.forEach(function (q) { QMAP[q.id] = q; });
  function byDomain(d) { return DP.questions.filter(function (q) { return q.domain === d; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function clock(sec) { sec = Math.max(0, Math.floor(sec)); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  let timerId = null;
  UI.clearTimer = function () { if (timerId) { clearInterval(timerId); timerId = null; } };
  const DOM_PILL = { 1: 'soft-cobalt', 2: 'soft-teal', 3: 'soft-violet' };
  const DOM_ICON = { 1: 'layers', 2: 'shield', 3: 'sparkles' };
  const MOCK_PLAN = { 1: 14, 2: 16, 3: 10 };
  const MOCK_MS = 45 * 60 * 1000;

  function missedIds() { return DP.questions.filter(function (q) { return UI.state().missed[q.id]; }).map(function (q) { return q.id; }); }
  /* An order question only counts as answered once the student moves a step or checks it, so its shuffled starting order never inflates progress. */
  function givenOf(s, q) {
    if (q.type === 'order') return (s.touched && s.touched[q.id]) ? s.orders[q.id].slice() : null;
    const a = s.ans[q.id];
    return a === undefined ? null : a;
  }
  function isCorrectGiven(q, given) {
    if (given === null || given === undefined) return false;
    if (q.type === 'order') return Array.isArray(given) && given.length === q.order.length && given.every(function (x, i) { return x === q.order[i]; });
    return given === q.answer;
  }
  function isCorrect(q, s) { return isCorrectGiven(q, givenOf(s, q)); }
  function ansAnswered(s, id) { const q = QMAP[id]; return !!q && givenOf(s, q) !== null; }

  /* ------------------------------------------------------------------ PRACTICE */
  V.practice = function (view) {
    const st = UI.state(), r = UI.readiness();
    const missed = missedIds(), missedN = missed.length;
    const totalA = r.domains[1].attempts + r.domains[2].attempts + r.domains[3].attempts;
    const totalC = r.domains[1].correct + r.domains[2].correct + r.domains[3].correct;
    const acc = totalA ? Math.round(totalC / totalA * 100) : 0;
    const counts = { 1: byDomain(1).length, 2: byDomain(2).length, 3: byDomain(3).length };
    const sess = st.session;
    const mockActive = sess && sess.mode === 'mock';
    const drillActive = sess && sess.mode === 'drill' ? sess.domain : 0;
    const missedActive = sess && sess.mode === 'missed';

    const mockCard = '<article class="mode-card featured"><div class="mode-icon">' + icon('target') + '</div>' +
      '<div class="kicker">Timed · 45 minutes · closed book</div><h3>Full mock exam</h3>' +
      '<p>40 questions weighted like the exam — 14 from Domain 1, 16 from Domain 2, 10 from Domain 3. Navigate freely, flag doubts, and submit before the timer runs out. No feedback until the end.</p>' +
      '<div class="mode-meta"><span class="pill">40 questions</span><span class="pill">45 min</span><span class="pill">Weighted blueprint</span>' + (mockActive ? '<span class="pill soft-coral">' + icon('clock') + 'In progress</span>' : '') + '</div>' +
      '<a class="btn btn-primary" href="#/quiz/mock">' + icon('play') + (mockActive ? 'Resume mock exam' : 'Start the mock exam') + '</a></article>';

    const drillButtons = [1, 2, 3].map(function (d) {
      const active = drillActive === d;
      return '<a class="btn ' + (active ? 'btn-primary' : 'btn-outline') + ' btn-sm" href="#/quiz/drill/' + d + '">' + (active ? icon('play') : icon('target')) + ' D' + d + ' · ' + counts[d] + ' q' + (active ? ' · resume' : '') + '</a>';
    }).join('');
    const drillCard = '<article class="mode-card"><div class="mode-icon teal">' + icon('sliders') + '</div>' +
      '<div class="kicker">Untimed · instant explanations</div><h3>Domain drills</h3>' +
      '<p>Work one domain at a time. Check each answer to see why it is right — and why the trap answers fail — before moving on. Untimed, so take the time to read every explanation.</p>' +
      '<div class="mode-meta"><span class="pill">D1 · ' + counts[1] + ' q</span><span class="pill">D2 · ' + counts[2] + ' q</span><span class="pill">D3 · ' + counts[3] + ' q</span></div>' +
      '<div class="btn-row">' + drillButtons + '</div></article>';

    const missedCard = '<article class="mode-card"><div class="mode-icon violet">' + icon('rotate') + '</div>' +
      '<div class="kicker">Spaced repetition</div><h3>Missed questions</h3>' +
      '<p>Every question you get wrong joins this queue. Answer it correctly in a later drill, mock or review and it leaves. Clear the queue before exam day.</p>' +
      '<div class="mode-meta"><span class="pill ' + (missedN ? 'soft-violet' : '') + '">' + missedN + ' in queue</span>' + (missedActive ? '<span class="pill soft-coral">In progress</span>' : '') + '</div>' +
      (missedN || missedActive
        ? '<a class="btn btn-ink" href="#/quiz/missed">' + icon('rotate') + (missedActive ? 'Resume missed review' : 'Review missed questions') + '</a>'
        : '<span class="btn btn-outline" style="opacity:.55;cursor:default">' + icon('check') + 'Queue is empty</span>') + '</article>';

    const accBars = '<div class="bar-stack" style="margin-top:14px">' + [1, 2, 3].map(function (d) {
      const x = r.domains[d], p = x.attempts ? Math.round(x.acc * 100) : 0;
      return '<div class="bar-row"><span class="bar-label">Domain ' + d + ' accuracy — ' + esc(DOM[d].short) + '</span><span class="bar-value">' + (x.attempts ? p + '% · ' + x.correct + '/' + x.attempts + ' attempts' : 'no attempts yet') + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + p + '%;background:' + DOM[d].color + '"></div></div></div>';
    }).join('') + '</div>';

    const stats = '<section class="card" style="padding:19px 20px"><div class="section-head" style="margin-bottom:9px"><div><h2 style="font-size:20px">Your practice numbers</h2><p>Attempts accumulate across drills, mocks and missed reviews.</p></div></div>' +
      '<div class="pstat-grid"><div class="pstat"><b>' + totalA + '</b><span>question attempts</span></div><div class="pstat"><b>' + acc + '%</b><span>overall accuracy</span></div><div class="pstat"><b>' + (st.mocks || 0) + '</b><span>mocks completed</span></div><div class="pstat"><b>' + missedN + '</b><span>in missed queue</span></div></div>' + accBars + '</section>';

    const tips = '<aside class="card practice-tip-card"><h3>How to practise for DP-800</h3><ul>' +
      '<li><b>Drill first, mock later.</b> Domain drills teach the distinctions (filter vs block predicate, RRF vs raw scores); mock scores mean more once the explanations make sense.</li>' +
      '<li><b>Read every explanation — even on correct answers.</b> A right answer for the wrong reason is a future miss.</li>' +
      '<li><b>Sit the mock closed-book.</b> 45 minutes for 40 questions leaves about a minute each; flag anything slow and come back.</li>' +
      '<li><b>Question the wording.</b> “Must never see plaintext, even from a DBA” is Always Encrypted — not TDE, not DDM.</li>' +
      '<li><b>Use the official practice assessment too.</b> It is linked on the home page and shows Microsoft’s question style.</li>' +
      '</ul></aside>';

    UI.wrapView(
      UI.viewHead('Practice arena', 'Test yourself the way the exam asks', 'Three ways to practise: a timed weighted mock, untimed domain drills with instant explanations, and a missed-questions queue. Every answer updates your readiness estimate and the queue.',
        '<a class="btn btn-outline" href="#/cheat">' + icon('file') + 'Cheat sheet</a><a class="btn btn-outline" href="' + DP.links.practice + '" target="_blank" rel="noopener">' + icon('external') + 'Official practice assessment</a>') +
      '<div class="mode-grid">' + mockCard + drillCard + missedCard + '</div>' +
      '<div class="practice-dash">' + stats + tips + '</div>' + UI.footNote());
  };

  /* --------------------------------------------------------------- QUIZ ENGINE */
  function newSession(mode, domain) {
    const now = Date.now();
    let qids, title, endsAt = 0;
    if (mode === 'mock') {
      qids = [];
      [1, 2, 3].forEach(function (d) {
        const ids = shuffle(byDomain(d).map(function (q) { return q.id; })).slice(0, MOCK_PLAN[d]);
        qids = qids.concat(ids);
      });
      qids = shuffle(qids);
      title = 'Weighted mock exam · 40 questions';
      endsAt = now + MOCK_MS;
    } else if (mode === 'drill') {
      qids = byDomain(domain).map(function (q) { return q.id; });
      title = 'Domain ' + domain + ' drill · ' + DOM[domain].short;
    } else {
      qids = missedIds();
      title = 'Missed questions review';
    }
    const s = { mode: mode, domain: domain || null, title: title, qids: qids, ans: {}, checked: {}, flags: {}, orders: {}, touched: {}, idx: 0, startedAt: now, endsAt: endsAt };
    qids.forEach(function (id) {
      const q = QMAP[id];
      if (q && q.type === 'order') {
        let o = shuffle(q.order.slice());
        if (o.join('|') === q.order.join('|')) o = o.slice(1).concat(o.slice(0, 1));
        s.orders[id] = o;
      }
    });
    return s;
  }
  function sessionMatches(s, mode, domain) {
    return !!s && s.mode === mode && (mode !== 'drill' || s.domain === domain);
  }
  function sessionValid(s) {
    return s && Array.isArray(s.qids) && s.qids.length > 0 && s.qids.every(function (id) { return !!QMAP[id]; }) && typeof s.idx === 'number' && s.idx >= 0 && s.idx < s.qids.length;
  }

  function finishQuiz(auto) {
    UI.clearTimer();
    const st = UI.state(), s = st.session;
    if (!s) return;
    const items = s.qids.map(function (id) {
      const q = QMAP[id];
      const given = givenOf(s, q);
      return { qid: id, given: given, correct: isCorrectGiven(q, given), flagged: !!s.flags[id] };
    });
    const byDomain = { 1: { c: 0, t: 0 }, 2: { c: 0, t: 0 }, 3: { c: 0, t: 0 } };
    let correct = 0;
    items.forEach(function (it) {
      const q = QMAP[it.qid], d = q.domain, ds = st.domainStats[d];
      byDomain[d].t++; if (it.correct) { byDomain[d].c++; correct++; }
      ds.a++; if (it.correct) ds.c++;
      const qs = st.qstats[it.qid] || { a: 0, c: 0 };
      qs.a++; if (it.correct) qs.c++; st.qstats[it.qid] = qs;
      if (it.correct) delete st.missed[it.qid]; else st.missed[it.qid] = true;
      st.attempts++;
    });
    if (s.mode === 'mock') st.mocks = (st.mocks || 0) + 1;
    const total = items.length;
    st.lastResult = {
      when: Date.now(), mode: s.mode, domain: s.domain, title: s.title, total: total, correct: correct,
      pct: total ? Math.round(correct / total * 100) : 0, byDomain: byDomain,
      durationSec: Math.max(1, Math.round((Date.now() - s.startedAt) / 1000)), auto: !!auto, items: items
    };
    st.session = null;
    UI.save(); UI.refreshShell();
    UI.go('#/result');
    if (auto) UI.toast('Time is up — your exam was submitted automatically');
  }

  function requestFinish(s) {
    const pending = s.qids.filter(function (id) { return s.mode === 'mock' ? !ansAnswered(s, id) : !s.checked[id]; }).length;
    if (pending > 0) {
      const msg = s.mode === 'mock'
        ? pending + ' question' + (pending === 1 ? ' is' : 's are') + ' still unanswered. Submit the exam anyway?'
        : pending + ' question' + (pending === 1 ? ' has' : 's have') + ' not been checked yet. Finish and score them as they stand?';
      if (!window.confirm(msg)) return;
    }
    finishQuiz(false);
  }

  V.quiz = function (view, ctx) {
    const st = UI.state();
    const mode = (ctx.parts[1] || '').toLowerCase();
    const domain = Number(ctx.parts[2]);
    if (mode !== 'mock' && mode !== 'drill' && mode !== 'missed') { UI.go('#/practice'); return; }
    if (mode === 'drill' && !(domain >= 1 && domain <= 3)) { UI.go('#/practice'); return; }

    let s = st.session;
    if (s) { s.ans = s.ans || {}; s.orders = s.orders || {}; s.touched = s.touched || {}; s.flags = s.flags || {}; s.checked = s.checked || {}; }
    const matches = sessionMatches(s, mode, domain) && sessionValid(s);
    if (s && !matches) {
      if (!window.confirm('Starting a new quiz will discard your in-progress “' + s.title + '”. Continue?')) { UI.go('#/practice'); return; }
      st.session = null; s = null;
    }
    if (!matches) {
      if (mode === 'missed' && missedIds().length === 0) {
        UI.wrapView(UI.viewHead('Missed questions', 'Nothing in the missed queue', 'Answer questions in a drill or mock and anything you miss lands here automatically.') +
          UI.emptyState('No missed questions yet', 'Take a domain drill or the mock exam. Wrong answers join this queue; a later correct answer clears them.', '#/practice', 'Open Practice') + UI.footNote());
        return;
      }
      s = newSession(mode, mode === 'drill' ? domain : null);
      st.session = s; UI.save();
    }

    view.innerHTML = '<div class="view-enter"><div class="quiz-shell" data-quiz></div></div>' + UI.footNote();
    const shell = view.querySelector('[data-quiz]');
    const isMock = s.mode === 'mock';

    function answeredCount() { return s.qids.filter(function (id) { return ansAnswered(s, id); }).length; }

    function syncAnswerDom() {
      const pct = s.qids.length ? Math.round(answeredCount() / s.qids.length * 100) : 0;
      const bar = shell.querySelector('.quiz-progress span'); if (bar) bar.style.width = pct + '%';
      const pb = shell.querySelector('.quiz-progress'); if (pb) pb.setAttribute('aria-valuenow', String(answeredCount()));
      shell.querySelectorAll('[data-jump]').forEach(function (b) {
        const id = s.qids[Number(b.dataset.jump)];
        b.classList.toggle('answered', ansAnswered(s, id));
      });
      const lbl = shell.querySelector('[data-answered-label]');
      if (lbl) lbl.textContent = answeredCount() + ' of ' + s.qids.length + ' answered';
    }

    function moveOrder(qid, pos, dir) {
      const arr = s.orders[qid], np = pos + (dir === 'up' ? -1 : 1);
      if (np < 0 || np >= arr.length) return;
      const t = arr[pos]; arr[pos] = arr[np]; arr[np] = t;
      s.touched[qid] = true;
      UI.save();
      paint();
      const btn = shell.querySelector('[data-move="' + dir + '"][data-pos="' + np + '"]');
      if (btn && !btn.disabled) btn.focus();
      else {
        const other = shell.querySelector('[data-move="' + (dir === 'up' ? 'down' : 'up') + '"][data-pos="' + np + '"]');
        if (other && !other.disabled) other.focus();
        else { const cb = shell.querySelector('[data-check-answer], [data-next], [data-flag]'); if (cb) cb.focus(); }
      }
    }

    function paint() {
      const q = QMAP[s.qids[s.idx]], total = s.qids.length, i = s.idx, checked = !isMock && !!s.checked[q.id];
      const ans = s.ans[q.id], ok = checked && isCorrect(q, s), flagged = !!s.flags[q.id];
      const done = answeredCount(), pct = total ? Math.round(done / total * 100) : 0;
      const timeTxt = isMock ? clock(Math.max(0, Math.ceil((s.endsAt - Date.now()) / 1000))) : clock((Date.now() - s.startedAt) / 1000);
      const low = isMock && (s.endsAt - Date.now()) <= 300000;

      let bodyHtml = '';
      if (q.type === 'order') {
        const ord = s.orders[q.id];
        bodyHtml = '<p class="quiz-hint">Arrange the steps in the correct order using the arrow buttons (first at the top).</p><div class="order-quiz">' +
          ord.map(function (text, pos) {
            let cls = '';
            if (checked) cls = q.order[pos] === text ? ' correct' : ' wrong';
            return '<div class="order-item' + cls + '"><span class="order-n">' + (pos + 1) + '</span><span class="opt-text">' + fmt(text) + '</span>' +
              '<div class="order-controls"><button type="button" class="mini-btn" data-move="up" data-pos="' + pos + '" aria-label="Move step ' + (pos + 1) + ' up"' + (pos === 0 || checked ? ' disabled' : '') + '>' + icon('arrowUp') + '</button>' +
              '<button type="button" class="mini-btn" data-move="down" data-pos="' + pos + '" aria-label="Move step ' + (pos + 1) + ' down"' + (pos === ord.length - 1 || checked ? ' disabled' : '') + '>' + icon('arrowDown') + '</button></div></div>';
          }).join('') + '</div>';
      } else {
        bodyHtml = '<div class="opt-list" role="radiogroup" aria-label="Answer options">' + q.options.map(function (o, oi) {
          let cls = 'opt';
          if (ans === oi) cls += ' selected';
          if (checked) {
            cls += ' locked';
            if (oi === q.answer) cls += ' correct';
            else if (oi === ans) cls += ' wrong';
          }
          return '<label class="' + cls + '"><input type="radio" name="opt" value="' + oi + '"' + (ans === oi ? ' checked' : '') + (checked ? ' disabled' : '') + '>' +
            '<span class="opt-key">' + String.fromCharCode(65 + oi) + '</span><span class="opt-text">' + fmt(o) + '</span></label>';
        }).join('') + '</div>';
      }

      let explainHtml = '';
      if (checked) {
        let corr = '';
        if (!ok) {
          if (q.type === 'order') corr = '<p><b>Correct order:</b> ' + q.order.map(function (t, k) { return (k + 1) + '. ' + fmt(t); }).join(' → ') + '</p>';
          else corr = '<p><b>Correct answer:</b> ' + String.fromCharCode(65 + q.answer) + '. ' + fmt(q.options[q.answer]) + '</p>';
        }
        explainHtml = '<div class="explain ' + (ok ? 'good' : 'bad') + '" tabindex="-1" data-explain><h4>' + icon(ok ? 'check' : 'x') + (ok ? 'Correct' : 'Not quite') + '</h4>' + corr + '<p>' + fmt(q.explain) + '</p></div>';
      }

      let actions = '';
      const prevBtn = '<button type="button" class="btn btn-outline btn-sm" data-prev' + (i === 0 ? ' disabled' : '') + '>' + icon('arrowLeft') + 'Previous</button>';
      const flagBtn = '<button type="button" class="flag-btn' + (flagged ? ' on' : '') + '" data-flag aria-pressed="' + flagged + '">' + icon('flag') + (flagged ? 'Flagged' : 'Flag for review') + '</button>';
      if (isMock) {
        actions = prevBtn + '<span class="spacer"></span>' + flagBtn +
          (i === total - 1
            ? '<button type="button" class="btn btn-primary" data-finish>' + icon('check') + 'Finish exam</button>'
            : '<button type="button" class="btn btn-primary" data-next>Next question' + icon('arrowRight') + '</button>');
      } else if (checked) {
        actions = prevBtn + '<span class="spacer"></span>' + flagBtn +
          '<button type="button" class="btn btn-primary" data-next>' + (i === total - 1 ? icon('trophy') + 'Finish & see results' : 'Next question' + icon('arrowRight')) + '</button>';
      } else {
        actions = prevBtn + '<span class="spacer"></span>' + flagBtn +
          '<button type="button" class="btn btn-primary" data-check-answer' + (q.type === 'order' || (ans !== undefined && ans !== null) ? '' : ' disabled') + '>' + icon('check') + 'Check answer</button>';
      }

      const dots = s.qids.map(function (id, k) {
        const cls = (k === i ? 'current ' : '') + (ansAnswered(s, id) ? 'answered ' : '') + (s.flags[id] ? 'flagged' : '');
        return '<button type="button" class="' + cls.trim() + '" data-jump="' + k + '" aria-label="Question ' + (k + 1) + (ansAnswered(s, id) ? ', answered' : ', unanswered') + (s.flags[id] ? ', flagged' : '') + '"' + (k === i ? ' aria-current="true"' : '') + '>' + (k + 1) + '</button>';
      }).join('');

      shell.innerHTML =
        '<div class="quiz-top"><a class="btn btn-outline btn-sm" href="#/practice" data-exit>' + icon('arrowLeft') + 'Exit</a><span class="quiz-title">' + esc(s.title) + '</span><span class="quiz-spacer"></span>' +
        '<span class="pill">Question ' + (i + 1) + ' of ' + total + '</span>' +
        '<span class="timer-pill' + (low ? ' low' : '') + '" data-timer title="' + (isMock ? 'Time remaining — auto-submits at 00:00' : 'Elapsed time') + '">' + icon('clock') + '<span data-timer-text>' + timeTxt + '</span></span></div>' +
        '<div class="quiz-progress" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '"><span style="width:' + pct + '%"></span></div>' +
        '<div class="quiz-layout"><section class="quiz-card">' +
        '<div class="quiz-meta"><span class="pill ' + DOM_PILL[q.domain] + '">' + icon(DOM_ICON[q.domain]) + 'Domain ' + q.domain + ' · ' + esc(DOM[q.domain].short) + '</span><span class="pill">' + esc(q.difficulty) + '</span><span class="pill">' + esc(q.topic) + '</span><span class="pill">' + (q.type === 'order' ? icon('sliders') + 'Ordering' : 'Multiple choice') + '</span></div>' +
        '<h2 class="quiz-prompt" id="quiz-prompt">' + fmt(q.prompt) + '</h2>' + bodyHtml + explainHtml + '<div class="quiz-actions">' + actions + '</div></section>' +
        '<aside class="quiz-side"><div class="palette-card"><h4>Question palette</h4><div class="palette">' + dots + '</div>' +
        '<div class="quiz-legend"><span><i style="background:#DDE7FF"></i>answered</span><span><i style="background:#fff;box-shadow:inset 0 0 0 2px #E5A032"></i>flagged</span><span><i style="background:#fff;outline:2px solid var(--cobalt)"></i>current</span></div></div>' +
        '<button type="button" class="btn btn-primary" data-finish>' + (isMock ? icon('check') + 'Finish exam' : icon('trophy') + 'See results') + '</button>' +
        '<button type="button" class="btn btn-outline" data-save-exit>' + icon('arrowLeft') + 'Save &amp; exit</button>' +
        '<p class="small muted" style="margin:2px 4px 0" data-answered-label>' + done + ' of ' + total + ' answered</p>' +
        (isMock ? '<p class="small muted" style="margin:0 4px">The timer keeps running while you are away. Unanswered questions score as wrong.</p>' : '<p class="small muted" style="margin:0 4px">' + (s.mode === 'drill' ? 'Instant feedback after every check.' : 'Correct answers clear a question from the queue.') + '</p>') +
        '</aside></div>';

      /* bind */
      shell.querySelectorAll('input[name="opt"]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          if (checked) return;
          s.ans[q.id] = Number(inp.value); UI.save();
          shell.querySelectorAll('.opt').forEach(function (lab, k) {
            lab.classList.toggle('selected', k === Number(inp.value));
          });
          const cb = shell.querySelector('[data-check-answer]'); if (cb) cb.disabled = false;
          syncAnswerDom();
        });
      });
      shell.querySelectorAll('[data-move]').forEach(function (b) {
        b.addEventListener('click', function () { if (checked) return; moveOrder(q.id, Number(b.dataset.pos), b.dataset.move); });
      });
      const prev = shell.querySelector('[data-prev]');
      if (prev) prev.addEventListener('click', function () { if (s.idx > 0) { s.idx--; UI.save(); paint(); const p = shell.querySelector('[data-prev]'); if (p && p.disabled) { const f = shell.querySelector('[data-flag]'); if (f) f.focus(); } } });
      const next = shell.querySelector('[data-next]');
      if (next) next.addEventListener('click', function () {
        if (s.idx < s.qids.length - 1) { s.idx++; UI.save(); paint(); const pr = shell.querySelector('[data-prev]'); if (pr && !pr.disabled) pr.focus(); }
        else requestFinish(s);
      });
      const flag = shell.querySelector('[data-flag]');
      if (flag) flag.addEventListener('click', function () { s.flags[q.id] = !s.flags[q.id]; if (!s.flags[q.id]) delete s.flags[q.id]; UI.save(); paint(); const f = shell.querySelector('[data-flag]'); if (f) f.focus(); });
      const check = shell.querySelector('[data-check-answer]');
      if (check) check.addEventListener('click', function () {
        if (s.checked[q.id]) return;
        s.checked[q.id] = true;
        if (q.type === 'order') s.touched[q.id] = true;
        UI.save(); paint();
        const nx = shell.querySelector('[data-next]'); if (nx) nx.focus();
      });
      shell.querySelectorAll('[data-jump]').forEach(function (b) {
        b.addEventListener('click', function () { s.idx = Number(b.dataset.jump); UI.save(); paint(); });
      });
      shell.querySelectorAll('[data-finish]').forEach(function (b) { b.addEventListener('click', function () { requestFinish(s); }); });
      shell.querySelectorAll('[data-exit], [data-save-exit]').forEach(function (b) {
        b.addEventListener('click', function () { UI.save(); UI.toast(isMock ? 'Mock paused — the clock is still running' : 'Progress saved — resume any time'); UI.go('#/practice'); });
      });
    }

    paint();

    /* ticking timer (mock counts down and auto-submits; other modes count up) */
    UI.clearTimer();
    timerId = setInterval(function () {
      if (!shell.isConnected) { UI.clearTimer(); return; }
      const cur = UI.state().session;
      if (!cur || cur !== s) { UI.clearTimer(); return; }
      const txt = shell.querySelector('[data-timer-text]');
      if (cur.mode === 'mock') {
        const left = cur.endsAt - Date.now();
        if (txt) txt.textContent = clock(Math.max(0, Math.ceil(left / 1000)));
        const pill = shell.querySelector('[data-timer]'); if (pill) pill.classList.toggle('low', left <= 300000);
        if (left <= 0) finishQuiz(true);
      } else if (txt) txt.textContent = clock((Date.now() - cur.startedAt) / 1000);
    }, 300);
  };

  /* ------------------------------------------------------------------- RESULT */
  function answerText(q, given) {
    if (given === null || given === undefined) return '<span class="muted">Not answered</span>';
    if (q.type === 'order') return fmt(Array.isArray(given) ? given.join(' → ') : String(given));
    return String.fromCharCode(65 + given) + '. ' + fmt(q.options[given] == null ? '' : q.options[given]);
  }
  function correctText(q) {
    if (q.type === 'order') return q.order.map(function (t, i) { return (i + 1) + '. ' + fmt(t); }).join(' → ');
    return String.fromCharCode(65 + q.answer) + '. ' + fmt(q.options[q.answer]);
  }
  V.result = function (view) {
    const st = UI.state(), res = st.lastResult;
    if (!res) {
      UI.wrapView(UI.viewHead('Result', 'No attempt to show yet', 'Finish a drill or the mock exam and your score, domain breakdown and full explanations appear here.') +
        UI.emptyState('Nothing to review yet', 'Take the 40-question mock or a short domain drill first.', '#/practice', 'Open Practice') + UI.footNote());
      return;
    }
    const pct = res.pct, missedN = missedIds().length;
    const verdict = pct >= 80 ? { tone: 'good', label: 'On target', head: 'Practice score is in the exam-ready range' }
      : pct >= 65 ? { tone: 'warn', label: 'Getting close', head: 'Solid pass — tighten the misses to reach 80%+' }
      : { tone: 'bad', label: 'Needs another pass', head: 'Review the explanations, then retake the misses' };
    const kind = res.mode === 'mock' ? 'Mock exam' : res.mode === 'drill' ? 'Domain ' + res.domain + ' drill' : 'Missed review';
    const timeNote = res.mode === 'mock' ? 'Time used ' + clock(res.durationSec) + ' of 45:00' + (res.auto ? ' · auto-submitted' : '') : 'Time ' + clock(res.durationSec);

    const domainBars = '<div class="result-bars">' + [1, 2, 3].map(function (d) {
      const x = res.byDomain[d] || { c: 0, t: 0 }, p = x.t ? Math.round(x.c / x.t * 100) : 0;
      return '<div class="bar-row"><span class="bar-label">D' + d + ' · ' + esc(DOM[d].short) + '</span><span class="bar-value">' + (x.t ? x.c + '/' + x.t + ' · ' + p + '%' : '—') + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + p + '%;background:' + DOM[d].color + '"></div></div></div>';
    }).join('') + '</div>';

    const review = res.items.map(function (it, k) {
      const q = QMAP[it.qid];
      if (!q) return '';
      return '<article class="review-item ' + (it.correct ? 'correct' : 'wrong') + '">' +
        '<div class="quiz-meta"><span class="pill">Q' + (k + 1) + '</span><span class="pill ' + DOM_PILL[q.domain] + '">D' + q.domain + ' · ' + esc(q.topic) + '</span><span class="pill">' + esc(q.difficulty) + '</span>' + (q.type === 'order' ? '<span class="pill">Ordering</span>' : '') + (it.flagged ? '<span class="pill soft-coral">' + icon('flag') + 'Flagged</span>' : '') +
        '<span class="pill ' + (it.correct ? 'soft-teal' : 'soft-coral') + '">' + (it.correct ? icon('check') + 'Correct' : icon('x') + 'Incorrect') + '</span></div>' +
        '<h4>' + fmt(q.prompt) + '</h4>' +
        (it.correct ? '' : '<p class="review-ans bad"><b>Your answer:</b> ' + answerText(q, it.given) + '</p>') +
        '<p class="review-ans good"><b>Correct answer:</b> ' + correctText(q) + '</p>' +
        '<div class="explain"><p>' + fmt(q.explain) + '</p></div></article>';
    }).join('');

    UI.wrapView(
      '<div class="result-shell">' +
      '<div class="result-hero">' + UI.ring(pct, 'practice score', { good: '', warn: '', bad: '' }[verdict.tone] || '') +
      '<div><div class="kicker">' + esc(kind) + ' · ' + new Date(res.when).toLocaleString() + '</div><h2>' + verdict.head + '</h2>' +
      '<p>' + res.correct + ' of ' + res.total + ' correct · ' + timeNote + '. Practice % is not the exam score: DP-800 reports a scaled score from 1 to 1,000 (700 passes), so use 80%+ here as your working target.</p>' +
      '<div class="mode-meta" style="display:flex;flex-wrap:wrap;gap:6px"><span class="pill ' + (verdict.tone === 'good' ? 'soft-teal' : verdict.tone === 'warn' ? 'soft-coral' : 'soft-coral') + '">' + (verdict.tone === 'good' ? icon('trophy') : icon('info')) + verdict.label + '</span><span class="pill">' + res.correct + ' correct</span><span class="pill">' + (res.total - res.correct) + ' missed</span>' + (res.auto ? '<span class="pill">Auto-submitted</span>' : '') + '</div></div></div>' +
      domainBars +
      '<div class="btn-row" style="margin-top:16px">' +
      (missedN ? '<a class="btn btn-primary" href="#/quiz/missed">' + icon('rotate') + 'Retry missed questions (' + missedN + ')</a>' : '') +
      (res.mode === 'mock' ? '<a class="btn btn-outline" href="#/quiz/mock">' + icon('play') + 'Retake the mock</a>' : res.mode === 'drill' ? '<a class="btn btn-outline" href="#/quiz/drill/' + res.domain + '">' + icon('rotate') + 'Redo this drill</a>' : '<a class="btn btn-outline" href="#/practice">' + icon('target') + 'Practice hub</a>') +
      '<a class="btn btn-outline" href="#/learn">' + icon('book') + 'Review lessons</a><a class="btn btn-outline" href="#/cheat">' + icon('file') + 'Cheat sheet</a></div>' +
      '<section class="section"><div class="section-head"><div><div class="kicker">Every question</div><h2>Review the explanations</h2><p>Wrong answers join the missed queue; correct answers clear it. Read the explanation even when you were right.</p></div><span class="pill">' + res.correct + ' / ' + res.total + '</span></div>' +
      '<div class="review-list">' + review + '</div></section></div>' + UI.footNote());
  };
})();
