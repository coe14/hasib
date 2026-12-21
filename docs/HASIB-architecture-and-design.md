HASIB architecture and design

Chosen direction

•
Quiet stewardship / editorial dashboard (0.58): a calm, tactile workspace where progress is visible without gamification pressure.

•
Modern mosque courtyard (0.06): geometric arches and generous white space with a more ceremonial tone.

•
Warm field notebook (0.04): paper-like surfaces, marginalia, and hand-written cues for a more personal journal feel.

The chosen direction is Quiet stewardship / editorial dashboard.

Design movement

Contemporary editorial product design with the restraint of a daily planner and the warmth of natural materials.

Core principles

1.
Show the next faithful step, not an overwhelming scorecard.

2.
Make reflection feel safe, private, and unhurried.

3.
Use progress as a quiet signal for consistency, never as a judgment.

4.
Keep service and rewards voluntary, transparent, and reversible.

Color philosophy

Forest #10251F is the grounding ink, Sage #769582 is the restorative secondary, and muted gold #D4BD86 marks gentle emphasis rather than status. Ivory #F7F5EF makes the workspace feel like an open page; dark ink #202B26 keeps long-form text readable. Gold is reserved for focus rings, borders, and small celebratory accents so it never becomes a competitive score color.

Layout paradigm

A left-edge editorial rail anchors the day while the main column reads like a sequence of considered cards: one daily intention, then evidence of movement, then reflection. The dashboard is asymmetric and layered rather than a generic centered grid.

Signature elements

•
A vertical “intention rail” with the HASIB mark and a quiet gold rule.

•
Progress arcs and bars rendered as calm sage tracks with tiny gold endpoints.

•
Soft paper cards with ink-like labels and bilingual microcopy.

Interaction philosophy

Actions are low-pressure and explicit. Completing a task uses affirming language (“Mark complete”), not judgment (“Keep your streak”). Empty states invite a next step without shame. Arabic flips the layout and text direction at the document level.

Animation

Use 180–240ms ease-out transitions for tabs, progress bars, and dialog surfaces. Progress should fill once on first render, never loop. Avoid confetti, bouncing rewards, or attention-grabbing motion.

Typography system

Use DM Sans for interface labels and Source Serif 4 for reflective headings and quotes. Headings are sentence case with generous line height. Labels are small, uppercase only for metadata. Arabic and Amharic use system fallbacks with matching line-height and no forced letter spacing.

Brand essence

A gentle operating system for trust, effort, reflection, and improvement. Personality: grounded, hopeful, honest.

Brand voice

Headlines are concise and invitational. CTAs are specific and non-judgmental.

•
“Make room for the next good step.”

•
“Your effort is here; your worth is not measured here.”

Wordmark and logo

The mark is a small open square with one lifted corner, suggesting an open page and a path forward. Beside it, HASIB is set in a compact wordmark with the Arabic name below or alongside it depending on direction.

Signature brand color

Forest #10251F is HASIB’s ownable anchor: quiet enough for long sessions, distinctive against ivory, and strong beside muted gold.

Monorepo structure

•
apps/api: Express REST API, Prisma schema/migrations/seed, auth and domain routes.

•
apps/web: Vite React dashboard MVP. API calls are isolated in a small client layer for later TanStack Query adoption.

•
apps/mobile: reserved Expo + React Native TypeScript shell, sharing the API contract and locale keys.

•
packages/shared: locale keys, fallback helpers, API DTOs, enums, and cross-platform constants.

The API is deliberately decoupled from the UI through JSON DTOs. Refresh tokens are hashed at rest. Audit logs are append-only by route convention and database permissions can be tightened in production. Prisma models carry relations and uniqueness; raw migration SQL adds CHECK constraints not expressible in the Prisma schema.

