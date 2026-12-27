/* Core helpers + shared data: icons, formatters, domains, official links. */
(function () {
  'use strict';
  var DP = window.DP = window.DP || {};
  DP.lessons = DP.lessons || [];
  DP.questions = DP.questions || [];

  DP.domains = {
    1: { id: 1, name: 'Design & develop database solutions', short: 'Design & develop', weight: '35–40%', color: '#2348F5', soft: '#E9EEFF' },
    2: { id: 2, name: 'Secure, optimize & deploy database solutions', short: 'Secure, optimize & deploy', weight: '35–40%', color: '#007E77', soft: '#E4F5F3' },
    3: { id: 3, name: 'Implement AI capabilities in database solutions', short: 'AI capabilities', weight: '25–30%', color: '#6D3DE6', soft: '#F0EAFF' }
  };

  DP.links = {
    guide: 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/dp-800',
    cert: 'https://learn.microsoft.com/en-us/credentials/certifications/developing-ai-enabled-database-solutions/',
    course: 'https://learn.microsoft.com/en-us/training/courses/dp-800t00',
    practice: 'https://aka.ms/DP800-PA',
    sandbox: 'https://aka.ms/examdemo',
    labs: 'https://github.com/MicrosoftLearning/mslearn-sql-developer',
    path1: 'https://learn.microsoft.com/en-us/training/paths/design-develop-database-solutions/',
    path2: 'https://learn.microsoft.com/en-us/training/paths/secure-optimize-deploy-database-solutions/',
    path3: 'https://learn.microsoft.com/en-us/training/paths/implement-ai-capabilities-database-solutions/'
  };

  DP.modules = {
    objects: { title: 'Design and implement database objects with SQL', url: 'https://learn.microsoft.com/en-us/training/modules/design-implement-database-objects/' },
    programmability: { title: 'Implement programmability objects with SQL', url: 'https://learn.microsoft.com/en-us/training/modules/implement-programmability-objects/' },
    advanced: { title: 'Write advanced T-SQL code', url: 'https://learn.microsoft.com/en-us/training/modules/write-advanced-sql-code/' },
    copilot: { title: 'Design and implement SQL solutions by using AI-assisted tools', url: 'https://learn.microsoft.com/en-us/training/modules/design-implement-sql-solutions-ai-assisted-tools/' },
    security: { title: 'Implement data security and compliance with SQL', url: 'https://learn.microsoft.com/en-us/training/modules/implement-data-security-compliance/' },
    performance: { title: 'Optimize database performance', url: 'https://learn.microsoft.com/en-us/training/modules/optimize-database-performance/' },
    cicd: { title: 'Implement CI/CD by using SQL database projects', url: 'https://learn.microsoft.com/en-us/training/modules/implement-cicd-sql-database-projects/' },
    azure: { title: 'Integrate SQL solutions with Azure services', url: 'https://learn.microsoft.com/en-us/training/modules/integrate-sql-solutions-azure-services/' },
    models: { title: 'Design and implement models and embeddings with SQL', url: 'https://learn.microsoft.com/en-us/training/modules/design-implement-models-embeddings-with-sql/' },
    search: { title: 'Design and implement intelligent search with SQL', url: 'https://learn.microsoft.com/en-us/training/modules/design-implement-intelligent-search-with-sql/' },
    rag: { title: 'Design and implement RAG with SQL', url: 'https://learn.microsoft.com/en-us/training/modules/design-implement-rag-with-sql/' }
  };

  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
    book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    beaker: '<path d="M9 3h6M10 3v6l-5.2 8.7A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-3.3L14 9V3"/><path d="M7.5 15h9"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    check: '<path d="m4.5 12.5 5 5 10-11"/>',
    chevronRight: '<path d="m9 5 7 7-7 7"/>',
    chevronLeft: '<path d="m15 5-7 7 7 7"/>',
    arrowLeft: '<path d="M19 12H5m6-6-6 6 6 6"/>',
    arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    arrowUp: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
    arrowDown: '<path d="M12 5v14m6-6-6 6-6-6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    flag: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6"/>',
    rotate: '<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>',
    printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="9" rx="2"/><path d="M6 14h12v7H6z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    shield: '<path d="M12 3 5 6v6c0 4.4 2.9 7.6 7 9 4.1-1.4 7-4.6 7-9V6z"/><path d="m9 12 2.2 2.2L15 10"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5"/>',
    sparkles: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 9v5m0 3h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9h.01"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3m10-5h3v2a3 3 0 0 1-3 3"/><path d="M12 14v4m-4 3h8"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    code: '<path d="m8 8-5 4 5 4m8-8 5 4-5 4m-2-11-4 14"/>',
    sliders: '<path d="M4 6h10m4 0h2M4 12h2m4 0h10M4 18h7m4 0h5"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="13" cy="18" r="2"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'
  };

  DP.icon = function (name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  };

  DP.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /* Inline formatting: `code` and **bold**. Input is escaped first. */
  DP.fmt = function (s) {
    return DP.esc(s).replace(/`([^`]+)`/g, '<code class="inline">$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  };

  var KW = /\b(SELECT|FROM|WHERE|GROUP|BY|HAVING|ORDER|TOP|OFFSET|FETCH|NEXT|ROWS|ONLY|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|MERGE|USING|MATCHED|CREATE|ALTER|DROP|TABLE|VIEW|PROCEDURE|PROC|FUNCTION|TRIGGER|INDEX|UNIQUE|CLUSTERED|NONCLUSTERED|COLUMNSTORE|PRIMARY|KEY|FOREIGN|REFERENCES|CONSTRAINT|CHECK|DEFAULT|NOT|NULL|AND|OR|IN|EXISTS|BETWEEN|LIKE|AS|ON|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|APPLY|UNION|ALL|WITH|OVER|PARTITION|ASC|DESC|EXEC|EXECUTE|BEGIN|END|TRY|CATCH|THROW|RETURN|IF|ELSE|WHILE|DECLARE|GRANT|REVOKE|DENY|SCHEMA|TO|ROLE|USER|ENABLE|DISABLE|FOR|AFTER|INSTEAD|OF|OUTPUT|INSERTED|DELETED|TRANSACTION|TRAN|COMMIT|ROLLBACK|XACT_ABORT|GO|USE|CASE|WHEN|THEN|IS|PRINT|RAISERROR|OPTION|RECOMPILE|MAXDOP|WAITFOR|DELAY|EXCEPT|INTERSECT|DATABASE|SNAPSHOT|ISOLATION|LEVEL|COMMITTED|UNCOMMITTED|REPEATABLE|READ|SERIALIZABLE|SERVER|AUDIT|POLICY|PREDICATE|FILTER|BLOCK|AFTER|MASKED|PUBLIC|SECURITY|KILL|DBCC|IDENTITY|SEQUENCE|NEXT|VALUE|PARTITION|RANGE|RIGHT|TEMPORAL|SYSTEM_VERSIONING|HISTORY|LEDGER|APPEND_ONLY|NODE|EDGE|VECTOR|EXTERNAL|MODEL|AI_GENERATE_EMBEDDINGS|AI_GENERATE_CHUNKS|VECTOR_SEARCH|VECTOR_DISTANCE|SP_INVOKE_EXTERNAL_REST_ENDPOINT|RECEIVE|ROLLUP|CUBE|GROUPING|SETS|PIVOT|UNPIVOT|MATCH|SHORTEST_PATH|RETURNS|RETURN|LANGUAGE|SQL|SECURITY|DEFINER|CALLER|SELF|NATIVE_COMPILATION|MEMORY_OPTIMIZED|SCHEMABINDING|ENCRYPTED|COLUMN|ENCRYPTION|TYPE|COLLATE|IDENTITY|SEED|INCREMENT)\b/gi;

  DP.hl = function (sql) {
    var safe = DP.esc(sql);
    var re = /(--[^\n]*)|('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|(\b[A-Za-z_][A-Za-z0-9_]*(?=\s*\())|(\b(?:SELECT|FROM|WHERE|GROUP|BY|HAVING|ORDER|TOP|OFFSET|FETCH|NEXT|ROWS|ONLY|DISTINCT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|MERGE|USING|MATCHED|CREATE|ALTER|DROP|TABLE|VIEW|PROCEDURE|PROC|FUNCTION|TRIGGER|INDEX|UNIQUE|CLUSTERED|NONCLUSTERED|COLUMNSTORE|PRIMARY|KEY|FOREIGN|REFERENCES|CONSTRAINT|CHECK|DEFAULT|NOT|NULL|AND|OR|IN|EXISTS|BETWEEN|LIKE|AS|ON|JOIN|INNER|LEFT|RIGHT|FULL|OUTER|CROSS|APPLY|UNION|ALL|WITH|OVER|PARTITION|ASC|DESC|EXEC|EXECUTE|BEGIN|END|TRY|CATCH|THROW|RETURN|IF|ELSE|WHILE|DECLARE|GRANT|REVOKE|DENY|SCHEMA|TO|ROLE|USER|ENABLE|DISABLE|FOR|AFTER|INSTEAD|OF|OUTPUT|INSERTED|DELETED|TRANSACTION|TRAN|COMMIT|ROLLBACK|XACT_ABORT|GO|USE|CASE|WHEN|THEN|IS|PRINT|RAISERROR|OPTION|RECOMPILE|MAXDOP|WAITFOR|DELAY|EXCEPT|INTERSECT|DATABASE|SNAPSHOT|ISOLATION|LEVEL|COMMITTED|UNCOMMITTED|REPEATABLE|READ|SERIALIZABLE|SERVER|AUDIT|POLICY|PREDICATE|FILTER|BLOCK|MASKED|PUBLIC|SECURITY|KILL|DBCC|IDENTITY|SEQUENCE|VALUE|RANGE|TEMPORAL|SYSTEM_VERSIONING|HISTORY|LEDGER|APPEND_ONLY|NODE|EDGE|VECTOR|EXTERNAL|MODEL|MATCH|SHORTEST_PATH|RETURNS|LANGUAGE|SQL|DEFINER|CALLER|CUBE|ROLLUP|PIVOT|UNPIVOT)\b)/gi;
    return safe.replace(re, function (m, com, str, num, fn, kw) {
      if (com) return '<span class="tok-com">' + com + '</span>';
      if (str) return '<span class="tok-str">' + str + '</span>';
      if (num) return '<span class="tok-num">' + num + '</span>';
      if (fn) return '<span class="tok-fn">' + fn + '</span>';
      if (kw) return '<span class="tok-kw">' + kw + '</span>';
      return m;
    });
  };

  DP.codeCard = function (code, label) {
    return '<div class="code-card"><div class="code-head"><span>' + DP.esc(label || 'T-SQL') + '</span><button type="button" class="copy-btn" data-copy>Copy</button></div><pre><code>' + DP.hl(code) + '</code></pre></div>';
  };

  DP.pad = function (n) { return n < 10 ? '0' + n : '' + n; };

  /* ---- tiny event bus so labs can talk to the app shell ---- */
  DP.emit = function (name, detail) {
    try { window.dispatchEvent(new CustomEvent('dp:' + name, { detail: detail })); } catch (e) { /* ignore */ }
  };
})();
