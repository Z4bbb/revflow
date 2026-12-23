# Design system

Two identities on one foundation. **Northstar** is the public supplier brand. **RevFlow** is the internal tool. They share a body font, ink colors, spacing, form controls and focus style, so they feel related. They differ in heading font, accent color and density, so nobody mistakes one for the other.

Approved with Phase 1. Changes start in this file and then move to code. Light mode only: a dark mode doubles the contrast work and nobody has asked for one.

## Color

Contrast ratios below were calculated with the WCAG 2 formula. Text needs 4.5:1; control borders and meaningful graphics need 3:1.

### Shared

| Token | HEX | Use | Contrast |
|---|---|---|---|
| `ink` | `#1C2733` | Main text | 15.1 on white |
| `slate` | `#52606D` | Secondary text, icons | 6.5 on white, 5.9 on `paper` |
| `navy` | `#16324F` | Northstar primary, RevFlow data bars | 13.1 on white |
| `line` | `#D5D9DE` | Dividers and card borders. Decorative only | Not required |
| `control` | `#74818E` | Input and outline-button borders | 4.0 on white, 3.7 on `paper` |
| `white` | `#FFFFFF` | Cards, inputs | |
| `link` | `#1F5FA8` | Links, focus ring | 6.4 on white, 5.9 on `paper` |

### Northstar

| Token | HEX | Use | Contrast |
|---|---|---|---|
| `navy-dark` | `#0E2338` | Footer, primary button hover | White text 16.0 |
| `marigold` | `#F4B63F` | Hero call to action, small brand accents | Navy text on it 7.2 |
| `marigold-dark` | `#E3A32B` | Hover for the above | Navy text on it 6.0 |
| `paper` | `#F7F5F0` | Alternate section background | |

Marigold is a fill only. It is never text or an icon on a light background, where it is unreadable.

### RevFlow

| Token | HEX | Use |
|---|---|---|
| `surface` | `#F4F6F8` | App background |
| `accent` | `#1F5FA8` (same as `link`) | Primary button, active navigation |
| `accent-dark` | `#174A85` | Hover |
| `accent-tint` | `#E8F0F9` | Active navigation background |
| `row-hover` | `#EEF2F6` | Table row hover |

### Meaning in the dashboard

Red and amber are kept for things that need action. Priority is an order, so it is shown by visual weight, not by a traffic light. Otherwise a valuable lead and a broken automation would both be red.

| Meaning | Text / fill | Icon | Label |
|---|---|---|---|
| High priority | White on `navy` | None | High |
| Medium priority | `navy` on `#DCE6F0` (10.4) | None | Medium |
| Low priority | `slate` on `#E9EDF1` (5.5) | None | Low |
| Not scored | `slate` on white, dashed `control` border | None | Not scored |
| Needs review | `#7A4A00` on `#FDF1DC` (6.7) | Flag | Needs review |
| Failed | `#A4262C` on `#FBECEC` (6.3) | Alert circle | Failed |
| Processed | `#1E6B45`, no fill (6.5 on white) | Check | Processed |
| Processing | `slate`, no fill | Clock | Processing |

A label is always present. Color is never the only signal.

## Typography

| Role | Northstar | RevFlow |
|---|---|---|
| Headings | Archivo, 600 and 700 | Source Sans 3, 600 |
| Body, controls, tables | Source Sans 3, 400 and 600 | Source Sans 3, 400 and 600 |

Archivo is a sturdy grotesque that suits a supplier. Source Sans 3 stays readable at table sizes and has tabular figures. Both are open source and served from our own bundle, so no visitor data goes to a font provider. Fallback: `system-ui, sans-serif`. Use `font-display: swap`.

| Style | Mobile | From 1024 px | Line height |
|---|---|---|---|
| Hero heading | 36 px | 52 px | 1.1 |
| Section heading | 26 px | 34 px | 1.2 |
| Dashboard page title | 22 px | 24 px | 1.25 |
| Card or group heading | 18 px | 18 px | 1.35 |
| Metric number | 28 px | 32 px | 1.1 |
| Body, public | 17 px | 17 px | 1.6 |
| Body, dashboard | 15 px | 15 px | 1.5 |
| Labels, table headers, metadata | 14 px | 14 px | 1.4 |

- Smallest size anywhere: 14 px.
- Form inputs are at least 16 px, because iOS zooms the page when a smaller input gets focus.
- Text lines stay under about 68 characters.
- Numbers in tables use tabular figures and align right.
- Sentence case everywhere. No all-caps labels.

Sizes are written in `rem` in code, so browser text scaling works.

## Spacing and layout

Tailwind's default 4 px scale. Use 4, 8, 12, 16, 24, 32, 48, 64 and 96.

| Item | Value |
|---|---|
| Public content width | 1120 px maximum |
| Public section padding | 56 px mobile, 88 px desktop, top and bottom |
| Dashboard content width | 1360 px maximum |
| Page side padding | 16 px mobile, 24 px tablet, 32 px desktop |
| Card padding | 16 px mobile, 20 px desktop |
| Table row height | 48 px |
| Touch target | At least 44 px high on public pages and on touch layouts |

