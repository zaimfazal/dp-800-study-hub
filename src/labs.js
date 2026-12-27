/* Interactive labs: vector arena, hybrid RRF, RAG pipeline, security triage, query order, joins. */
(function () {
  'use strict';
  const DP = window.DP, esc = DP.esc, icon = DP.icon;
  const labs = DP.labs = {};

  function emitLab(id) { DP.emit('lab', { id: id }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* =====================================================================
     VECTOR ARENA (full lab + compact hero version)
     ===================================================================== */
  const VW = 560, VH = 420, VCX = 280, VCY = 210, VSX = 5.4, VSY = 4.4;

  function vDist(metric, a, b) {
    const dot = a.x * b.x + a.y * b.y;
    if (metric === 'euclidean') return Math.hypot(a.x - b.x, a.y - b.y);
    if (metric === 'dot') return -dot; // SQL Server returns the negated dot product so smaller = closer
    const na = Math.hypot(a.x, a.y), nb = Math.hypot(b.x, b.y);
    if (!na || !nb) return 1;
    return 1 - dot / (na * nb);
  }
  function vFmt(metric, n) {
    if (metric === 'euclidean') return n.toFixed(1);
    if (metric === 'dot') return n.toFixed(0);
    return n.toFixed(3);
  }
  const METRIC_LABEL = { cosine: 'cosine', euclidean: 'euclidean', dot: 'dot' };

  function vectorArena(root, compact) {
    const D = DP.vectorData;
    const cats = {};
    Object.keys(D.categories).forEach(function (k) {
      cats[k] = { key: k, name: D.categories[k].name, color: D.categories[k].color, docs: [] };
    });
    D.docs.forEach(function (d) { cats[d.cat].docs.push(d); });
    Object.keys(cats).forEach(function (k) {
      const c = cats[k];
      c.anchor = { x: c.docs.reduce(function (s, d) { return s + d.x; }, 0) / c.docs.length, y: c.docs.reduce(function (s, d) { return s + d.y; }, 0) / c.docs.length };
    });

    const state = { q: { x: 18, y: 20 }, metric: 'cosine', mode: 'exact', k: compact ? 3 : 5, seen: {}, emitted: false };

    let controls = '';
    if (compact) {
      controls = '<div class="arena-controls"><div class="control-group"><span>Metric</span><div class="seg" role="group" aria-label="Distance metric">' +
        ['cosine', 'euclidean', 'dot'].map(function (m) { return '<button type="button" data-metric="' + m + '">' + m + '</button>'; }).join('') +
        '</div></div><button type="button" class="mini-btn" data-reset title="Reset query" aria-label="Reset query">' + icon('rotate') + '</button></div>';
    } else {
      controls = '<div class="arena-controls">' +
        '<div class="control-group"><span>Metric</span><div class="seg" role="group" aria-label="Distance metric">' +
        ['cosine', 'euclidean', 'dot'].map(function (m) { return '<button type="button" data-metric="' + m + '">' + m + '</button>'; }).join('') +
        '</div></div>' +
        '<div class="control-group"><span>Search</span><div class="seg" role="group" aria-label="Search mode">' +
        '<button type="button" data-mode="exact">Exact KNN</button><button type="button" data-mode="ann">ANN · DiskANN</button>' +
        '</div></div>' +
        '<div class="control-group"><label for="va-k">Top-K</label><select id="va-k">' +
        [3, 5, 8].map(function (n) { return '<option value="' + n + '">' + n + '</option>'; }).join('') +
        '</select></div>' +
        '<button type="button" class="btn btn-sm btn-outline" data-reset>' + icon('rotate') + 'Reset query</button>' +
        '</div>';
    }

    root.innerHTML =
      '<div class="arena-svg-wrap"><svg class="arena-svg" viewBox="0 0 ' + VW + ' ' + VH + '" tabindex="0" role="application" aria-label="Two-dimensional vector plot of 18 products in six clusters. Drag the query point, or use arrow keys when the plot is focused."></svg></div>' +
      controls +
      '<div class="legend">' + Object.keys(cats).map(function (k) { return '<span><i style="background:' + cats[k].color + '"></i>' + esc(cats[k].name) + '</span>'; }).join('') + '</div>' +
      '<div class="rank-list" data-list></div>' +
      '<div class="arena-readout" data-readout></div>';

    const svg = root.querySelector('svg');
    const listEl = root.querySelector('[data-list]');
    const readoutEl = root.querySelector('[data-readout]');

    function compute() {
      const q = state.q, metric = state.metric, k = state.k;
      const docs = D.docs.map(function (d) { return { d: d, dist: vDist(metric, q, d) }; });
      const exact = docs.slice().sort(function (a, b) { return a.dist - b.dist || a.d.id - b.d.id; });
      const catRank = Object.keys(cats).map(function (key) { return { key: key, dist: vDist(metric, q, cats[key].anchor) }; })
        .sort(function (a, b) { return a.dist - b.dist; });
      const probeCount = Math.ceil(k / 3);
      const probed = {};
      catRank.slice(0, probeCount).forEach(function (c) { probed[c.key] = true; });
      const candidates = docs.filter(function (x) { return probed[x.d.cat]; }).sort(function (a, b) { return a.dist - b.dist || a.d.id - b.d.id; });
      const annTop = candidates.slice(0, k);
      const exactTop = exact.slice(0, k);
      const annIds = {};
      annTop.forEach(function (x) { annIds[x.d.id] = true; });
      const missed = exactTop.filter(function (x) { return !annIds[x.d.id]; });
      const hitCount = k - missed.length;
      const returned = state.mode === 'exact' ? exactTop : annTop;
      return { exact: exact, exactTop: exactTop, annTop: annTop, returned: returned, probed: probed, probeCount: probeCount, candidates: candidates.length, missed: missed, hitCount: hitCount, probeNames: catRank.slice(0, probeCount).map(function (c) { return cats[c.key].name; }) };
    }

    function px(x) { return VCX + x * VSX; }
    function py(y) { return VCY - y * VSY; }

    function draw(r) {
      let s = '';
      for (let gx = 40; gx <= 520; gx += 80) s += '<line class="grid-line" x1="' + gx + '" y1="14" x2="' + gx + '" y2="406"/>';
      for (let gy = 30; gy <= 390; gy += 60) s += '<line class="grid-line" x1="28" y1="' + gy + '" x2="532" y2="' + gy + '"/>';
      s += '<line class="axis" x1="' + VCX + '" y1="12" x2="' + VCX + '" y2="408"/><line class="axis" x1="26" y1="' + VCY + '" x2="534" y2="' + VCY + '"/>';
      Object.keys(cats).forEach(function (k) {
        const c = cats[k];
        s += '<text x="' + px(c.anchor.x).toFixed(1) + '" y="' + (py(c.anchor.y) - 40).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="800" fill="' + c.color + '" opacity=".72">' + esc(c.name) + '</text>';
      });
      if (state.mode === 'ann') {
        Object.keys(cats).forEach(function (k) {
          if (!r.probed[k]) return;
          const c = cats[k];
          s += '<circle cx="' + px(c.anchor.x).toFixed(1) + '" cy="' + py(c.anchor.y).toFixed(1) + '" r="44" fill="none" stroke="#8DBF3F" stroke-width="1.6" stroke-dasharray="5 5" opacity=".85"/>';
        });
      }
      r.returned.forEach(function (x) {
        s += '<line x1="' + px(state.q.x).toFixed(1) + '" y1="' + py(state.q.y).toFixed(1) + '" x2="' + px(x.d.x).toFixed(1) + '" y2="' + py(x.d.y).toFixed(1) + '" stroke="#9DB0D4" stroke-width="1.3" stroke-dasharray="3 4"/>';
      });
      D.docs.forEach(function (d) {
        const c = cats[d.cat];
        const skipped = state.mode === 'ann' && !r.probed[d.cat];
        s += '<g opacity="' + (skipped ? '.24' : '1') + '">' +
          (skipped ? '<circle cx="' + px(d.x).toFixed(1) + '" cy="' + py(d.y).toFixed(1) + '" r="11" fill="#fff" stroke="' + c.color + '" stroke-width="2" stroke-dasharray="3 3"/>' :
            '<circle cx="' + px(d.x).toFixed(1) + '" cy="' + py(d.y).toFixed(1) + '" r="11" fill="' + c.color + '" stroke="#fff" stroke-width="2"/>' +
            '<text x="' + px(d.x).toFixed(1) + '" y="' + (py(d.y) + 3.6).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="800" fill="#fff">' + d.id + '</text>') +
          '</g>';
      });
      const qx = px(state.q.x).toFixed(1), qy = py(state.q.y).toFixed(1);
      s += '<circle class="query-pulse" cx="' + qx + '" cy="' + qy + '" r="19" fill="none" stroke="#0B1830" stroke-width="2"/>';
      s += '<circle cx="' + qx + '" cy="' + qy + '" r="13" fill="#0B1830" stroke="#C9F73A" stroke-width="3"/>';
      s += '<text x="' + qx + '" y="' + (Number(qy) + 4.2).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#C9F73A">Q</text>';
      s += '<text x="' + qx + '" y="' + (Number(qy) - 20).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="800" fill="#0B1830">query</text>';
      svg.innerHTML = s;
    }

    function renderList(r) {
      listEl.innerHTML = r.returned.map(function (x, i) {
        const c = cats[x.d.cat];
        return '<div class="rank-row' + (i === 0 ? ' hit' : '') + '">' +
          '<span class="rank-pos">' + (i + 1) + '</span>' +
          '<div><div class="rank-title">' + esc(x.d.label) + '</div><div class="rank-text">#' + x.d.id + ' · ' + esc(c.name) + ' · vector (' + x.d.x + ', ' + x.d.y + ')</div></div>' +
          '<div class="rank-metrics"><span class="score-tag' + (i === 0 ? ' lime' : '') + '">' + METRIC_LABEL[state.metric] + ' ' + vFmt(state.metric, x.dist) + '</span></div>' +
          '</div>';
      }).join('');
    }

    function renderReadout(r) {
      const q = state.q;
      if (compact) {
        const top = r.returned[0];
        readoutEl.innerHTML = 'Query (' + q.x.toFixed(0) + ', ' + q.y.toFixed(0) + ') · <b>exact ' + state.metric + '</b> over 18 demo vectors. Nearest: <span class="readout-match">' + esc(top.d.label) + '</span> (' + vFmt(state.metric, top.dist) + '). Drag me — or switch the metric and watch the ranking change.';
        return;
      }
      if (state.mode === 'exact') {
        readoutEl.innerHTML = '<b>Exact KNN (VECTOR_DISTANCE):</b> computed the ' + state.metric + ' distance to all 18 vectors and sorted. The top ' + state.k + ' are guaranteed true nearest neighbours. ' +
          '<span class="muted">Now drag the query to the gap between two clusters, switch to ANN, and compare.</span>';
      } else {
        const recall = r.hitCount / state.k;
        const pct = Math.round(recall * 100);
        const missedTxt = r.missed.length ? ' — missed: <b>' + r.missed.map(function (x) { return esc(x.d.label); }).join(', ') + '</b>.' : '.';
        readoutEl.innerHTML = '<b>ANN (VECTOR_SEARCH + DiskANN index, simplified):</b> probed only the ' + r.probeCount + ' nearest cluster' + (r.probeCount > 1 ? 's' : '') + ' (' + esc(r.probeNames.join(', ')) + ') — ' + r.candidates + ' of 18 vectors computed, ' + (18 - r.candidates) + ' skipped. <b>Recall@' + state.k + ': ' + pct + '%</b> (' + r.hitCount + '/' + state.k + ' true neighbours found)' + missedTxt;
      }
    }

    function update() {
      const r = compute();
      svg.style.touchAction = 'none';
      draw(r);
      renderList(r);
      renderReadout(r);
      root.querySelectorAll('[data-metric]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.metric === state.metric)); });
      root.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)); });
      const kSel = root.querySelector('#va-k');
      if (kSel) kSel.value = String(state.k);
    }

    function noteSeen() {
      if (compact || state.emitted) return;
      state.seen[state.mode] = true;
      if (state.seen.exact && state.seen.ann) { state.emitted = true; emitLab('vector'); }
    }

    function moveQueryFromEvent(e) {
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const sx = (e.clientX - rect.left) / rect.width * VW;
      const sy = (e.clientY - rect.top) / rect.height * VH;
      state.q.x = clamp((sx - VCX) / VSX, -40, 40);
      state.q.y = clamp((VCY - sy) / VSY, -40, 40);
      update();
    }

    let dragging = false;
    svg.addEventListener('pointerdown', function (e) { dragging = true; try { svg.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } moveQueryFromEvent(e); e.preventDefault(); });
    svg.addEventListener('pointermove', function (e) { if (dragging) moveQueryFromEvent(e); });
    svg.addEventListener('pointerup', function () { dragging = false; });
    svg.addEventListener('pointercancel', function () { dragging = false; });
    svg.addEventListener('keydown', function (e) {
      const step = 4;
      if (e.key === 'ArrowLeft') state.q.x = clamp(state.q.x - step, -40, 40);
      else if (e.key === 'ArrowRight') state.q.x = clamp(state.q.x + step, -40, 40);
      else if (e.key === 'ArrowUp') state.q.y = clamp(state.q.y + step, -40, 40);
      else if (e.key === 'ArrowDown') state.q.y = clamp(state.q.y - step, -40, 40);
      else return;
      e.preventDefault();
      update();
    });

    root.querySelectorAll('[data-metric]').forEach(function (b) {
      b.addEventListener('click', function () { state.metric = b.dataset.metric; update(); });
    });
    root.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { state.mode = b.dataset.mode; update(); noteSeen(); });
    });
    const kSel = root.querySelector('#va-k');
    if (kSel) kSel.addEventListener('change', function () { state.k = Number(kSel.value); update(); });
    const resetBtn = root.querySelector('[data-reset]');
    if (resetBtn) resetBtn.addEventListener('click', function () { state.q = { x: 18, y: 20 }; update(); });

    update();
  }

  labs.vector = function (root) {
    root.innerHTML =
      '<div class="lab-grid">' +
      '<section class="lab-panel"><h3>Vector space</h3><p class="panel-sub">Drag the query point (Q) across 18 product embeddings in six clusters. Dashed lines connect it to the returned nearest neighbours.</p><div data-arena></div></section>' +
      '<aside class="lab-panel"><h3>What to notice</h3>' +
      '<ul class="fact-list">' +
      '<li><b>Exact KNN = VECTOR_DISTANCE.</b> Every vector is compared, so the true nearest neighbours always appear. Fine for tens of thousands of rows, slow at millions.</li>' +
      '<li><b>ANN = VECTOR_SEARCH + DiskANN index.</b> This lab models the graph index as “probe only the nearest clusters”. Fewer distance calculations, possible misses.</li>' +
      '<li><b>Recall@K</b> is how many of the exact top-K survived. Move the query to a boundary between clusters and watch recall drop.</li>' +
      '<li><b>Metric changes the answer.</b> Cosine compares direction from the centre, Euclidean compares straight-line position, dot product adds magnitude (returned negated).</li>' +
      '<li><b>Post-filtering:</b> a WHERE on a category runs <i>after</i> TOP_N. That is why the next lab step is over-fetching.</li>' +
      '</ul>' +
      '<hr class="lab-divider"><p class="arena-tip">Try: metric <b>cosine</b> · Top-K <b>5</b> · move Q to (0, 24) between <i>Camping</i> and the centre, then switch <b>Exact KNN → ANN</b> and watch which true neighbour disappears.</p>' +
      '</aside></div><div data-arena-host></div>';
    // Put the arena widget in the left panel, after the intro copy
    vectorArena(root.querySelector('[data-arena]'), false);
    const host = root.querySelector('[data-arena-host]');
    if (host) host.remove();
  };

  labs.heroArena = function (root) { vectorArena(root, true); };

  /* =====================================================================
     HYBRID SEARCH LAB (keyword BM25-lite + vector cosine + RRF)
     ===================================================================== */
  function tokenize(text, stop) {
    return String(text).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/)
      .filter(function (t) { return t && stop.indexOf(t) === -1; })
      .map(function (t) {
        if (t.length > 3 && t.slice(-3) === 'ies') return t.slice(0, -3) + 'y';
        if (t.length > 3 && t.slice(-2) === 'es') return t.slice(0, -2);
        if (t.length > 3 && t.slice(-1) === 's' && t.slice(-2) !== 'ss') return t.slice(0, -1);
        return t;
      });
  }
  function cosine(a, b) {
    const dot = a[0] * b[0] + a[1] * b[1];
    return dot / (Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]));
  }

  labs.hybrid = function (root) {
    const D = DP.hybridData;
    const docTokens = {};
    D.docs.forEach(function (d) { docTokens[d.id] = tokenize(d.title + ' ' + d.text, D.stop); });
    const N = D.docs.length;

    function lexical(queryText) {
      const qTokens = tokenize(queryText, D.stop);
      const terms = qTokens.filter(function (t, i) { return qTokens.indexOf(t) === i; });
      const out = {};
      D.docs.forEach(function (d) {
        let score = 0;
        terms.forEach(function (t) {
          const tf = docTokens[d.id].filter(function (w) { return w === t; }).length;
          if (!tf) return;
          const df = D.docs.filter(function (x) { return docTokens[x.id].indexOf(t) !== -1; }).length;
          const idf = Math.log((N - df + 0.5) / (df + 0.5) + 1);
          score += idf * (tf * 2.2) / (tf + 1.2); // BM25-style saturation, length normalisation omitted for clarity
        });
        out[d.id] = score;
      });
      return out;
    }

    function evaluate(q) {
      const lex = lexical(q.text);
      const kwSorted = D.docs.map(function (d) { return { id: d.id, score: lex[d.id] }; }).filter(function (x) { return x.score > 0; })
        .sort(function (a, b) { return b.score - a.score || a.id - b.id; });
      const kwTop = kwSorted.slice(0, 8);
      const vecSorted = D.docs.map(function (d) { return { id: d.id, sim: cosine(q.vec, d.vec) }; })
        .sort(function (a, b) { return b.sim - a.sim || a.id - b.id; });
      const vecTop = vecSorted.slice(0, 8);
      return { lex: lex, kwTop: kwTop, vecTop: vecTop, vecAll: vecSorted };
    }

    const state = { qid: D.queries[0].id, mode: 'rrf', k: 60, flags: { kMoved: false, qs: {}, modes: {} }, emitted: false };
    state.flags.qs[state.qid] = true;

    root.innerHTML =
      '<div class="lab-grid">' +
      '<section class="lab-panel"><h3>Try a query</h3><p class="panel-sub">Pick a question, choose which ranker(s) to show, and slide k to see how RRF trades off top-rank strength against appearing in both lists.</p>' +
      '<div class="filter-chips" data-queries>' + D.queries.map(function (q, i) { return '<button type="button" class="chip" data-q="' + q.id + '">' + esc(q.text) + '</button>'; }).join('') + '</div>' +
      '<div class="arena-controls"><div class="control-group"><span>Show</span><div class="seg" role="group" aria-label="Ranking to show">' +
      '<button type="button" data-mode="rrf">RRF fusion</button><button type="button" data-mode="keyword">Keyword only</button><button type="button" data-mode="vector">Vector only</button><button type="button" data-mode="raw">Raw score sum</button>' +
      '</div></div><div class="control-group"><label for="hb-k">RRF k = <output data-kout>60</output></label><input id="hb-k" type="range" min="1" max="100" step="1" value="60"></div></div>' +
      '<div class="rank-list" data-list></div><div class="arena-readout" data-readout></div></section>' +
      '<aside class="lab-panel"><h3>Why RRF?</h3>' +
      '<p class="rrf-formula">RRF(doc) = Σ 1 / (k + rank)   ·   k = 60 by default</p>' +
      '<ul class="fact-list">' +
      '<li><b>Keyword list</b> ranks by BM25-style relevance: rare query words that appear in the document score highest. Exact model numbers, SKUs and names shine here.</li>' +
      '<li><b>Vector list</b> ranks by cosine similarity of the query and document vectors: synonyms and paraphrases are found even with no shared words.</li>' +
      '<li><b>RRF adds ranks, not scores.</b> Landing in both lists (say #2 and #1) beats topping only one list (#1 alone).</li>' +
      '<li><b>k controls how sharply top ranks matter.</b> Small k (1–10) lets #1 dominate; k = 60 makes “appears in both lists” the bigger effect.</li>' +
      '<li><b>Raw score sum fails</b> because BM25 lives on a different scale from cosine similarity — flip to “Raw score sum” to see keyword matches swamp the vector signal.</li>' +
      '</ul></aside></div>';

    const listEl = root.querySelector('[data-list]');
    const readoutEl = root.querySelector('[data-readout]');
    const kInput = root.querySelector('#hb-k');
    const kOut = root.querySelector('[data-kout]');

    function doc(id) { for (let i = 0; i < D.docs.length; i++) if (D.docs[i].id === id) return D.docs[i]; return null; }
    function trunc(s, n) { return s.length > n ? s.slice(0, n - 1).trim() + '…' : s; }

    function render() {
      const q = D.queries.filter(function (x) { return x.id === state.qid; })[0];
      const r = evaluate(q);
      const kwRank = {}, vecRank = {};
      r.kwTop.forEach(function (x, i) { kwRank[x.id] = i + 1; });
      r.vecTop.forEach(function (x, i) { vecRank[x.id] = i + 1; });
      const simById = {};
      r.vecAll.forEach(function (x) { simById[x.id] = x.sim; });

      let rows;
      if (state.mode === 'keyword') {
        rows = r.kwTop.map(function (x, i) {
          return { id: x.id, main: 'BM25 ' + x.score.toFixed(2), tags: ['<span class="score-tag cobalt">KW #' + (i + 1) + '</span>'] };
        });
      } else if (state.mode === 'vector') {
        rows = r.vecTop.map(function (x, i) {
          return { id: x.id, main: 'cos ' + x.sim.toFixed(3), tags: ['<span class="score-tag violet">VEC #' + (i + 1) + '</span>'] };
        });
      } else if (state.mode === 'raw') {
        rows = D.docs.map(function (d) { return { id: d.id, raw: r.lex[d.id] + simById[d.id] }; })
          .sort(function (a, b) { return b.raw - a.raw || a.id - b.id; }).slice(0, 8)
          .map(function (x) {
            return { id: x.id, main: 'raw ' + x.raw.toFixed(2), tags: ['<span class="score-tag">BM25 ' + r.lex[x.id].toFixed(2) + '</span>', '<span class="score-tag violet">cos ' + simById[x.id].toFixed(3) + '</span>'] };
          });
      } else {
        rows = D.docs.map(function (d) {
          const kr = kwRank[d.id] || 0, vr = vecRank[d.id] || 0;
          const score = (kr ? 1 / (state.k + kr) : 0) + (vr ? 1 / (state.k + vr) : 0);
          return { id: d.id, kr: kr, vr: vr, score: score };
        }).filter(function (x) { return x.kr || x.vr; })
          .sort(function (a, b) { return b.score - a.score || Math.min(a.kr || 99, a.vr || 99) - Math.min(b.kr || 99, b.vr || 99) || a.id - b.id; })
          .slice(0, 8)
          .map(function (x) {
            const tags = [];
            if (x.kr) tags.push('<span class="score-tag cobalt">KW #' + x.kr + '</span>');
            if (x.vr) tags.push('<span class="score-tag violet">VEC #' + x.vr + '</span>');
            return { id: x.id, main: x.score.toFixed(4), tags: tags };
          });
      }

      if (!rows.length) {
        listEl.innerHTML = '<div class="empty-state" style="padding:18px"><p style="margin:0">No keyword matches for this query — the BM25 list is empty. Vector search alone would still return results.</p></div>';
      } else {
        listEl.innerHTML = rows.map(function (x, i) {
          const d = doc(x.id);
          return '<div class="rank-row' + (i === 0 ? ' hit' : '') + '">' +
            '<span class="rank-pos">' + (i + 1) + '</span>' +
            '<div><div class="rank-title">' + esc(d.title) + '</div><div class="rank-text">' + esc(d.cat) + ' — ' + esc(trunc(d.text, 96)) + '</div></div>' +
            '<div class="rank-metrics"><span class="score-tag' + (i === 0 ? ' lime' : '') + '">' + x.main + '</span>' + x.tags.join('') + '</div>' +
            '</div>';
        }).join('');
      }

      const topName = rows.length ? esc(doc(rows[0].id).title) : '—';
      if (state.mode === 'rrf') {
        const first = rows[0];
        const fr = first ? '<b>' + topName + '</b>' : '—';
        readoutEl.innerHTML = '<b>RRF fusion (k = ' + state.k + '):</b> top result ' + fr + '. Every list a document appears in contributes 1/(k + rank). ' +
          (state.k <= 10 ? 'A small k makes the #1 rank in either list dominate.' : 'With k near 60, a document that appears in both lists gets roughly double the score of one that tops a single list.') +
          ' <span class="muted">Try k = 1 vs k = 60 and compare the order.</span>';
      } else if (state.mode === 'keyword') {
        readoutEl.innerHTML = '<b>Keyword only (BM25-style):</b> ranks documents by matching query words and weights rare words higher. ' +
          (r.kwTop.length ? 'Here it finds ' + r.kwTop.length + ' matching documents.' : 'For this query no document contains any query word, so the keyword list is empty.') +
          ' <span class="muted">Notice that “footwear” in query 1 never appears in the boots description — a keyword search is blind to that synonym.</span>';
      } else if (state.mode === 'vector') {
        readoutEl.innerHTML = '<b>Vector only (cosine similarity):</b> compares the simulated query vector with each document vector. It finds conceptually related items with no shared words, but can promote loosely related items. <span class="muted">Now compare with the RRF list.</span>';
      } else {
        readoutEl.innerHTML = '<b>Raw score sum:</b> BM25 (roughly 1–4 here) is added straight to cosine (0–1), so documents with any keyword match almost always outrank pure semantic matches. <b>Different scales should not be added</b> — that is exactly the problem RRF’s rank-based formula avoids.';
      }

      root.querySelectorAll('[data-q]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.q === state.qid)); });
      root.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === state.mode)); });
      kOut.textContent = String(state.k);
    }

    function checkDone() {
      if (state.emitted) return;
      if (state.flags.kMoved && Object.keys(state.flags.qs).length >= 2) { state.emitted = true; emitLab('hybrid'); }
    }

    root.querySelectorAll('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () { state.qid = b.dataset.q; state.flags.qs[state.qid] = true; checkDone(); render(); });
    });
    root.querySelectorAll('[data-mode]').forEach(function (b) {
      b.addEventListener('click', function () { state.mode = b.dataset.mode; state.flags.modes[state.mode] = true; render(); });
    });
    kInput.addEventListener('input', function () { state.k = Number(kInput.value); state.flags.kMoved = true; checkDone(); render(); });

    render();
  };

  /* =====================================================================
     RAG PIPELINE LAB (6 decision stages with live T-SQL preview)
     ===================================================================== */
  labs.rag = function (root) {
    const stages = DP.ragStages;
    let states, emitted;
    function reset() {
      states = stages.map(function () { return { selected: null, solved: false, clean: true }; });
      emitted = false;
    }
    reset();

    function previewText() {
      const parts = stages.map(function (st, i) {
        const sel = states[i].selected;
        if (sel === null) return '-- Step ' + (i + 1) + ' (' + st.id + '): waiting for your choice';
        return st.options[sel].code;
      });
      return parts.join('\n\n');
    }

    function render() {
      const solved = states.filter(function (s) { return s.solved; }).length;
      const firstTry = states.filter(function (s) { return s.solved && s.clean; }).length;

      let stageHtml = '';
      stages.forEach(function (st, i) {
        const s = states[i];
        let opts = '';
        st.options.forEach(function (o, oi) {
          const sel = s.selected === oi;
          let cls = 'rag-opt';
          if (sel && o.ok) cls += ' correct';
          if (sel && !o.ok) cls += ' wrong';
          if (s.solved && !o.ok) cls += ' locked';
          opts += '<label class="' + cls + '"><input type="radio" name="rag-' + st.id + '" data-stage="' + i + '" data-opt="' + oi + '"' + (sel ? ' checked' : '') + (s.solved ? ' disabled' : '') + '>' +
            '<span><b>' + esc(o.t) + '</b><small>' + esc(o.sub) + '</small></span></label>';
        });
        let fb = '';
        if (s.selected !== null) {
          const o = st.options[s.selected];
          if (o.ok) {
            fb = '<div class="verdict good" style="margin-top:10px;padding:11px 13px"><span class="verdict-label">' + icon('check') + ' Locked in</span><p>' + esc(o.sub) + ' The live preview now shows this step.</p></div>';
          } else {
            fb = '<div class="verdict bad" style="margin-top:10px;padding:11px 13px"><span class="verdict-label">Not quite</span><p>' + esc(o.why) + '</p><p><b>Try another option.</b></p></div>';
          }
        }
        stageHtml += '<div class="rag-card' + (s.solved ? ' solved' : '') + '">' +
          '<h4>' + esc(st.title) + '</h4><p class="rag-sub">' + esc(st.sub) + '</p>' +
          '<div class="rag-check-list">' + opts + '</div>' + fb + '</div>';
      });

      root.innerHTML =
        '<div class="lab-grid">' +
        '<section class="lab-panel"><div class="tri-progress"><span class="lab-progress-chip">' + icon('layers') + ' Solved ' + solved + ' / ' + stages.length + '</span><span class="lab-progress-chip">' + icon('zap') + ' First-try ' + firstTry + ' / ' + stages.length + '</span><span class="tri-count">' + (solved === stages.length ? 'Pipeline complete' : 'Pick one option per step') + '</span></div>' +
        stageHtml +
        '</section>' +
        '<aside class="lab-panel"><h3>Live T-SQL preview</h3><p class="panel-sub">Your choices assemble the real statement pattern. Wrong picks show what would actually happen in the database — change them until every step is green.</p>' +
        '<pre class="json-box" data-preview></pre>' +
        '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn btn-sm btn-outline" data-reset>' + icon('rotate') + 'Reset lab</button></div>' +
        '<hr class="lab-divider"><p class="arena-tip">Remember: the LLM never queries your database. T-SQL retrieves rows, embeds them as JSON context in the prompt, calls the endpoint, checks the status and parses the answer.</p>' +
        '</aside></div>';

      root.querySelector('[data-preview]').textContent = previewText();

      root.querySelectorAll('input[type=radio]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          const si = Number(inp.dataset.stage), oi = Number(inp.dataset.opt);
          const s = states[si];
          if (s.solved) return;
          s.selected = oi;
          if (stages[si].options[oi].ok) {
            s.solved = true;
            if (states.every(function (x) { return x.solved; }) && !emitted) { emitted = true; emitLab('rag'); }
          } else {
            s.clean = false;
          }
          render();
        });
      });
      root.querySelector('[data-reset]').addEventListener('click', function () { reset(); render(); });
    }

    render();
  };

  /* =====================================================================
     SECURITY TRIAGE
     ===================================================================== */
  labs.triage = function (root) {
    const S = DP.securityScenarios;
    let answers = S.map(function () { return null; });
    let i = 0;
    let emitted = false;

    function dots() {
      let h = '';
      S.forEach(function (sc, j) {
        let cls = '';
        if (answers[j] !== null) cls = answers[j] === sc.answer ? 'correct' : 'wrong';
        else if (j === i) cls = 'current';
        h += '<span class="' + cls + '"></span>';
      });
      return h;
    }

    function renderSummary() {
      const score = S.filter(function (sc, j) { return answers[j] === sc.answer; }).length;
      const verdictCls = score >= 8 ? 'good' : score >= 6 ? 'warn' : 'bad';
      const label = score >= 8 ? 'Exam-ready' : score >= 6 ? 'Almost there' : 'Review the lessons';
      const missed = S.map(function (sc, j) { return { sc: sc, ok: answers[j] === sc.answer }; }).filter(function (x) { return !x.ok; });
      root.innerHTML =
        '<div class="lab-panel" style="max-width:760px;margin:0 auto">' +
        '<div class="tri-progress"><div class="tri-dots">' + dots() + '</div><span class="tri-count">Final score</span></div>' +
        '<div class="verdict ' + verdictCls + '"><span class="verdict-label">' + icon(score >= 8 ? 'trophy' : 'info') + ' ' + label + '</span>' +
        '<h4>' + score + ' / ' + S.length + ' scenarios triaged correctly</h4>' +
        '<p>' + (score >= 8 ? 'You can tell the security controls apart under exam wording. Skim any missed rule below and move on.' : 'Re-read lessons 9–10 and retry the ones you missed. Watch for the threat in each scenario: at rest, from the engine, from the presentation layer, or across tenants.') + '</p></div>' +
        (missed.length ? '<h3 style="margin-top:18px">Rules to revisit</h3><div class="review-list">' + missed.map(function (x) {
          return '<div class="review-item wrong"><div class="quiz-meta"><span class="pill soft-cobalt">' + esc(x.sc.area) + '</span></div><h4>' + esc(x.sc.scenario) + '</h4>' +
            '<p class="review-ans bad"><b>Correct answer:</b> ' + esc(x.sc.options[x.sc.answer]) + '</p><p class="review-ans">' + esc(x.sc.explain) + '</p></div>';
        }).join('') + '</div>' : '<p class="muted" style="margin-top:14px">No missed scenarios — every rule applied correctly.</p>') +
        '<div class="btn-row" style="margin-top:16px"><button type="button" class="btn btn-primary" data-restart>' + icon('rotate') + 'Run triage again</button><a class="btn btn-outline" href="#/learn/l09">Review lesson 9</a><a class="btn btn-outline" href="#/learn/l10">Review lesson 10</a></div>' +
        '</div>';
      root.querySelector('[data-restart]').addEventListener('click', function () { answers = S.map(function () { return null; }); i = 0; emitted = false; render(); });
    }

    function render() {
      if (i >= S.length) { renderSummary(); return; }
      const sc = S[i];
      const picked = answers[i];
      const answered = picked !== null;
      const correct = answered && picked === sc.answer;
      let opts = '';
      sc.options.forEach(function (o, oi) {
        let cls = 'tri-option';
        if (answered && oi === sc.answer) cls += ' correct';
        else if (answered && oi === picked) cls += ' wrong';
        opts += '<button type="button" class="' + cls + '" data-opt="' + oi + '"' + (answered ? ' disabled' : '') + '>' + String.fromCharCode(65 + oi) + '. ' + esc(o) + '</button>';
      });
      root.innerHTML =
        '<div class="lab-panel" style="max-width:760px;margin:0 auto">' +
        '<div class="tri-progress"><div class="tri-dots">' + dots() + '</div><span class="tri-count">Scenario ' + (i + 1) + ' / ' + S.length + '</span></div>' +
        '<div class="tri-card"><div class="kicker">' + esc(sc.area) + '</div><div class="tri-scenario">' + esc(sc.scenario) + '</div><p class="tri-q">' + esc(sc.prompt) + '</p>' +
        '<div class="tri-options">' + opts + '</div>' +
        (answered ? '<div class="tri-feedback"><div class="verdict ' + (correct ? 'good' : 'bad') + '"><span class="verdict-label">' + icon(correct ? 'check' : 'x') + (correct ? 'Correct' : 'Not quite') + '</span><h4>' + esc(sc.options[sc.answer]) + '</h4><p>' + esc(sc.explain) + '</p></div></div>' : '') +
        '<div class="tri-actions"><span class="small muted">' + (answered ? 'Read the explanation, then continue.' : 'Choose the control that best fits the scenario.') + '</span>' +
        (answered ? '<button type="button" class="btn btn-primary" data-next>' + (i === S.length - 1 ? 'See results' : 'Next scenario') + icon('arrowRight') + '</button>' : '') +
        '</div></div></div>';

      root.querySelectorAll('[data-opt]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (answers[i] !== null) return;
          answers[i] = Number(b.dataset.opt);
          if (i === S.length - 1 && !emitted) {
            const done = answers.every(function (a) { return a !== null; });
            if (done) { emitted = true; emitLab('triage'); }
          }
          render();
        });
      });
      const next = root.querySelector('[data-next]');
      if (next) next.addEventListener('click', function () { i++; render(); });
    }

    render();
  };

  /* =====================================================================
     QUERY ORDER PUZZLE
     ===================================================================== */
  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  labs.order = function (root) {
    const C = DP.clauseOrder;
    const total = C.tokens.length;
    let placed = [];
    let bank = shuffled(C.tokens.map(function (t) { return t.id; }));
    let checked = null; // null | { allCorrect, results:[bool] }
    let solved = false, emitted = false;

    function tok(id) { return C.tokens.filter(function (t) { return t.id === id; })[0]; }

    function render() {
      let slots = '';
      for (let k = 0; k < total; k++) {
        if (placed[k]) {
          const t = tok(placed[k]);
          let cls = 'order-token placed';
          if (checked) cls += checked.results[k] ? ' correct' : ' wrong';
          slots += '<button type="button" class="' + cls + '" data-remove="' + k + '"' + (checked && checked.allCorrect ? ' disabled' : '') + ' title="Click to remove"><span class="tok-n">' + (k + 1) + '</span>' + esc(t.text) + '</button>';
        } else {
          slots += '<span class="order-empty">' + (k + 1) + ' · empty slot</span>';
        }
      }
      const bankHtml = bank.map(function (id) {
        return '<button type="button" class="order-token" data-add="' + id + '"' + (placed.length >= total || (checked && checked.allCorrect) ? ' disabled' : '') + '>' + esc(tok(id).text) + '</button>';
      }).join('');

      let feedback = '';
      if (checked) {
        if (checked.allCorrect) {
          feedback = '<div class="verdict good" style="margin-top:12px"><span class="verdict-label">' + icon('trophy') + ' Perfect</span><h4>That is SQL’s logical processing order</h4><p>FROM → WHERE → GROUP BY → HAVING → SELECT (window functions) → ORDER BY. Because WHERE runs before SELECT, a window function cannot be filtered there — compute it in a CTE and filter the outer query. ORDER BY is the only clause that can use SELECT aliases.</p></div>';
        } else {
          const right = checked.results.filter(Boolean).length;
          feedback = '<div class="verdict warn" style="margin-top:12px"><span class="verdict-label">' + icon('info') + ' Not yet</span><h4>' + right + ' of ' + total + ' clauses are in the right position</h4><p>Green = correct position, red = wrong position. Click a placed clause to send it back, then check again.</p></div>';
        }
      }

      const explain = '<details class="disclosure"' + (checked ? ' open' : '') + '><summary>Why each clause sits where it does</summary><div class="disc-body"><ol style="margin:0;padding-left:19px;font-size:13px;line-height:1.6">' +
        C.tokens.slice().sort(function (a, b) { return a.order - b.order; }).map(function (t) { return '<li><b>' + esc(t.text) + '</b> — ' + esc(t.why) + '</li>'; }).join('') +
        '</ol></div></details>';

      root.innerHTML =
        '<div class="lab-grid">' +
        '<section class="lab-panel"><h3>Put the clauses in logical order</h3><p class="order-help">Click a clause to place it in the next open slot; click a placed clause to send it back. The statement is valid T-SQL — the question is which part the engine evaluates first.</p>' +
        '<div class="order-zone-label">Query clauses (shuffled)</div><div class="order-bank">' + (bankHtml || '<span class="order-empty">All clauses placed — check your order.</span>') + '</div>' +
        '<div class="order-zone-label">Logical processing order (first → last)</div><div class="order-slots' + (placed.length === total ? ' filled' : '') + '">' + slots + '</div>' +
        feedback +
        '<div class="btn-row" style="margin-top:12px"><button type="button" class="btn btn-primary" data-check' + (placed.length < total || (checked && checked.allCorrect) ? ' disabled' : '') + '>' + icon('check') + 'Check order</button><button type="button" class="btn btn-outline" data-reset>' + icon('rotate') + 'Shuffle &amp; reset</button></div>' +
        '<div style="margin-top:12px">' + explain + '</div>' +
        '</section>' +
        '<aside class="lab-panel"><h3>The statement in question</h3><p class="panel-sub">A mix of GROUP BY and a window function — placed here to tempt you into evaluating SELECT too early.</p>' +
        DP.codeCard(C.prompt, 'T-SQL') +
        '<hr class="lab-divider"><ul class="fact-list"><li><b>Why it matters:</b> WHERE cannot see SELECT aliases or window functions, HAVING needs GROUP BY, and ORDER BY runs last.</li><li><b>Exam wording:</b> “filter on ROW_NUMBER() = 1” → wrap the query in a CTE, then filter outside.</li><li><b>Correlated subqueries</b> are conceptually evaluated per outer row, though the optimizer often turns them into joins.</li></ul></aside></div>';

      root.querySelectorAll('[data-add]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (checked && checked.allCorrect) return;
          const id = b.dataset.add;
          bank = bank.filter(function (x) { return x !== id; });
          placed.push(id);
          checked = null;
          render();
        });
      });
      root.querySelectorAll('[data-remove]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (checked && checked.allCorrect) return;
          const k = Number(b.dataset.remove);
          const id = placed[k];
          placed.splice(k, 1);
          bank.push(id);
          checked = null;
          render();
        });
      });
      const checkBtn = root.querySelector('[data-check]');
      if (checkBtn) checkBtn.addEventListener('click', function () {
        if (placed.length < total) return;
        const results = placed.map(function (id, k) { return tok(id).order === k + 1; });
        const allCorrect = results.every(Boolean);
        checked = { allCorrect: allCorrect, results: results };
        if (allCorrect && !emitted) { emitted = true; emitLab('order'); }
        render();
      });
      root.querySelector('[data-reset]').addEventListener('click', function () {
        placed = []; bank = shuffled(C.tokens.map(function (t) { return t.id; })); checked = null; render();
      });
    }

    render();
  };

  /* =====================================================================
     JOIN LAB
     ===================================================================== */
  labs.join = function (root) {
    const D = DP.joinData;
    const viewed = {};
    let emitted = false;
    let type = 'inner';

    function rowsFor(t) {
      const C = D.customers, O = D.orders;
      let rows = [];
      if (t === 'inner') {
        C.forEach(function (c) { O.forEach(function (o) { if (o.customerID === c.id) rows.push({ c: c, o: o }); }); });
      } else if (t === 'left') {
        C.forEach(function (c) {
          const m = O.filter(function (o) { return o.customerID === c.id; });
          if (m.length) m.forEach(function (o) { rows.push({ c: c, o: o }); });
          else rows.push({ c: c, o: null });
        });
      } else if (t === 'right') {
        O.forEach(function (o) {
          const c = C.filter(function (x) { return x.id === o.customerID; })[0];
          rows.push({ c: c || null, o: o });
        });
      } else if (t === 'full') {
        C.forEach(function (c) {
          const m = O.filter(function (o) { return o.customerID === c.id; });
          if (m.length) m.forEach(function (o) { rows.push({ c: c, o: o }); });
          else rows.push({ c: c, o: null });
        });
        O.forEach(function (o) {
          if (o.customerID === null || !C.some(function (c) { return c.id === o.customerID; })) rows.push({ c: null, o: o });
        });
      } else if (t === 'cross') {
        C.forEach(function (c) { O.forEach(function (o) { rows.push({ c: c, o: o }); }); });
      } else if (t === 'semi') {
        C.forEach(function (c) { if (O.some(function (o) { return o.customerID === c.id; })) rows.push({ c: c, o: null }); });
      } else if (t === 'anti') {
        C.forEach(function (c) { if (!O.some(function (o) { return o.customerID === c.id; })) rows.push({ c: c, o: null }); });
      }
      return rows;
    }

    function render() {
      const def = D.types.filter(function (x) { return x.id === type; })[0];
      const rows = rowsFor(type);
      const isWho = type === 'semi' || type === 'anti';

      let body = '';
      rows.forEach(function (r) {
        const missingSide = (r.c === null || (r.o === null && !isWho));
        if (isWho) {
          body += '<tr><td>' + r.c.id + '</td><td>' + esc(r.c.name) + '</td></tr>';
        } else {
          body += '<tr' + (missingSide ? ' class="row-null"' : '') + '>' +
            '<td>' + (r.c ? r.c.id : '<span class="null-tag">NULL</span>') + '</td>' +
            '<td>' + (r.c ? esc(r.c.name) : '<span class="null-tag">NULL</span>') + '</td>' +
            '<td>' + (r.o ? r.o.id : '<span class="null-tag">NULL</span>') + '</td>' +
            '<td>' + (r.o ? r.o.amount : '<span class="null-tag">NULL</span>') + '</td></tr>';
        }
      });

      const custRows = D.customers.map(function (c) {
        const has = D.orders.some(function (o) { return o.customerID === c.id; });
        return '<div class="join-row ' + (has ? 'matched' : 'unmatched') + '"><span>' + c.id + '</span><span>' + esc(c.name) + '</span></div>';
      }).join('');
      const orderRows = D.orders.map(function (o) {
        const has = o.customerID !== null && D.customers.some(function (c) { return c.id === o.customerID; });
        return '<div class="join-row ' + (has ? 'matched' : 'unmatched') + '"><span>' + o.id + '</span><span>' + (o.customerID === null ? 'NULL' : o.customerID) + ' · $' + o.amount + '</span></div>';
      }).join('');

      root.innerHTML =
        '<div class="lab-grid">' +
        '<section class="lab-panel"><h3>Pick a join type</h3><p class="panel-sub">Same two tables, seven ways to combine them. Watch which rows appear, disappear or get NULL padding.</p>' +
        '<div class="join-switch" role="group" aria-label="Join type">' + D.types.map(function (x) { return '<button type="button" data-type="' + x.id + '" aria-pressed="' + (x.id === type) + '">' + esc(x.label) + '</button>'; }).join('') + '</div>' +
        '<div class="join-legend"><span><i style="background:#D9F0B4"></i>row has a join partner</span><span><i style="background:#FAD9D0"></i>row has no partner (NULL padded or excluded)</span></div>' +
        '<div class="join-tables"><div class="join-table"><h4>Customers (5 rows)</h4>' + custRows + '</div><div class="join-table"><h4>Orders (6 rows · order 106 has NULL CustomerID)</h4>' + orderRows + '</div></div>' +
        DP.codeCard(def.sql, def.label) +
        '</section>' +
        '<aside class="lab-panel"><div class="arena-top"><h3>Result set</h3><span class="pill soft-cobalt">' + rows.length + ' row' + (rows.length === 1 ? '' : 's') + '</span></div>' +
        '<p class="panel-sub">' + esc(def.rule) + '</p>' +
        '<div class="table-wrap"><table class="ref"><thead><tr>' + (isWho ? '<th>CustomerID</th><th>Name</th>' : '<th>CustomerID</th><th>Name</th><th>OrderID</th><th>Amount</th>') + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
        '<hr class="lab-divider"><ul class="fact-list"><li><b>NULL rule:</b> unmatched sides are padded with NULLs; a NULL join key never equals anything, which is why order 106 never matches.</li><li><b>SEMI / ANTI</b> are done in T-SQL with <code class="inline">EXISTS</code> / <code class="inline">NOT EXISTS</code> — they return each left row at most once, and <code class="inline">NOT EXISTS</code> is NULL-safe (unlike <code class="inline">NOT IN</code>).</li><li><b>CROSS JOIN</b> returns 5 × 6 = 30 rows with no ON clause — a Cartesian product, not a lookup.</li></ul>' +
        '</aside></div>';

      root.querySelectorAll('[data-type]').forEach(function (b) {
        b.addEventListener('click', function () {
          type = b.dataset.type;
          viewed[type] = true;
          if (!emitted && D.types.every(function (x) { return viewed[x.id]; })) { emitted = true; emitLab('join'); }
          render();
        });
      });
    }

    viewed[type] = true;
    render();
  };
})();
