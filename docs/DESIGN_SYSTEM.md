# Design system

Two identities on one foundation. **Northstar** is the public supplier brand. **RevFlow** is the internal tool. They share fonts, palette, shapes and control behavior, so they clearly belong to one company. They differ in density and in where color goes: Northstar uses large blocks, photos and yellow buttons; RevFlow is a compact work tool with a `deep` sidebar and blue buttons. Nobody should mistake one for the other.

Approved with Phase 1. The Northstar half was redesigned at the owner's request before Phase 3 and again after Phase 8. On 25 December 2026 the owner chose a new public palette and softer shapes, taking the Cebu Pacific website as the reference for color and for blocks joined to a photo. Its logo, name, typeface, icons, wording and components are not used. The RevFlow half took the same palette later that day. Changes start in this file and then move to code. Light mode only: a dark mode doubles the contrast work and nobody has asked for one.

## Color

Contrast ratios below were calculated with the WCAG 2 formula. Text needs 4.5:1; control borders and meaningful graphics need 3:1.

### Shared

| Token | HEX | Use | Contrast |
|---|---|---|---|
| `ink` | `#1C2733` | Main text | 15.1 on white |
| `slate` | `#52606D` | Secondary text, icons | 6.5 on white |
| `line` | `#D5D9DE` | Dividers and card borders. Decorative only | Not required |
| `control` | `#74818E` | Input and outline-button borders | 4.0 on white |
| `white` | `#FFFFFF` | Cards, inputs | |
| `sun` | `#FBE122` | Northstar: the action color. RevFlow: the current page in the navigation, nowhere else | With `deep` text, 8.9 |
| `blue` | `#0077C8` | Northstar: solid blocks. RevFlow: main button, data bars | 4.7 on white |
| `deep` | `#003A61` | Headings, focus ring, dark areas | 11.8 on white |
| `deep-link` | `#005895` | Links | 7.4 on white |
| `mist` | `#D4EDFC` | Quiet bands, table headers, sample data notice | With `deep` text, 9.7 |

### Northstar

| Token | HEX | Use |
|---|---|---|
| `sun` | `#FBE122` | The action color (buttons, with `deep` text), hero contents block, entry numbers |
| `sun-dark` | `#F0D000` | Button hover |
| `blue` | `#0077C8` | Solid blocks and sections, form title strip, "Office Supply" in the wordmark |
| `sky` | `#05A6DF` | Stripes that join a block to a photo. Never behind or as text |
| `deep` | `#003A61` | Headings, text, focus ring, footer |
| `deep-link` | `#005895` | Links within text |
| `mist` | `#D4EDFC` | The quiet band: quote section, example slip, "In your request" boxes, header line |
| `white` | `#FFFFFF` | Most of the page |

`ink`, `slate`, `control` and the danger colors are shared and are used in the form.

| Pair | Contrast | Needs |
|---|---|---|
| `deep` on white / `mist` / `sun` / `sun-dark` | 11.8 / 9.7 / 8.9 / 7.7 | 4.5 |
| White on `deep` / `blue` | 11.8 / 4.7 | 4.5 |
| `blue` on white | 4.7 | 4.5 |
| `deep-link` on white | 7.4 | 4.5 |
| `sun` on `blue`, only as 22 px bold (large text) | 3.6 | 3 |
| `sun` on `deep` | 8.9 | 4.5 |
| `slate` on white, `ink` on white | 6.5, 15.1 | 4.5 |
| Input border `control` on white | 4.0 | 3 |
| Focus ring `deep` on white / `mist` / `sun` | 11.8 / 9.7 / 8.9 | 3 |
| Focus ring white on `blue` / `deep` | 4.7 / 11.8 | 3 |

Not allowed: `sun` or `sky` as text on white, white text on `sky` (2.8), and `blue` text on `mist` (3.9). A yellow button has little contrast with a white page (1.3); its text identifies it, so WCAG does not require an edge.

Color is flat: no gradients.

### RevFlow

| Token | HEX | Use |
|---|---|---|
| `surface` | `#F1F6FA` | App background |
| `row-hover` | `#EEF6FC` | Hover on rows and secondary buttons |

Everything else comes from the shared palette. `sky` and `sun-dark` are for the public site only.

Yellow marks only the current page. It is close to the amber of "Needs review", so it must never appear in the content area, where it could be read as a warning.

### Meaning in the dashboard

Red and amber are kept for things that need action. Priority is an order, so it is shown by visual weight, not by a traffic light. Otherwise a valuable lead and a broken automation would both be red.

| Meaning | Text / fill | Icon | Label |
|---|---|---|---|
| High priority | White on `deep` (11.8) | None | High |
| Medium priority | `deep` on `mist` (9.7) | None | Medium |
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
| Headings | Archivo at 100% width, 700. See "Heading weight" below | Archivo 700, at small sizes. Labels and table headers stay Source Sans 3, 600 |
| Body, controls, tables | Source Sans 3, 400 and 600 | Source Sans 3, 400 and 600 |

Archivo is a sturdy grotesque that suits a supplier. Its variable font has weight and width axes, so one file gives the headings and the slightly wider wordmark. It is about 90 KB for Latin, against 35 KB without that axis. Source Sans 3 stays readable at table sizes and has tabular figures. Both are open source and served from our own bundle, so no visitor data goes to a font provider. Fallback: `system-ui, sans-serif`. Use `font-display: swap`.

