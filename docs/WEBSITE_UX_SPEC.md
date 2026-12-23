# Public website UX specification

One page at `/` for Northstar Office Supply, ending in a request-a-quote form. Colors, type and controls are in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Field rules are in [BUSINESS_RULES.md](BUSINESS_RULES.md#lead-fields-proposed).

**Decided by the owner:** the section list, the embedded form, and no shop, cart, accounts, payments or extra pages.
**Approved with Phase 1:** layout, copy and field order.

## Who it is for

An office manager or buyer who needs furniture, supplies or equipment for a business. They want to know three things: do you sell what I need, do you sell to companies like mine, and how do I get a price.

## Content rules

- Northstar is fictional, so the page makes **no claim that would need evidence**: no customer counts, years in business, testimonials, client logos, certifications or awards.
- It promises no price, stock level, delivery date or reply time, because no business rule defines one.
- The footer says plainly that this is a demonstration.

## Page order

| # | Section | `id` | Background |
|---|---|---|---|
| 1 | Navigation | | White |
| 2 | Hero | `top` | White |
| 3 | Product categories | `products` | `paper` |
| 4 | Why Northstar | `why-northstar` | White |
| 5 | How it works | `how-it-works` | `paper` |
| 6 | Request a quote | `request-a-quote` | White |
| 7 | Contact and footer | `contact` | `navy-dark` |

The page has one `h1`, in the hero. Every other section starts with an `h2`.

## Sections

### 1. Navigation

- **Purpose:** identify the company and keep the form one click away.
- **Content:** wordmark (links to `#top`); links Products, Why Northstar, How it works, Contact; accent button "Request a quote".
- **Layout:** one 72 px row, sticky, with a bottom border. 60 px on mobile.
- **Hierarchy:** the button is the only filled element.
- **Components:** `SiteHeader`, which contains the mobile menu.
- **Interaction:** links scroll to the section and move keyboard focus to its heading. Sections use `scroll-margin-top`, so the sticky header does not cover the heading. The first focusable item on the page is "Skip to main content".
- **Responsive:** below 768 px the links collapse behind a "Menu" button with `aria-expanded`. The quote button stays visible beside it. The menu closes on selection, on Escape (focus returns to the button) and on resize. It is a disclosure, not a modal, so focus is not trapped.

### 2. Hero

- **Purpose:** say what Northstar sells, to whom, and how to start.
- **Content:**
  - `h1`: "Office furniture, supplies and equipment for growing businesses"
  - Text: "Tell us what your workplace needs. Our sales team will review your request and follow up about a quote."
  - Accent button: "Request a quote", to `#request-a-quote`
  - Text link: "See what we supply", to `#products`
  - Decorative catalogue panel of product icons (a photo may replace it; see [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md#pictures))
- **Layout:** from 1024 px, text takes 6 of 12 columns and the panel 6. The panel runs to the right edge of the window. No text sits on it.
- **Hierarchy:** heading, then button, then panel.
- **Components:** `Hero`.
- **Interaction:** the button scrolls to the form and focuses the form heading, not the first field, so that a mobile keyboard does not open unasked.
- **Responsive:** stacks as text, button, panel. The heading and button are visible without scrolling on a 375 x 667 screen.

### 3. Product categories

- **Purpose:** answer "do you sell what I need?"
- **Content:** three groups, taken from the business description in [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md):

  | Group | Listed items |
  |---|---|
  | Furniture | Desks, task chairs, meeting tables, storage and shelving |
  | Everyday supplies | Paper, writing tools, filing, desk accessories |
  | Equipment | Printers, shredders, labelers, whiteboards |

  Below them: "Not sure what to list? Describe the space or the team, and we'll work from that." with a link to the form.
- **Layout:** `h2` "What we supply". Three columns, each with an icon panel, a heading and a plain list. Separated by space, not boxed cards.
- **Hierarchy:** group names must be scannable without reading the items.
- **Components:** `ProductCategories`, with one content array and one small item component in the same file.
- **Interaction:** none on the groups. They are not links and must not look clickable, because no product pages exist.
- **Responsive:** one column on mobile, with a 96 px square icon panel beside the text. Three columns from 768 px.

These groups describe products. They are **not** the inquiry categories (`bulk-order`, `office-setup` and so on), which describe the type of inquiry. The two lists must not be mixed.

### 4. Why Northstar

- **Purpose:** give a buyer reasons that fit a wholesale supplier.
- **Content:** three short statements, limited to things the project supports:
  1. **"One supplier for the whole office."** Furniture, supplies and equipment in a single request.
  2. **"Built for business orders."** From one team's chairs to a complete office, or a regular supply arrangement.
  3. **"A person prepares your quote."** The sales team reviews the details before replying.
- **Layout:** heading in 4 columns on the left, statements stacked in 8 columns on the right with a line between them. This deliberately avoids another row of three.
- **Hierarchy:** statement headings carry the message and the text supports them.
- **Components:** `WhyNorthstar`.
- **Interaction:** none.
- **Responsive:** the heading moves above the statements below 1024 px.

### 5. How it works

- **Purpose:** remove doubt about what happens after sending the form.
- **Content:** an ordered list.
  1. **Send your request.** Tell us what you need, and add budget and timing if you know them.
  2. **We review it.** The request goes to our sales team with the details you gave.
  3. **We follow up.** Someone from sales contacts you by email or phone.
- **Layout:** three numbered columns joined by a thin line. The numbers are real information here, because this is a sequence.
- **Components:** `HowItWorks`.
- **Interaction:** none.
- **Responsive:** a vertical list with the line on the left below 768 px.

The page does not explain AI classification, but the form's privacy note says that software helps sort requests.

### 6. Request a quote

- **Purpose:** collect a complete inquiry with little effort. This is the reason the page exists.
- **Layout:** from 1024 px, an introduction in 4 columns and the form in 8. The form is a white panel with a `line` border. On mobile the border goes, and the form uses the full width.
- **Introduction:** `h2` "Request a quote"; "The more you tell us about quantities and timing, the easier it is to prepare a useful quote."
- **Components:** `LeadForm`, `FormField`, `SubmitResult`.
- The complete behavior is specified under [Quote form](#quote-form).

### 7. Contact and footer

- **Purpose:** offer another way to get in touch, and be honest about the project.
- **Content:**
  - `h2` "Contact"
  - Email `sales@northstar.example.com` and phone `(555) 010-0142`. The domain and number are reserved for examples and reach nobody, so they are shown as **plain text**, not `mailto:` or `tel:` links that would fail.
  - Repeat of the section links
  - Demonstration notice: "Northstar Office Supply is a fictional business, created for a portfolio project. Please do not enter real personal information."
  - While the dashboard uses sample data, the notice also has a link: "View the RevFlow dashboard demo". It is removed when the dashboard shows CRM data.
- **Layout:** three columns (wordmark, contact, links) with the notice across the full width below.
- **Components:** `SiteFooter`.
- **Responsive:** one column on mobile.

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
| Estimated order value | `budgetRange`, optional, labeled "Estimated order value" | Scoring uses fixed ranges, so this is a list of ranges, not a number. |
| Inquiry details | `message` | Matches. |

**Two fields the brief left out are kept:** `companySize` and `timeline`. They are in the business rules and carry 30 of the 100 scoring points. Without them the highest possible score is exactly 70, so a lead would reach High priority only with the top value in every other factor.

The decisions are recorded in [FRONTEND_IMPLEMENTATION_PLAN.md](FRONTEND_IMPLEMENTATION_PLAN.md#decisions).

### Fields, in order

The message comes first because it is what the visitor came to say, and it is the most valuable input to the workflow.

**Group 1: "What do you need?"**

| Field | Label | Input | Required | Placeholder | Help text |
|---|---|---|---|---|---|
| `message` | Inquiry details | `textarea`, 6 rows, grows | Yes | None | "List items and quantities if you have them. For example: 25 desks and chairs for a new office." Counter from 1,800 characters: "1,850 of 2,000". |
| `customer_inquiry_category` | Type of inquiry (optional) | `select` | No | First option "Select a type" | None |
| `budgetRange` | Estimated order value (optional) | `select` | No | First option "Select a range" | "In US dollars. A rough range is fine." |
| `timeline` | When do you need it? (optional) | `select` | No | First option "Select a timeframe" | None |

**Group 2: "Who should we contact?"**

| Field | Label | Input | Required | Placeholder | Help text |
|---|---|---|---|---|---|
| `firstName` | First name | `text`, `autocomplete="given-name"` | Yes | None | None |
| `lastName` | Last name | `text`, `autocomplete="family-name"` | Yes | None | None |
| `email` | Work email | `email`, `autocomplete="email"` | Yes | `name@company.com` | "We'll use this to reply." |
| `phone` | Phone (optional) | `tel`, `autocomplete="tel"` | No | None | None |
| `companyName` | Company name | `text`, `autocomplete="organization"` | Yes | None | None |
| `companySize` | Company size (optional) | `select` | No | First option "Select a size" | None |

Option labels:

| Field | Value to label |
|---|---|
| `customer_inquiry_category` | `bulk-order` Bulk order; `office-setup` Setting up an office; `recurring-supply` Regular supply arrangement; `product-question` Question about a product; `support` Help with an existing order; `other` Something else |
| `budgetRange` | `under-1000` Under $1,000; `1000-4999` $1,000 to $4,999; `5000-19999` $5,000 to $19,999; `20000-plus` $20,000 or more |
| `timeline` | `within-30-days` Within 30 days; `1-3-months` 1 to 3 months; `over-3-months` More than 3 months; `not-sure` Not sure yet |
| `companySize` | `1-10` 1 to 10 people; `11-50` 11 to 50; `51-200` 51 to 200; `201+` 201 or more |

Native `select` elements are used: they work with every keyboard, screen reader and phone without extra code.

**Layout:** two columns from 640 px for name, email with phone, company with size, and value with timing. The message and the type of inquiry are always full width. One column below 640 px, in the same order.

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
2. If fields are invalid: errors appear, focus moves to the first invalid field, and nothing is sent.
3. If valid, the form sends the payload with a `submissionId`. The transport is specified in [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md).

| State | What the visitor sees |
|---|---|
| **Idle** | Button "Send request" |
| **Sending** | Button "Sending request..." with a spinner. It ignores further presses. Text fields are read-only, and selects, which have no read-only state, are disabled but keep full-contrast text. The values are captured before this happens, so none are lost. After 5 seconds: "Still sending. Please keep this page open." |
| **Success** | The form is replaced by a panel. Heading "We've received your request", which takes focus. "Thanks, Ana. Our sales team will review it and contact you at ana@example.com." Button "Send another request". |
| **Field errors from the server (400)** | Shown on the matching fields exactly like local errors, with focus on the first. An error for an unknown field appears in the form message. |
| **Server error, timeout or offline** | A message above the button, announced to screen readers: "We couldn't confirm that your request was sent. Your details are still here. Please try again." Button "Try again". |
| **Sample mode** (no webhook connected) | A permanent notice above the form: "Demo: this form is not connected yet. Nothing you enter is sent." The success panel has the heading "Demo complete." and the text "Your request passed validation, but nothing was sent.", because "We've received your request" would be untrue. |

The wording is "couldn't confirm", not "failed", because after a timeout the request may have arrived.

The success panel gives no reference number, score, category or priority. The customer cannot use them, and the last three are internal.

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
- Only another field was changed, such as the phone number: n8n's rule for the same email and message still treats it as a duplicate, and the edit is lost. The browser cannot fix this. It is decision D9, for Phase 3.

### Form accessibility

- Each group is a `fieldset` with a `legend`. Each input has a visible `label`.
- Help and error text are linked with `aria-describedby`. Invalid fields have `aria-invalid`.
- Required inputs have `aria-required`. The form uses `noValidate`, so one consistent set of messages is shown.
- The counter is announced politely and only near the limit.
- Tab order matches the visual order in both layouts.
- Entered text survives every error state.

## Page metadata

Title: "Northstar Office Supply | Furniture, supplies and equipment for business". The page has a description, `lang="en"`, a favicon from the star mark, and `noindex`, because a fictional business should not appear in search results.

## Data needed

None to display the page. All content is static. The form sends the lead's source fields only.
