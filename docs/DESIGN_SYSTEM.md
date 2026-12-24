# Design system

Two identities on one foundation. **Northstar** is the public supplier brand. **RevFlow** is the internal tool. They share a body font, ink colors, spacing, form controls and focus style, so they feel related. They differ in heading font, accent color and density, so nobody mistakes one for the other.

Approved with Phase 1. The Northstar half was redesigned at the owner's request before Phase 3; the RevFlow half is unchanged. Changes start in this file and then move to code. Light mode only: a dark mode doubles the contrast work and nobody has asked for one.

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
| `marigold` | `#F4B63F` | Header and hero background, headings on navy | Navy text on it 7.2 |
| `marigold-dark` | `#E3A32B` | Thin rules on white. Decorative only | |
| `kraft` | `#C9B594` | "How it works" background | Navy text on it 6.6 |
| `paper` | `#F7F5F0` | Quote section background | |

Whole sections are flooded with one flat color. Marigold is never text or an icon on a light background, where it is unreadable. `slate` is not used on marigold or kraft.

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
| Headings | Archivo, 800, at 75% width | Source Sans 3, 600 |
| Body, controls, tables | Source Sans 3, 400 and 600 | Source Sans 3, 400 and 600 |

Archivo is a sturdy grotesque that suits a supplier. Its variable font has a width axis, so one file gives both the condensed headlines and the wide wordmark. It is about 90 KB for Latin, against 35 KB without that axis. Source Sans 3 stays readable at table sizes and has tabular figures. Both are open source and served from our own bundle, so no visitor data goes to a font provider. Fallback: `system-ui, sans-serif`. Use `font-display: swap`.

| Style | Mobile | From 1024 px | Line height |
|---|---|---|---|
| Hero heading | 52 px | up to 112 px | 0.95 |
| Section heading | 40 px | up to 72 px | 0.95 |
| Product group heading | 32 px | up to 52 px | 0.95 |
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

Sizes are written in `rem` in code, so browser text scaling works. The three large public sizes also grow with the window and have a ceiling in `vw`, so that a long word still fits a 320 px screen when the browser font size is doubled. They live in `.display` classes in `index.css`.

## Spacing and layout

Tailwind's default 4 px scale. Use 4, 8, 12, 16, 24, 32, 48, 64 and 96.

| Item | Value |
|---|---|
| Public content width | 1280 px maximum, including side padding |
| Public section padding | 64 px mobile, 112 px desktop, top and bottom |
| Dashboard content width | 1360 px maximum |
| Page side padding, public | 16 px mobile, 32 px tablet, 48 px desktop |
| Page side padding, dashboard | 16 px mobile, 24 px tablet, 32 px desktop |
| Card padding | 16 px mobile, 20 px desktop |
| Table row height | 48 px |
| Touch target | At least 44 px high on public pages and on touch layouts |

Breakpoints are Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

## Shape

- Corners: 4 px for controls, badges and cards. Photos, color floods and the order sheet have square corners. Nothing is pill-shaped.
- On the public site, lists are ruled like a printed catalogue: a 3 px navy line on top, 1 px lines between items. There are no cards.
- In the dashboard, borders separate things. Cards are white with a 1 px `line` border and no shadow.
- No shadows.
- No gradients, glows, glass effects or background blobs.

## Controls

### Buttons

| Variant | Look | Use |
|---|---|---|
| Primary (Northstar) | `navy`, white text; hover `navy-dark` | Header, hero and form submit |
| Primary (RevFlow) | `accent`, white text; hover `accent-dark` | Main action on a screen, if any |
| Secondary | White, `control` border, `ink` text | Refresh, clear filters, try again |
| Text | Dashboard: `link` color, underlined on hover. Public: `navy`, always underlined | Low-emphasis actions |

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

3 px solid `link` outline with a 2 px offset, shown with `:focus-visible`. On navy backgrounds the outline is white. On the rest of the public page it is navy, because `link` blue is too faint on marigold and kraft. Never removed from a control. Headings that receive focus from a script show no ring, because they are not controls.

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

- **Northstar:** the word "Northstar" in Archivo 800 at 118% width, navy in the header and marigold at full page width in the footer. The compass star is used only as the favicon.
- **RevFlow:** plain wordmark in Source Sans 3, 600 weight, `ink`, followed by "for Northstar" in `slate`. No symbol. It is an internal tool.

## Pictures

Real photographs only. No AI-generated images, renders, illustrations or icons standing in for products. Sources, creators and licences are in [IMAGE_ATTRIBUTIONS.md](IMAGE_ATTRIBUTIONS.md).

- A photo must show something Northstar supplies. Nothing generic: no handshakes, no people pointing at laptops.
- Hero: objects lie directly on the marigold page. The photo's background was corrected to the page color, so it has no visible edge.
- Photos differ in size and crop on purpose. Do not line them up as equal tiles.
- No text on top of a photo, and no dark overlays.
- WebP in two widths with `srcset`, and with width and height set to prevent layout shift. All but the hero load lazily.
- Decorative photos have empty alt text. Others say what is in the picture.

## Motion

- Color changes on hover and focus: 120 ms.
- Mobile menu: 160 ms fade.
- Anchor links scroll smoothly.
- After a successful submission, the result heading lands like a stamp (260 ms). It is the only animation on the page.
- Nothing animates on scroll, on load or in the charts.
- With `prefers-reduced-motion`, scrolling is instant and transitions are off.

## Words

| | Northstar | RevFlow |
|---|---|---|
| Voice | An experienced supplier who has seen many supply cupboards: direct, specific, a little dry | Plain and exact |
| Example | "The machines everyone needs and nobody admits to jamming." | "Slack notification failed after 3 attempts." |
| Avoid | "Solutions", "seamless", "elevate", invented statistics or testimonials | "Oops", exclamation marks, unexplained field names |

Enum values are never shown raw. Display labels are listed in [DASHBOARD_UX_SPEC.md](DASHBOARD_UX_SPEC.md#display-labels).
