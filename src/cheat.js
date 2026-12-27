/* One-page cheat sheet: numbers, rules, traps, print + copy-as-markdown. */
(function () {
  'use strict';
  const DP = window.DP, UI = window.DPUI, V = UI.views, esc = DP.esc, fmt = DP.fmt, icon = DP.icon, DOM = DP.domains;

  function card(id, title, iconName, sub, body, extra) {
    return '<section class="cheat-card' + (extra ? ' ' + extra : '') + '" data-cheat="' + id + '" data-title="' + esc(title) + '">' +
      '<h3>' + icon(iconName) + esc(title) + '</h3>' + (sub ? '<p class="cheat-sub">' + esc(sub) + '</p>' : '') + body + '</section>';
  }
  function facts(list) { return '<ul class="fact-list">' + list.map(function (x) { return '<li><span>' + fmt(x) + '</span></li>'; }).join('') + '</ul>'; }

  function marks() {
    const r = UI.readiness();
    const rows = [1, 2, 3].map(function (d) {
      const x = r.domains[d], p = Math.round(x.score * 100);
      return '<div class="bar-row"><span class="bar-label">D' + d + ' · ' + esc(DOM[d].short) + ' · ' + esc(DOM[d].weight) + '</span><span class="bar-value">' + p + '% ready</span>' +
        '<div class="bar-track"><div class="bar-fill" style="width:' + p + '%;background:' + DOM[d].color + '"></div></div></div>';
    }).join('');
    return '<div class="bar-stack">' + rows + '</div>';
  }

  function content() {
    const cards = [];
    cards.push(card('exam', 'Exam numbers', 'target', 'Microsoft DP-800 · SQL AI Developer Associate', '<div class="numbers-grid">' +
      '<div class="num-card"><b>120</b><span>minutes</span></div><div class="num-card"><b>700</b><span>passing score, scaled 1–1,000</span></div>' +
      '<div class="num-card"><b>35–40%</b><span>Domain 1 weight</span></div><div class="num-card"><b>35–40%</b><span>Domain 2 weight</span></div>' +
      '<div class="num-card"><b>25–30%</b><span>Domain 3 weight</span></div><div class="num-card"><b>3 / 11</b><span>learning paths / modules in DP-800T00</span></div>' +
      '<div class="num-card"><b>Pearson VUE</b><span>delivery · proctored</span></div><div class="num-card"><b>18h 22m</b><span>official course duration</span></div></div>' +
      '<div class="source-links"><a href="' + DP.links.guide + '" target="_blank" rel="noopener">Study guide</a><a href="' + DP.links.course + '" target="_blank" rel="noopener">DP-800T00 course</a><a href="' + DP.links.practice + '" target="_blank" rel="noopener">Practice assessment</a><a href="' + DP.links.sandbox + '" target="_blank" rel="noopener">Exam sandbox</a></div>'));

    cards.push(card('route', 'Your route so far', 'layers', 'Live readiness estimate from your saved progress', marks() +
      '<p class="small muted" style="margin-top:10px">Estimate = 40% lesson coverage + 40% practice accuracy + 20% questions seen, weighted 37.5 / 37.5 / 25 across domains. Aim for 80%+ before exam day.</p>'));

    cards.push(card('d1', 'Domain 1 — Design & develop', 'book', '35–40% · tables, indexes, JSON, programmability, advanced T-SQL, AI-assisted development', facts([
      '**Clustered index** defines physical row order (one per table); **nonclustered** is a separate structure keyed to the row locator and may include columns.',
      '**Columnstore** is column-oriented, compressed, and built for analytics; rowgroups hold up to ~1 million rows and the **tuple mover** compacts them.',
      '**Temporal** tables keep history automatically (`GENERATED ALWAYS AS ROW START/END`, `SYSTEM_VERSIONING = ON`); **ledger** tables are append-only and tamper-evident; **graph** tables use `NODE` / `EDGE` with `MATCH` and `SHORTEST_PATH`; **memory-optimized** tables serve high-throughput OLTP.',
      '**PK / FK / UNIQUE / CHECK / DEFAULT** enforce integrity declaratively. Prefer constraints over application checks. `IDENTITY` is per-table; `SEQUENCE` shares one number series across tables.',
      '`JSON_VALUE` returns one scalar; `JSON_QUERY` returns an object or array. `ISJSON` validates. The `json` type is native in SQL Server 2025. Index JSON paths with computed columns.',
      '**Partitioning** needs a partition function, scheme and aligned indexes; the partition key must be part of the clustered key. **Partition elimination** only happens when the predicate is SARGable on the key.',
      'Views: list columns explicitly and use `WITH CHECK OPTION` when modifying through the view; `SCHEMABINDING` blocks changes to referenced objects. Inline TVFs usually outperform multi-statement TVFs.',
      'Triggers: `AFTER` runs after the change; `INSTEAD OF` replaces it. Use the `inserted` and `deleted` pseudo-tables — never assume one row.',
      'Error handling: `SET XACT_ABORT ON`, `BEGIN TRY` / `BEGIN CATCH`, test `XACT_STATE()` before `COMMIT`/`ROLLBACK`, then `THROW`. `THROW` re-raises and requires the preceding statement to end with a semicolon; `RAISERROR` cannot re-raise the original error cleanly.',
      'Window functions: `ROW_NUMBER` (unique, ties broken), `RANK` (ties share next rank skipped), `DENSE_RANK` (no gaps), `NTILE(n)`, `LAG`/`LEAD`. Window functions run **after** `WHERE` and **after** `GROUP BY`, before `ORDER BY`.',
      '`GROUPING SETS`, `ROLLUP`, `CUBE` produce subtotals; `GROUPING_ID()` tells which columns are aggregated. `PIVOT` rotates rows to columns; `UNPIVOT` is not its exact inverse for NULLs.',
      '`MERGE` can insert, update and delete in one statement — but watch concurrency and duplicate source rows. `CROSS APPLY` / `OUTER APPLY` run a correlated table-valued expression per left row.',
      'Recursive CTEs need an anchor member, a recursive member, `UNION ALL` (not `UNION`), and a terminating condition; `OPTION (MAXRECURSION n)` caps loops (default 100).',
      'Regex / fuzzy / graph and AI-assisted (Copilot) development complete the official module set. Copilot drafts and explains; you still review every suggestion.'
    ])));

    cards.push(card('d2', 'Domain 2 — Secure, optimize & deploy', 'shield', '35–40% · security, performance, CI/CD, Data API Builder, Azure integration', facts([
      '**TDE** encrypts the database at rest — pages, backup and log — transparently to clients. The database encryption key (DEK) is protected by a server certificate or key vault key. A DBA with server access can still read data.',
      '**Always Encrypted** encrypts in the client driver; ciphertext never appears in plaintext on the server. Deterministic encryption supports equality lookups; randomized supports none. Column master key / column encryption key. A DBA cannot read plaintext — but range comparisons and some SQL operations are limited.',
      '**Dynamic data masking (DDM)** masks output for non-privileged users — never a security boundary, because an admin can unmask and predicates can infer values.',
      '**Row-level security (RLS)** = inline table-valued function predicate + security policy. `FILTER PREDICATE` hides rows from reads; `BLOCK PREDICATE AFTER insert/update` rejects writes; `BEFORE` checks existing rows. Use `SESSION_CONTEXT` for the tenant/user id.',
      '**Permissions**: `GRANT` / `DENY` / `REVOKE` at server, database, schema and object scope. `DENY` wins over `GRANT`. Prefer roles and least privilege. `EXECUTE AS` changes context; ownership chaining skips permission checks on objects with the same owner.',
      '**Auditing**: SQL Server Audit (server/database audit specification) and Microsoft Defender for SQL. Write audits to a tamper-resistant target (file, Security log, Log Analytics).',
      '**Isolation levels**: READ UNCOMMITTED (dirty reads, `NOLOCK`); READ COMMITTED (default); REPEATABLE READ (stops non-repeatable reads, still allows phantoms); SERIALIZABLE (range locks, no phantoms); SNAPSHOT (row versioning in tempdb, readers don’t block writers). RCSI = READ COMMITTED using row versioning.',
      '**Deadlocks**: choose a **victim** (often the cheapest transaction) — the cure is short, consistent-access-order transactions and good indexing, not `NOLOCK`.',
      '**Performance**: set SARGable predicates (no functions/leading wildcards on indexed columns), keep statistics fresh, review actual execution plans and `Query Store` (regressions, forced plans, top resource consumers), read wait stats, and fix parameter sniffing with better stats/indexing, `OPTIMIZE FOR`, or `RECOMPILE` as a last resort.',
      '**CI/CD**: declarative `.sqlproj` changes commit to a feature branch; build validates and produces a `.dacpac` (`dotnet build` / pipeline); `SqlPackage` `DeployReport` previews, `Publish` applies; approvals gate production. Never hand-edit production.',
      '**Data API Builder (DAB)**: config file defines the database, entities and REST/GraphQL endpoints, with role-based permissions and authorization policies — no hand-written API layer. **Change events / monitoring** complete the Azure integration module.'
    ])));

    cards.push(card('d3', 'Domain 3 — AI capabilities', 'sparkles', '25–30% · external models, embeddings, vector search, hybrid search, RAG', facts([
      '**External model** metadata is created in SQL (`CREATE EXTERNAL MODEL`), pointing at an OpenAI-compatible or Azure AI endpoint with a credential; then call it from T-SQL (`AI_GENERATE_EMBEDDINGS`) — no client glue code.',
      '**Embeddings** are high-dimensional float vectors (common dimension 1536) stored in a `VECTOR(n)` column. Generate one for the question at query time with the **same model and settings** used for the stored rows, or similarity is meaningless.',
      '**Chunking**: split long documents into overlapping chunks, embed each, store chunk text + vector + source id. Smaller chunks sharpen retrieval but can lose context; keep chunks fresh when sources change.',
      '**Exact search**: `VECTOR_DISTANCE(\'cosine\' | \'euclidean\' | \'dot\', query, column)` compares the query against **every** row — accurate, O(n). Perfect for small or filtered sets.',
      '**Approximate (ANN) search**: create a **DiskANN** vector index (single vector column, base table with a clustered integer PK and no other indexes, at least ~100 non-NULL vectors; set `METRIC = \'cosine\'` / `\'euclidean\'` / `\'dot\'`) and query with `VECTOR_SEARCH(...)`. Sub-linear and fast at scale, but can miss true nearest neighbours.',
      '**Filtering**: apply a selective `WHERE` before exact search, or over-fetch ANN candidates and re-rank; never rely on post-filtering an ANN top-k for strict accuracy.',
      '**Full-text search** scores keyword matches with **BM25** and supports inflectional forms, proximity and weights. `FULLTEXT INDEX` needs a unique key column and a catalog.',
      '**Hybrid search**: run keyword and vector searches, then fuse ranks with **RRF**: `score(item) = Σ 1 / (k + rank)` across lists, `k = 60` default. Rank-based, so incomparable raw scores never need normalising; appearing high in both lists wins.',
      '**Retrieval metrics**: precision (returned that are relevant), recall (relevant that were returned), MRR (rank of first relevant hit), Recall@k (relevant items found in top-k).',
      '**RAG pipeline**: embed the user question → retrieve top-k rows (vector / keyword / hybrid) → shape rows as JSON (`FOR JSON`) → build messages/payload (`JSON_OBJECT`, `JSON_ARRAY`) → call the chat model (`sp_invoke_external_rest_endpoint`) → check status and parse the answer (`JSON_VALUE`). Ground the prompt in retrieved rows and tell the model to say when context is missing.',
      '`sp_invoke_external_rest_endpoint` runs inside SQL; protect secrets with database-scoped credentials and handle non-200 responses before parsing.'
    ])));

    cards.push(card('traps', 'Top exam traps', 'alert', 'The distractors Microsoft leans on', facts([
      '**700 is a scaled score**, not 70% correct. Don’t confuse the two; target 80%+ in practice as a safety margin.',
      '“Must never expose plaintext to a DBA” → **Always Encrypted**, not TDE, DDM or column-level encryption with symmetric keys managed by the DBA.',
      '“Hide rows by tenant, including writes” → RLS **block predicate**, not just a filter predicate, and not permissions.',
      '“Fast nearest-neighbour search over millions of vectors” → **DiskANN index + `VECTOR_SEARCH`**; “exact for a filtered subset” → `VECTOR_DISTANCE`.',
      '“Combine keyword and vector results” → **RRF on ranks**; summing raw BM25 scores and cosine distances is the trap.',
      '“Occasional wrong nearest neighbour is unacceptable” → exact search; ANN trades recall for speed.',
      '“Stop phantoms” → **SERIALIZABLE** (or a suitable constraint); REPEATABLE READ only stops non-repeatable reads.',
      '“Preview changes before publish” → `SqlPackage` **DeployReport**; build produces the `.dacpac`.',
      '“Function on an indexed column kills the index” → rewrite the predicate SARGably, don’t just add an index hint.',
      '“One error-handling block” → `XACT_ABORT ON`, `TRY/CATCH`, `XACT_STATE()`, `THROW`; `RAISERROR` and swallowed errors are the distractors.'
    ]), 'dump-card'));

    cards.push(card('order', 'Clauses & pipeline order', 'sliders', 'Logical order SQL Server evaluates a SELECT', '<div class="kv-list">' +
      [['1. FROM / JOIN', 'Choose and combine source rows'], ['2. WHERE', 'Filter rows before grouping'], ['3. GROUP BY', 'Collapse rows into groups'], ['4. HAVING', 'Filter groups'], ['5. SELECT', 'Compute expressions and window functions'], ['6. DISTINCT', 'Remove duplicate projected rows'], ['7. ORDER BY', 'Sort the final result (TOP/OFFSET see it too)'], ['8. RAG call', 'Embed question → retrieve rows → FOR JSON → JSON_OBJECT/JSON_ARRAY payload → sp_invoke_external_rest_endpoint → check status + JSON_VALUE']].map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</div>'));

    cards.push(card('final', 'Final 24 hours', 'check', 'Print this page and tick these off', facts([
      'Printer-friendly: this sheet uses a print stylesheet — print it from here.',
      'Skim your three weakest lessons (lowest bars above) rather than rereading everything.',
      'Retry the **missed questions** queue until it is empty, then redo one domain drill for the weakest domain.',
      'Sit one final timed mock if you have the energy; stop and rest if scores are already 80%+.',
      'Confirm appointment time, ID, quiet room, camera and internet for Pearson VUE online proctoring — or your test-centre route.',
      'Try the exam sandbox (`aka.ms/examdemo`) so the interface is familiar, and re-read the live study guide in case scope changed since Dec 15, 2026.'
    ])));

    return '<div class="cheat-toolbar no-print"><div class="btn-row"><button type="button" class="btn btn-primary btn-sm" data-print>' + icon('printer') + 'Print / Save as PDF</button>' +
      '<button type="button" class="btn btn-outline btn-sm" data-copy-md>' + icon('copy') + 'Copy as Markdown</button></div>' +
      '<span class="pill">' + icon('file') + 'One page · print-ready</span></div>' +
      '<div class="cheat-grid" data-cheat-grid>' + cards.join('') + '</div>' +
      '<div class="verify-note"><b>Verify before exam day.</b> Facts here follow Microsoft Learn and the official DP-800 study guide as published December 2026; the live guide (updated Dec 15, 2026) is headed “Skills measured as of January 14, 2027” and lists one minor RAG-related change. Microsoft can revise objectives, so confirm the current study guide when you schedule or reschedule. Practice scores in this app are raw percentages, not the scaled 1–1,000 exam score.</div>';
  }

  function plainText(el) {
    return (el.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function markdown(grid) {
    const parts = ['# DP-800 SQL AI Sprint — cheat sheet', ''];
    grid.querySelectorAll('.cheat-card').forEach(function (c) {
      parts.push('## ' + (c.dataset.title || '') + '');
      c.querySelectorAll('.fact-list li, .kv-list dt, .kv-list dt + dd, .numbers-grid .num-card').forEach(function (n) {
        if (n.matches('.kv-list dt')) parts.push('- **' + plainText(n) + '**');
        else if (n.matches('.kv-list dd')) parts.push('  ' + plainText(n));
        else if (n.matches('.num-card')) parts.push('- **' + plainText(n.querySelector('b')) + '** ' + plainText(n.querySelector('span')));
        else parts.push('- ' + plainText(n));
      });
      parts.push('');
    });
    return parts.join('\n');
  }

  V.cheat = function (view, ctx) {
    if (ctx && ctx.query && ctx.query.get('print')) setTimeout(function () { window.print(); }, 250);
    UI.wrapView(UI.viewHead('Cheat sheet', 'Everything worth memorising, on one page', 'Exam numbers, the rules each domain turns on, the traps Microsoft likes, and the logical order of a query. Use Print / Save as PDF for a paper copy, or copy it as Markdown into your notes.',
      '') + content() + UI.footNote());
    const grid = view.querySelector('[data-cheat-grid]');
    const pb = view.querySelector('[data-print]');
    if (pb) pb.addEventListener('click', function () { window.print(); });
    const md = view.querySelector('[data-copy-md]');
    if (md) md.addEventListener('click', function () {
      const text = markdown(grid);
      const done = function (ok) { UI.toast(ok ? 'Cheat sheet copied as Markdown' : 'Copy failed — print instead'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    });
  };
})();
