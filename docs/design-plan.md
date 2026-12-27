# Vector Sprint — design plan

## The brief

A four-day, single-site study cockpit for a rusty SQL learner who must pass DP-800 before 31 Dec 2026. It has to make dense exam objectives visual, let him practise the decision patterns, and tell him what to do each day.

## Visual idea: the vector cockpit

A bright cloud-white workspace, deep navy navigation rail, and one bold cobalt hero. The signature is a live vector probe: the learner drags a lime query dot through a constellation of document chunks and watches nearest-neighbour rankings re-order. The same motif appears in the logo and section markers, so the visual system is specific to semantic search rather than generic dashboard chrome.

## Tokens

- Base: ink `#0B1830`, paper `#F3F6FC`, surface `#FFFFFF`, line `#D9E2F2`, muted `#5E6C87`
- Action: cobalt `#2348F5`, lime signal `#C9F73A`, coral warning `#E4523D`
- Domains: D1 cobalt `#2348F5`, D2 teal `#007E77`, D3 violet `#6D3DE6`
- Type: Bricolage Grotesque (display, 600–800), Manrope (body, 400–700), JetBrains Mono (code and data). System fallbacks.
- Shape: cards 18px; controls 12px; pills fully rounded. Navy rail 252px. Content max 1240px. Left-aligned reading columns capped near 72ch.

## Layout sketch

```
desktop
┌──────────────┬──────────────────────────────────────────────┐
│ navy rail    │ topbar: view title        exam countdown    │
│ logo         ├──────────────────────────────────────────────┤
│ nav          │ cobalt hero: headline        live vector     │
│ progress     │ + CTAs                       probe card      │
│ exam date    │                                              │
│              │ today's mission | readiness | exam snapshot │
└──────────────┴──────────────────────────────────────────────┘

mobile: topbar + slide-in rail; hero stacks; probe stays interactive.
```

## Principles

1. One place for bold colour: the hero. Everywhere else uses restrained surfaces, strong type, and domain-colour as information.
2. Progress is visible everywhere: schedule check-offs, lesson completion, accuracy, and readiness all derive from one local state.
3. Learn → play → test: every major topic ends in a simulation or a practice question, not another wall of prose.
4. Trustworthy: every fact is traceable to the official DP-800 study guide or Microsoft Learn module content; a verification note names the date checked and the January 14, 2027 update.
5. Honest readiness: the gauge is an estimate and says so; practice target is 80%+, not a promise.

## Review against defaults

Removed: warm-cream + serif + terracotta, black + acid green, uniform card grid, gradient wash decoration, and all-caps eyebrow on every section. The single lime accent is tied to the query probe and primary hero action only. Numbered markers appear only where content is genuinely ordered (sprint days, lesson steps, pipeline stages).
