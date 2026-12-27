# DP-800 SQL AI Sprint — study hub

A single-file, offline-friendly study site for Microsoft exam **DP-800: SQL AI Developer Associate** (exam booked Dec 31, 2026). It rebuilds the official DP-800T00 course (3 learning paths, 11 modules) into 19 lessons, 6 interactive labs, 52 practice questions and a weighted 40-question mock exam, wrapped in a Dec 27–30 sprint plan.

**Live site:** <https://dp-800-study-hub.vercel.app> · **Source:** <https://github.com/zaimfazal/dp-800-study-hub>

## Open it

Use the hosted link above, or double-click the local **`index.html`**. That one file is the whole app — CSS, JS and content are inlined, and it works from `file://` with no server, build step or internet connection. Any modern browser works (tested in Edge).

Fonts load from Google Fonts when online and fall back to system fonts offline.

## The four-day sprint (Dec 27–30, 2026)

| Day | Date | Focus |
|---|---|---|
| 1 | Sun, Dec 27 | Rebuild the SQL foundation: tables, indexes, JSON, programmability, CTEs, windows, joins |
| 2 | Mon, Dec 28 | Advanced T-SQL, AI-assisted development, security, optimization, CI/CD, Azure |
| 3 | Tue, Dec 29 | Performance tuning, delivery, Azure AI search, vector search |
| 4 | Wed, Dec 30 | RAG pipeline, full mock exam, cheat sheet, final polish |

- The Home page shows today's mission based on the real date. The Sprint page shows all four days.
- Three intensity tiers: **Light** (Tier 1 only: 2 tasks/day, 3 on day 4), **Standard** (Tiers 1–2: 5/day, 6 on day 4), **Full sprint** (Tiers 1–3: 6/day, 8 on day 4).
- Tick tasks, lessons and labs as you go. Progress is saved in `localStorage` under `dp800-sprint-v1`. **Reset all progress** lives at the bottom of the sidebar. The exam date is editable there too.

## What is inside

| Section | What it does |
|---|---|
| **Home** | Today's mission, a draggable nearest-neighbour arena (does not count as lab completion), domain blueprint with live readiness, official resources |
| **Sprint plan** | Day tabs, intensity switch, tickable timeline with links to the exact lesson/lab/drill |
| **Lessons** (`#/learn`) | 19 lessons across the 3 domains, searchable and filterable by domain, with key terms, code/T-SQL examples, callout traps, tables, flow diagrams, checklists and a "Mark lesson complete" toggle |
| **Labs** (`#/lab`) | Six simulators: **Vector Arena** (cosine/Euclidean/dot, exact KNN vs simplified DiskANN ANN, k slider), **Hybrid Search** (keyword vs vector vs RRF fusion, k slider, raw-score comparison), **RAG Pipeline** (six stage choices, live T-SQL preview), **Security Triage** (10 scenarios), **Query Order** (SQL logical clause order, 7 clauses), **JOIN Lab** (7 join types with live row results). Each marks itself complete once you have explored it |
| **Practice** (`#/practice`) | 40-question weighted mock (14 D1 / 16 D2 / 10 D3, 45-minute timer, auto-submit at 00:00, flags, palette, Save & exit/resume, review on finish); domain drills (19 / 18 / 15 questions, instant feedback and explanations); missed-question review queue that drains when you answer those questions correctly |
| **Cheat sheet** (`#/cheat`) | One-page fact sheet: exam numbers, readiness bars, every domain's key facts, top traps, clause/pipeline order, final-24-hours checklist. Print or save as PDF, and copy as Markdown |

### Readiness estimate

Shown in the sidebar, top bar and Home blueprint as an **estimate**, not a score prediction:

- per domain: `0.4 × share of lessons ticked + 0.4 × practice accuracy + 0.2 × share of the domain's questions seen at least once`
- overall: `0.375 × D1 + 0.375 × D2 + 0.25 × D3` (the midpoints of the official weights)

Target **80%+** in every domain before exam day. Accuracy is `correct ÷ attempts` across finished drills, mock exams and missed-question reviews. A drill locks each question after you check it, so you cannot change an answer after seeing the explanation. Readiness is a study aid; the real exam uses a scaled score.