| Style | Mobile | From 1024 px | Line height |
|---|---|---|---|
| Hero heading | 34 px | up to 56 px | 1.08 |
| Section heading | 32 px | up to 48 px | 1.08 |
| Product group heading | 26 px | up to 36 px | 1.08 |
| Dashboard page title | 24 px | 26 px | 1.25 |
| Attention block title | 22 px | 22 px | 1.25 |
| Card or group heading | 18 px | 18 px | 1.35 |
| Metric number | 32 px | 40 px | 1.1 |
| Body, public | 17 px | 17 px | 1.6 |
| Body, dashboard | 15 px | 15 px | 1.5 |
| Labels, table headers, metadata | 14 px | 14 px | 1.4 |

- Smallest size anywhere: 14 px.
- Form inputs are at least 16 px, because iOS zooms the page when a smaller input gets focus.
- Text lines stay under about 68 characters.
- Numbers in tables use tabular figures and align right.
- Sentence case everywhere. No all-caps labels.

Sizes are written in `rem` in code, so browser text scaling works. The three large public sizes also grow with the window and have a ceiling in `vw`, so that a long word still fits a 320 px screen when the browser font size is doubled. They live in `.display` classes in `index.css`.

**Heading weight.** Public headings are sentence case, 700. The light-plus-bold headings of the reference site were tried and dropped, because they made the page look like a copy of it.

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
| Touch target | At least 44 px high on public pages and on touch layouts. Links inside a sentence, such as the photo credits, are exempt |

Breakpoints are Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.

## Shape

- **RevFlow:** panels and tables 16 px, inputs and navigation links 10 px, buttons and state badges fully rounded. Source tags keep 4 px corners, so that "who produced this" never looks like a state.
- **Public site:** buttons are fully rounded; inputs and small boxes 10 px; photos, the hero panel, the form sheet and the example slip 16 px. A photo that runs to the window's edge stays square.
- On the public site, lists are still ruled like a printed catalogue: a 2 px `deep` line on top, 1 px lines between items. No row of equal cards.
- In the dashboard, borders separate things. Cards are white with a 1 px `line` border and no shadow.
- No shadows.
- No gradients, glows, glass effects or background blobs.

## Controls

### Buttons

| Variant | Look | Use |
|---|---|---|
| Primary (Northstar) | `sun`, `deep` text; hover `sun-dark` | Header, hero and form submit |
| Primary (RevFlow) | `blue`, white text; hover `deep-link` | "Open in HubSpot" and "Sign in". At most one on a screen |
| Secondary | White, `control` border, `ink` text | Refresh, clear filters, try again |
| Text | Dashboard: `deep-link` color, underlined on hover. Public: `deep` or `deep-link`, always underlined | Low-emphasis actions |

- Height 48 px public, 40 px dashboard (44 px on touch layouts). Weight 600. Horizontal padding 24 px and 16 px.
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

3 px solid outline with a 2 px offset, shown with `:focus-visible`. It is `deep`, and white on `blue` and `deep` backgrounds, such as the RevFlow sidebar. Never removed from a control. Headings that receive focus from a script show no ring, because they are not controls.

### Badge

One shared shape: 14 px text, 600 weight, 24 px high, fully rounded, colors from "Meaning in the dashboard".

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

- **Northstar:** "Northstar" in Archivo 800 at 112% width with "Office Supply" set small beneath it, `deep` with "Office Supply" in `blue` on light backgrounds, all white in the footer. The compass star, `sun` on `deep`, is used only as the favicon.
- **RevFlow:** plain wordmark in Archivo 700, followed by "for Northstar" in Source Sans 3. White and `mist` in the sidebar, `deep` and `slate` on the sign-in page. No symbol. It is an internal tool.

## Pictures

Real photographs only. No AI-generated images, renders, illustrations or icons standing in for products. Sources, creators and licences are in [IMAGE_ATTRIBUTIONS.md](IMAGE_ATTRIBUTIONS.md).

- A photo must show something Northstar supplies, or ordinary supply work: storage, moving stock, an office in use. Nothing staged: no handshakes, no one posing for the camera, no studio arrangements.
- They read as workplace records: real light, small imperfections. None may be presented as Northstar's own premises or staff.
- The hero photo is shown large and without effects, joined to the hero blocks. Where it sits beside them it may be trimmed at the empty left side; the forklift and its load stay whole.
- Photos differ in size and crop on purpose. Do not line them up as equal tiles.
- No text on top of a photo, and no dark overlays.
- WebP in two widths with `srcset`, and with width and height set to prevent layout shift. All but the hero load lazily.
- Decorative photos have empty alt text. Others say what is in the picture.
- A licence that requires credit is credited on the page itself, in the footer.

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
| Voice | An experienced supplier who knows the trade: direct, specific, a little dry. Most sentences just state something | Plain and exact |
| Example | "The machines everyone needs and nobody admits to jamming." | "Slack notification failed after 3 attempts." |
| Avoid | "Solutions", "seamless", "elevate", invented statistics or testimonials | "Oops", exclamation marks, unexplained field names |

Enum values are never shown raw. Display labels are listed in [DASHBOARD_UX_SPEC.md](DASHBOARD_UX_SPEC.md#display-labels).
