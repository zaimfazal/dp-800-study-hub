/* Build: inline CSS + JS into a single self-contained index.html. Run: node scripts/build.js */
const fs = require('fs');
const path = require('path');
const root = path.resolve(__dirname, '..');
const src = (f) => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const pad2 = (n) => String(n).padStart(2, '0');

const css = src('styles.css');
const jsFiles = [
  'core.js',
  'data-lessons-d1.js', 'data-lessons-d2.js', 'data-lessons-d3.js',
  'data-quiz-d1.js', 'data-quiz-d2.js', 'data-quiz-d3.js',
  'data-plan.js', 'labs.js', 'app.js', 'quiz.js', 'cheat.js'
];

for (const f of jsFiles) {
  const code = src(f);
  if (/<\/script/i.test(code)) throw new Error('src/' + f + ' contains </script — escape it before inlining');
}
if (/<\/style/i.test(css)) throw new Error('styles.css contains </style — escape it before inlining');

const js = jsFiles.map((f) => '/* ===== ' + f + ' ===== */\n' + src(f).replace(/\r\n/g, '\n')).join('\n') + '\nDPUI.start();\n';

const favicon = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 38 38"><rect width="38" height="38" rx="11" fill="#2348F5"/><path d="M11 26 19 11l8 15" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="27" cy="25" r="3.2" fill="#C9F73A"/><circle cx="11" cy="26" r="2" fill="#fff"/><circle cx="19" cy="11" r="2" fill="#fff"/></svg>'
);

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="theme-color" content="#0B1830">
<title>DP-800 SQL AI Sprint · Study hub</title>
<meta name="description" content="Offline study hub for Microsoft Exam DP-800 (SQL AI Developer Associate): 19 lessons, 6 interactive labs, a timed 40-question mock, drills, missed-question review and a four-day sprint plan for Dec 27–30, 2026.">
<link rel="icon" href="${favicon}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
${css}
</style>
</head>
<body>
<a class="sr-only" href="#view">Skip to content</a>
<div class="app">
  <aside class="rail" id="rail" aria-label="Study navigation"></aside>
  <div class="overlay" id="overlay"></div>
  <div class="main">
    <header class="topbar" id="topbar"></header>
    <main id="view" tabindex="-1"></main>
  </div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite" aria-atomic="true"></div>
<noscript><div style="padding:24px;font-family:system-ui">This study hub needs JavaScript enabled. It runs fully offline after loading; progress is saved in this browser.</div></noscript>
<script>
${js}
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(root, 'index.html'), html, 'utf8');
console.log('Built index.html', pad2(Math.round(html.length / 1024)) + ' KB', 'from', jsFiles.length, 'JS files');
