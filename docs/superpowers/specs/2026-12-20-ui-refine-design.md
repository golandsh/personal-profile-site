# UI/UX refinement: design

**Status:** approved in conversation, 2026-12-20

## Why
The site should get recruiters and hiring managers to contact Shlomi about senior / tech lead roles
(our reading; not corrected). Today, unfinished-sounding copy, a very long career section and
decorative labels get in the way.

## Approaches
- **A. Refine (picked):** keep colors, fonts and grid; remove clutter; fix usability. Low risk.
- **B. Redesign:** new type, color and layout plus the same fixes. Larger, needs a visual direction first.

## Design
- **Hero:** larger photo; title beside the name; two main buttons, "View my work" and "Get in touch";
  chat is a quieter third option. Facts replace pseudo-stats: 10+ years, 4–6 API calls cut to 1,
  thousands of lines cut to 5.
- **Career:** three latest roles open. Older roles collapse to company, role, dates and one-line
  summary, and expand on click. No "Flagship" badges.
- **Portfolio:** no "queued" or "slot" wording. Cards show project, outcome and "Read the brief".
  Live links still render when an entry becomes `live`.
- **Text:** plain labels in normal case, 12px minimum, no codes or fake section numbers.
  Corner brackets only on the hero card.
- **Navigation:** current section highlighted; mobile menu closes on outside tap; Private Life moves
  from the main menu to the footer until it has content.
- **Chat:** smaller launcher on phones, bigger retry button, plainer wording.
- **Accessibility:** filter results announced; contrast checked in both themes.

## Constraints and non-goals
- Career facts, chat behavior behind the scenes, and security settings stay unchanged.
- No new dependencies. Colors come from the existing CSS variables. No `any`.
- Not a redesign.

## Done when
Typecheck, lint, tests and build pass; security and code review have no blockers; pages are checked
in both themes at phone and desktop sizes with no console errors.

## Left to the builder
Exact spacing, collapse mechanism (prefer native `<details>`), and section-tracking technique.