### Exam facts (checked December 2026)

- 120 minutes, Pearson VUE proctored (in person or online), closed book.
- Scaled score 1–1,000; **700 passes**. That is not "70% correct" — do not let this order work against you.
- Domain weights: D1 Design & develop database solutions 35–40%, D2 Secure, optimize & deploy 35–40%, D3 Implement AI capabilities 25–30%.
- Official practice assessment: <https://aka.ms/DP800-PA> · Exam sandbox: <https://aka.ms/examdemo>
- The live study guide was updated Dec 15, 2026 and is headed "Skills measured as of January 14, 2027". It is treated here as current for a Dec 31, 2026 exam — **confirm the skills list and objectives at the top of its page when you schedule**, in case Microsoft slips the date.
- "3 learning paths / 11 modules" and "18h 22m" come from the official DP-800T00 course listing (three learning paths: design & develop, optimize & secure, implement AI capabilities).

## Project layout

```
index.html              built deliverable — open this
src/
  core.js               namespaces, module map, icons, formatting, links
  data-lessons-d1..d3.js  19 lessons
  data-quiz-d1..d3.js     52 questions
  data-plan.js          sprint plan, 10 security scenarios, RAG stages,
                        clause order, JOIN rows, vector + hybrid datasets
  labs.js               6 lab renderers
  app.js                shell, state, router, home / sprint / learn / lesson / lab views
  quiz.js               practice hub, quiz engine, timer, scoring, result
  cheat.js              cheat sheet view, print, Markdown copy
  styles.css            design system + responsive + print rules
scripts/build.js        inlines CSS + JS into index.html
docs/                   plan and design notes
```

Source research notes gathered from Microsoft Learn stay local and are not part of this repository.

## Rebuild

After editing anything in `src/`:

```
node scripts/build.js
```

It concatenates `styles.css` and the twelve JS files in dependency order into `index.html`, fails if any inlined file contains `</style>` or `</script>`, and prints the output size. No dependencies, no npm install.

## Verification notes

Tested with Playwright driving headless Edge against `http://127.0.0.1:8765/index.html` and against `file:///.../index.html`.

- 286 automated checks across four runs, all passing, zero console/page errors:
  - Home mission toggle + persistence, hero arena isolation (does not complete a lab), countdown.
  - Sprint intensity tiers, task ticks, day tabs, routes.
  - Learn search/filter, all 19 lessons render, completion persistence, missing-lesson state.
  - All six labs: correct and incorrect paths, completion events, nav counts 6/6, persistence, JOIN row counts (inner 5, left 6, right 6, full 7, cross 30, semi 4, anti 1).
  - Drills D1/D2/D3 incl. ordering questions, negative + positive feedback, 18/19 scoring, review list, missed queue fill/drain.
  - Mock: 40 unique questions, 14/16/10 mix, 45-minute clock, Save & exit/resume after reload, auto-submit at 00:00, 38 unanswered added to missed, switch/finish confirm dialogs (accept and dismiss).
  - Cheat sheet: 8 cards, clipboard Markdown copy, print media hides rail/topbar/toolbar and produces a 6-page A4 PDF.
  - Reset progress keeps exam date.
  - Mobile 390×844: off-canvas rail (button, overlay, Escape, nav closes it), no horizontal overflow on home/sprint/learn/10 lesson pages/all labs/practice/quiz/cheat/result.
  - `file://` load: lesson renders, completion saves, lab mounts, no page errors.
- Screenshots reviewed visually at desktop 1440×900 and mobile 390×844 after each round.

Test scripts live in the session temp folder (`dp800-verify/`), not in this project.

## Assumptions and limits

- The sprint dates are fixed to Dec 27–30, 2026; the Home mission picks the matching day from the real system clock. On other dates the countdown and "today" adapt while the four-day plan stays as written.
- No accounts, no backend: progress lives only in this browser profile. Clearing site data or opening in another browser starts fresh.
- Lesson content and exam questions are original study material written against the skills outline, not Microsoft-owned text.
- Not affiliated with Microsoft. Cheat sheet footer carries the source links and a verify-before-exam-day note.
- Tables inside lessons scroll horizontally on narrow phones.
