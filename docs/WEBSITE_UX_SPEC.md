# Public website UX specification

One page at `/` for Northstar Office Supply, ending in a request-a-quote form. Colors, type and controls are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Field rules are in [BUSINESS_RULES.md](BUSINESS_RULES.md#lead-fields-proposed).

**Decided by the owner:** the section list, the embedded form, and no shop, cart, accounts, payments or extra pages.
**Approved with Phase 1:** field order and form behavior. Layout, copy and photography were redesigned at the owner's request before Phase 3, and again after Phase 8. On 25 December 2026 the owner chose the current palette from the Cebu Pacific website as a reference; structure, copy and photos stayed.

**The idea:** a supplier's trade catalogue and its order form. Plain statements, ordinary workplace photographs, clear type, ruled lines and flat blocks of yellow and blue. Some sections are only information and look like it.

## Who it is for

An office manager or buyer who needs furniture, supplies or equipment for a business. They want to know three things: do you sell what I need, do you sell to companies like mine, and how do I get a price.

## Content rules

- Northstar is fictional, so the page makes **no claim that would need evidence**: no customer counts, years in business, testimonials, client logos, certifications or awards.
- It promises no price, stock level, delivery date or reply time, because no business rule defines one.
- The photographs are from other places. Nothing on the page says or implies that they show Northstar's premises or staff.
- The footer says plainly that this is a demonstration.

## Page order

| # | Section | `id` | Background |
|---|---|---|---|
| 1 | Header | | White |
| 2 | Hero and contents | `top` | White, with one panel of `blue`, `sun` and photo |
| 3 | What we supply | `products` | White |
| 4 | Who we supply | `company` | `blue` |
| 5 | Ordering | `how-it-works` | White |
| 6 | Request a quote | `request-a-quote` | `mist` |
| 7 | Contact and footer | `contact` | `deep` |

The page has one `h1`, in the hero. Every other section starts with an `h2`.

## Sections

### 1. Header

- **Purpose:** identify the company and keep the form one click away.
- **Content:** the full name "Northstar Office Supply" (to `#top`); What we supply, Who we supply, Ordering, Contact; from 1280 px the phone number as plain text; button "Request a quote".
- **Layout:** one sticky white row with a `mist` line below. It is not sticky on very short windows, where it would cover the page.
- **Interaction:** links scroll to the section and move keyboard focus to its heading, which `scroll-margin-top` keeps clear of the header. The first focusable item is "Skip to main content".
- **Responsive:** below 1024 px the links move behind a "Menu" button with `aria-expanded`. The quote button stays visible and reads "Quote" below 384 px. The menu closes on selection, on Escape (focus returns to the button) and on resize. It is a disclosure, not a modal, so focus is not trapped.

### 2. Hero and contents

- **Purpose:** say what Northstar sells, to whom, and where each thing is.
- **Content:** `h1` "Office furniture, supplies and equipment for businesses."; "For small offices and whole new floors, as a single order or a regular one."; one yellow button, "Request a quote". A forklift photo with no text or effect on it. A contents list of the four product groups, numbered as they are below, each with its items.
- **Layout:** the heading across the top, then one rounded panel: a `blue` block with the line and button, a `sun` block with the contents list, a `sky` stripe and the photo. From 1024 px the two blocks sit beside the photo; below that everything stacks in that order. Beside the blocks the photo may be trimmed at its empty left side, never into the forklift.
- **Interaction:** contents entries jump to the group and focus its heading. The button focuses the form's heading, not the first field, so that a mobile keyboard does not open unasked.
- **Responsive:** one column below 1024 px; the contents list is two columns from 640 to 1023 px, and shows the group names only from 1024 to 1279 px. The heading and button are visible without scrolling at 375 x 667.

### 3. What we supply

- **Purpose:** answer "do you sell what I need?", and help the buyer write a request that can be quoted.
- **Content:** `h2` "What we supply". "Four ranges. If something isn't listed, ask anyway." Then four numbered groups, each with a line, its items and what to include in a quote request:

  | Group | Items | What to include | Photo |
  |---|---|---|---|
  | 1 Paper and writing | Paper, notebooks, pens and pencils, envelopes | Paper size, weight and color, and reams a month | Tall, at left |
  | 2 Desk and filing | Staplers and tape, clips and pins, files and folders, desk organizers | Binder and folder sizes and colors, how many people, one-off or regular | Small square, at right |
  | 3 Furniture | Desks, task chairs, meeting tables, storage and shelving | How many people, the space, and whether there is an elevator or only stairs | Large, at left |
  | 4 Equipment | Printers, shredders, labelers, whiteboards | How many people share it, what it must do and how much it is used | Wide strip across the column |

  Below: "Photos show the kind of thing we supply, not specific models." and "Not sure what it's called? Describe it and we'll work it out." with a link to the form.
- **Interaction:** none on the groups. They are not links and must not look clickable, because no product pages exist.

These groups describe products. They are **not** the inquiry categories (`bulk-order`, `office-setup` and so on), which describe the type of inquiry. The two lists must not be mixed.

### 4. Who we supply

- **Purpose:** answer "do you sell to companies like mine?"
- **Content:** `h2` "Who we supply". "Businesses, from an office of a few desks to a whole new floor." Three kinds of order: one-off, bulk and regular. "A person on our sales team reads each request before anyone replies."
- **Layout:** a racking photo against the left edge of the window, a `sky` stripe, then the text. Below 1024 px the photo goes first at full width.

### 5. Ordering

- **Purpose:** remove doubt about what happens after sending the form, and show what a useful request looks like.
- **Content:** `h2` "What happens after you send it". An ordered list: "It reaches our sales team.", "A person reads it.", "We get back to you." Beside it, a slip labeled "An example request", with notes marking what, how many, when and budget.
- **Layout:** the slip sits beside the list from 1024 px and below it on smaller screens.

The page does not explain AI classification, but the form's privacy note says that software helps sort requests.

### 6. Request a quote

- **Purpose:** collect a complete inquiry with little effort. This is the reason the page exists.
- **Content:** `h2` "Request a quote"; "Five answers are required:" and the five listed; a line saying that the rest is marked optional.
- **Layout:** from 1024 px, the introduction in 4 columns stays in view beside the form in 8.
- The complete behavior is specified under [Quote form](#quote-form).

### 7. Contact and footer

- **Purpose:** offer another way to get in touch, credit the photographs and be honest about the project.
- **Content:**
  - `h2` "Contact"
  - Email `sales@northstar.example.com` and phone `(555) 010-0142`. The domain and number are reserved for examples and reach nobody, so they are shown as **plain text**, not links that would fail.
  - Repeat of the section links
  - "Northstar Office Supply is a fictional business, created for a portfolio project. Please do not enter real personal information."
  - While the dashboard uses sample data, a link: "View the RevFlow dashboard demo".
  - A closed `<details>` labeled "Photo credits": creator, title, source and licence for each photo, and how they were changed. A visible line above it says that the photos do not show Northstar’s premises or staff.

## Quote form

### Field evaluation

The brief proposed seven fields. Checked against the data model:

| Proposed | Result | Reason |
|---|---|---|
| Full name | Split into `firstName` and `lastName` | The data model and HubSpot both store two fields. Splitting one text box in code gets many real names wrong. |
| Business email | `email`, labeled "Work email" | No rule rejects free email providers, so the form accepts them. |
| Company name | `companyName` | Matches. |
| Phone number | `phone`, optional | Matches. |
| Inquiry category | `customer_inquiry_category`, optional | Decided by the owner (D1). It is stored separately from the AI's `ai_inquiry_category`, is never overwritten by it, and earns no points. |
| Estimated order value | `budgetRange`, optional, labeled "Rough budget" | Scoring uses fixed ranges, so this is a list of ranges, not a number. |
| Inquiry details | `message` | Matches. |

**Two fields the brief left out are kept:** `companySize` and `timeline`. They are in the business rules and carry 30 of the 100 scoring points. Without them the highest possible score is exactly 70, so a lead would reach High priority only with the top value in every other factor.

The decisions are recorded in [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md#decisions).

### Fields, in order

The message comes first because it is what the visitor came to say, and it is the most valuable input to the workflow.

**Group 1: "Your order"**

| Field | Label | Input | Required | Placeholder | Help text |
|---|---|---|---|---|---|
| `message` | What should we quote for? | `textarea`, 6 rows, grows | Yes | None | "List items and quantities if you have them. For example: 25 desks and chairs for a new office." Counter from 1,800 characters: "1,850 of 2,000". |
| `customer_inquiry_category` | What kind of request is it? (optional) | `select` | No | First option "Select a type" | None |
| `budgetRange` | Rough budget (optional) | `select` | No | First option "Select a range" | "In US dollars. A guess is fine." |
| `timeline` | When do you need it? (optional) | `select` | No | First option "Select a timeframe" | None |

**Group 2: "Your details"**

| Field | Label | Input | Required | Placeholder | Help text |
|---|---|---|---|---|---|
| `firstName` | First name | `text`, `autocomplete="given-name"` | Yes | None | None |
| `lastName` | Last name | `text`, `autocomplete="family-name"` | Yes | None | None |
| `email` | Work email | `email`, `autocomplete="email"` | Yes | `name@company.com` | "We'll reply here." |
| `phone` | Phone (optional) | `tel`, `autocomplete="tel"` | No | None | "Only if you'd rather we call." |
| `companyName` | Company or organization | `text`, `autocomplete="organization"` | Yes | None | None |
| `companySize` | How many people work there? (optional) | `select` | No | First option "Select a size" | None |

Option labels:

| Field | Value to label |
|---|---|
| `customer_inquiry_category` | `bulk-order` Bulk order; `office-setup` Setting up an office; `recurring-supply` Regular supply arrangement; `product-question` Question about a product; `support` Help with an existing order; `other` Something else |
| `budgetRange` | `under-1000` Under $1,000; `1000-4999` $1,000 to $4,999; `5000-19999` $5,000 to $19,999; `20000-plus` $20,000 or more |
| `timeline` | `within-30-days` Within 30 days; `1-3-months` 1 to 3 months; `over-3-months` More than 3 months; `not-sure` Not sure yet |
| `companySize` | `1-10` 1 to 10 people; `11-50` 11 to 50; `51-200` 51 to 200; `201+` 201 or more |

Native `select` elements are used: they work with every keyboard, screen reader and phone without extra code.

**Layout:** an order sheet. A blue title strip reads "Quote request", and each question is a ruled row. From 1024 px a control is only as wide as its answer needs; the message box takes the full column.

| Width | Rows |
|---|---|
| Under 640 px | One column, label above the control |
| 640 to 1023 px | Label above the control. Short fields share a row: budget with timing, first with last name, email with phone, company with size |
| From 1024 px | Label and help text at left, control at right, one field per row |

### Validation and error text

The limits come from BUSINESS_RULES.md. Text is trimmed before checking.

| Field | Condition | Message |
|---|---|---|
| `message` | Empty | "Tell us what you need." |
| | Under 20 characters | "Add a little more detail, at least 20 characters." |
| | Over 2,000 | "Shorten this to 2,000 characters or fewer." |
| `firstName` | Empty / over 80 | "Enter your first name." / "Use 80 characters or fewer." |
| `lastName` | Empty / over 80 | "Enter your last name." / "Use 80 characters or fewer." |
| `email` | Empty / invalid / over 254 | "Enter your work email." / "Enter an email address like name@company.com." / "Use 254 characters or fewer." |
| `companyName` | Empty / over 120 | "Enter your company name." / "Use 120 characters or fewer." |
| `phone` | Wrong characters or length | "Enter 7 to 20 characters, using only digits, spaces and + - ( )." |

- **Timing:** nothing is checked while a field is first being typed. Every field is checked on submit. After that, a field with an error is checked again as it changes, so the error clears as soon as it is fixed.
- **Over-limit text** is never cut silently. The form does not use `maxlength`, because a paste would lose its end without warning.
- **Selects** cannot hold an invalid value in the form. n8n checks them anyway.

### Privacy note

Above the button: "We use these details to respond to your request. Software helps us sort requests, and a person reviews them before we reply."

### Submission

1. The visitor presses "Send request" or Enter in a single-line field.
2. If fields are invalid: errors appear, focus moves to the first invalid field, and nothing is sent. With more than one, a line by the button says how many, for example "3 answers need another look."
3. If valid, the form sends the payload with a `submissionId`. The transport is specified in [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md).

| State | What the visitor sees |
|---|---|
| **Idle** | Button "Send request" |
| **Sending** | Button "Sending request..." with a spinner. It ignores further presses. Text fields are read-only, and selects, which have no read-only state, are disabled but keep full-contrast text. The values are captured before this happens, so none are lost. After 5 seconds: "Still sending. Please keep this page open." |
| **Success** | The form is replaced by a panel. Heading "Got it, Ana.", which takes focus. "Your request is saved. Our sales team will read it and reply to ana@example.com. If anything is unclear, they'll ask." This is true only because n8n stores the request before it answers (decision D10). Under "What you asked for": the message, the timing and budget if chosen, the company, and the phone number if given. Button "Send another request". |
| **Field errors from the server (400)** | Shown on the matching fields exactly like local errors, with focus on the first. An error for an unknown field appears in the form message. |
| **Server error, timeout or offline** | A message above the button, announced to screen readers: "We couldn't confirm that your request was sent. Your details are still here. Please try again." Button "Try again". |
| **Sample mode** (no webhook connected) | A permanent notice above the form: "Demo: this form is not connected yet. Nothing you enter is sent." The success panel has the heading "Demo complete." and the text "Your request passed validation, but nothing was sent.", because "Your request is saved" would be untrue. |

The wording is "couldn't confirm", not "failed", because after a timeout the request may have arrived.

The success panel gives no reference number, score, category or priority. The customer cannot use them, and the last three are internal. It promises no reply time. In sample mode it repeats nothing back.

### Duplicate prevention

| Situation | What the form does |
|---|---|
| Double click, or Enter pressed twice | A second submission is ignored while one is pending |
| Retry with nothing changed | Same `submissionId`, so n8n returns the earlier outcome |
| Retry after a 400 | Same `submissionId`, because nothing was stored |
| Edited, then resent after a timeout or server error | New `submissionId`. If the first attempt did arrive, reusing the ID would silently discard the edit. |
| "Send another request" | Empty form and new `submissionId` |
| Page reloaded and sent again | New `submissionId`. n8n's rule for the same email and message within 24 hours catches it. |

The form reduces duplicates. n8n is what guarantees them. A duplicate gets the normal success panel, because from the customer's side it did succeed.

**Known limits of the fourth case**, if the first attempt did arrive:

- The message was changed: sales may see two similar inquiries. That is better than losing the correction.
- Only another field was changed, such as the phone number: n8n's rule for the same email and message still treats it as a duplicate. n8n keeps the resent details for the CRM step (decision D9).

### Form accessibility

- Each group is a `fieldset` with a `legend`. Each input has a visible `label`.
- Help and error text are linked with `aria-describedby`. Invalid fields have `aria-invalid`.
- Required inputs have `aria-required`. The form uses `noValidate`, so one consistent set of messages is shown.
- The counter is announced politely and only near the limit.
- Tab order matches the visual order in both layouts.
- Entered text survives every error state.

## Page metadata

The page has a title, a description, `lang="en"`, a favicon from the star mark, and `noindex`, because a fictional business should not appear in search results.

## Data needed

None to display the page. All content is static. The form sends the lead's source fields only.
