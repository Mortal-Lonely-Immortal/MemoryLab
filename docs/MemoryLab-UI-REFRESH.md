# MemoryLab UI Refresh

This is an additive visual layer for the existing P5 interface. It does not
replace the application runtime, page structure, event handlers, API calls, or
any feature.

## Inputs

- **OpenUI** (`thesysdev/openui`, MIT): the theme token model and component
  anatomy. Relevant concepts used here:
  - neutral surface ladder (background → surface → elevated surface);
  - primary / secondary / tertiary text roles;
  - hairline default and interactive borders;
  - one accent, reserved for primary action and active state;
  - consistent control heights, focus treatment, and radius scale.
- **awesome-design-md**: the Raycast analysis supplies the near-black canvas,
  hairline chrome, restrained accent, and dense command-surface rhythm. The
  Vercel analysis supplies the daylight counterpart: paper surfaces, ink text,
  fine borders, and a single blue action color.

OpenUI's ready-made renderer is a React generative-UI runtime. The current P5
surface is a static HTML/CSS/vanilla-JS application, so replacing it with
`AgentInterface` would change behavior. This refresh therefore adopts OpenUI's
token and component model as CSS, keeping all existing functionality intact.

## Files

- `p5/ui-refresh.css` — additive design layer, scoped to `html.ui-refresh`.
- `p5/index.html` — adds the `ui-refresh` class and loads the stylesheet.
- `desktop/dist/MemoryLab-1.0.15-win64/app/ui-refresh.css` — packaged copy.

## Rules

- Never target or remove application event handlers.
- Keep the P5 review paper card, red offset shadow, clipped nav, and display
  typography; refine the surrounding surfaces instead of replacing the identity.
- Preserve both BLACK/P5 and WHITE/P3 themes.
- Use one visible accent per surface; do not introduce a second competing CTA.
- Respect `prefers-reduced-motion`.
- Keep the stylesheet after all existing styles so it only overrides visual
  properties; layout `!important` rules in the review override stay in control.

## Verification

- Main REVIEW page: paper card remains readable, session rail stays dark.
- CARDS page: list rows keep structure; front/meta contrast improved.
- STATS page: paper stat tiles and star chart unchanged structurally.
- AI tutor page: chat surface and input remain in place.
- WHITE/P3 theme: blue action, paper surfaces, and nav state remain coherent.
- Browser check: `closeP5Intro` is still defined; no new JS syntax exception.