Breakpoints are Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

## Shape

- Corners: 4 px for controls, badges and cards. Nothing is pill-shaped or more rounded than that.
- Borders separate things. Cards are white with a 1 px `line` border and no shadow.
- One shadow exists, for elements that float over content (the mobile menu): `0 8px 24px rgb(14 35 56 / 0.16)`.
- No gradients, glows, glass effects or background blobs.

## Controls

### Buttons

| Variant | Look | Use |
|---|---|---|
| Primary (Northstar) | `navy`, white text; hover `navy-dark` | Submit the form |
| Accent (Northstar) | `marigold`, navy text; hover `marigold-dark` | Hero and navigation "Request a quote" |
| Primary (RevFlow) | `accent`, white text; hover `accent-dark` | Main action on a screen, if any |
| Secondary | White, `control` border, `ink` text | Refresh, clear filters, try again |
| Text | `link` color, underlined on hover | Low-emphasis actions |

- Height 48 px public, 40 px dashboard (44 px on touch layouts). Weight 600. Horizontal padding 20 px and 14 px.
- Pending: the label changes ("Sending request..."), a spinner appears, and the width does not jump.
- Button text says what happens. "Send request", not "Submit".

### Form fields

Order: label, help text, control, error. The label is always visible; a placeholder never replaces it.

| State | Look |
|---|---|
| Default | White, 1 px `control` border, 48 px high, 16 px text |
| Focus | Focus ring, below |
| Error | 2 px `#A4262C` border, with the message below in the same red beside an alert icon |
| Pending | Text fields read-only and selects disabled, neither faded, so the text stays readable |

Optional fields say "(optional)" in the label. Required fields carry no asterisk, because most are required and the optional ones are marked.

### Focus

3 px solid `link` outline with a 2 px offset, shown with `:focus-visible`. On navy backgrounds the outline is white. Never removed.

### Badge

One shared shape: 14 px text, 600 weight, 24 px high, 4 px corners, colors from "Meaning in the dashboard".

### Source tag

Small text tag that tells the reader who produced a value. It is central to RevFlow, so it looks the same everywhere.

| Tag | Used on | Look |
|---|---|---|
| AI estimate | Category, intent, summary, confidence, extracted details | `slate` text, dashed `control` border |
| Fixed rules | Score, priority, scoring factors, review flag | `slate` text, solid `control` border |
| Customer wrote | The submitted form values, including the customer's own category | `slate` text, no border |

Dashed means estimated, solid means calculated. No sparkles, robot icons or purple.

## Icons

Lucide, 1.75 px stroke, 20 px (16 px inside badges). Use only where they speed up recognition: navigation, status, contact details, menu. Decorative icons are hidden from screen readers. An icon-only button needs an accessible name.

## Logos

- **Northstar:** wordmark in Archivo 700, "Northstar" in navy with "Office Supply" smaller below it. The mark is a four-point compass star built from two flat triangles per point, in marigold on a navy square. One flat SVG, readable at 24 px, reversed on navy for the footer.
- **RevFlow:** plain wordmark in Source Sans 3, 600 weight, `ink`, followed by "for Northstar" in `slate`. No symbol. It is an internal tool.

## Pictures

**As built:** no photos. The hero is a flat catalogue panel of six product icons on navy and marigold tiles, and each product group has one icon on navy. No suitable licensed photos could be sourced during Phase 2, and the panels look complete without them. The rules below apply if photos are added.

Direction: real products and workplaces in daylight. Desks, chairs, shelving, stacked paper, a stockroom. Straight-on or three-quarter angles, with little or no styling.

Avoid handshakes, people pointing at laptops, 3D illustrations, AI-generated images and dark overlays with text on top.

- Four images: one for the hero and one per product group.
- Source: a stock library whose license allows this use. Record the source, author and license of each in `frontend/README.md`.
- Do not use a photo that shows another company's brand, or present a recognizable person as Northstar staff.
- Format AVIF or WebP, with width and height set to prevent layout shift. Hero under 200 KB, others under 90 KB. Lazy-load all but the hero.
- The page must still look complete if an image fails: the container has a `paper` or `navy` background.

## Motion

- Color changes on hover and focus: 120 ms.
- Mobile menu: 160 ms fade.
- Anchor links scroll smoothly.
- Nothing animates on scroll, on load or in the charts.
- With `prefers-reduced-motion`, scrolling is instant and transitions are off.

## Words

| | Northstar | RevFlow |
|---|---|---|
| Voice | A helpful account manager: direct, practical | Plain and exact |
| Example | "Tell us what you need. We'll come back with a quote." | "Slack notification failed after 3 attempts." |
| Avoid | "Solutions", "seamless", invented statistics or testimonials | "Oops", exclamation marks, unexplained field names |

Enum values are never shown raw. Display labels are listed in [DASHBOARD_UX_SPEC.md](DASHBOARD_UX_SPEC.md#display-labels).
