# STOCKMIND

**Your Stock. Your Data. Your AI.**
**Local-First AI Inventory & Operations Management**

*An interactive portfolio demonstration.*

STOCKMIND is an internal inventory and operations system: staff run the stock room from WhatsApp in plain language, and
stock reports, quotations and invoices are produced as internal admin documents. It is not a customer-facing sales bot. A **locally hosted AI** model
interprets the message. A **controlled transaction engine** reads every figure from the database and puts every change through
a preview, a single-use confirmation code, role permissions and, where needed, a second person's approval. Every step lands in a
**hash-chained audit trail**.

> **This repository is a fictional, browser-only simulation.** No AI model, WhatsApp account, database or Google account is
> contacted, and all products, customers and staff are invented. The underlying system is a working local application. See
> "Simulated vs verified" below.

## Try it

- **Online:** https://lukerayan-wq.github.io/stockmind-demo/ (live once GitHub Pages is enabled).
- **Locally:** download the folder and open `index.html` in any modern browser. Nothing needs installing, and it works offline.

### 90-second demo

Ask about stock, record a delivery and confirm it with a one-time code, watch the inventory spreadsheet update, then get the
updated stock report as a PDF. Five clicks.

### Guided tour (about 4 minutes)

1. Ask about stock in plain language.
2. Check a price.
3. Get the inventory report as a real PDF.
4. Report a delivery, then cancel it with **NO + code**.
5. Report it again, confirm with **YES + code**, and watch the spreadsheet mirror sync. Replaying the code does nothing.
6. As the Store Manager, report a shelf-count difference. Trying to approve your own request is refused.
7. Switch to the Owner and approve it under **Approvals**.
8. Get the updated report.
9. Issue a quotation and invoice it (both as PDFs).
10. Check the **History** is intact, try altering a past record (on a copy), then reset.

You can also type freely (for example `laptops`, `price of the curve monitor`, `we received 5 wireless mice at $9 each`, or
`set price of the router to $109` as the Owner) and switch between the three staff roles.

The page is written for non-technical readers first; architecture, controls and testing evidence sit in expandable
"For technical reviewers" sections.

## Running costs

The language model runs locally, so there are **no recurring LLM API fees**. The real system still has costs: the PC,
its electricity, and WhatsApp Business messaging fees under Meta's pricing. No savings figures are claimed.

## What the demo shows

| Capability | In this demo |
|---|---|
| WhatsApp enquiries in plain language | In-page chat; deterministic rules stand in for the local LLM |
| Database-verified answers, no guessing | Figures read from the in-browser data; unknown items get a question |
| Stock receipt with preview, confirm and cancel | Single-use 4-digit codes; idempotent confirmation |
| Count corrections with segregation of duties | Requester cannot approve; a manager or owner approves |
| Price changes | Owner only; other roles are refused and the refusal is logged |
| Spreadsheet synchronisation | Simulated mirror that updates about 1.4 s after a confirmed change |
| PDF reports, quotations and invoices | Real PDF files generated in the browser, each with a SHA-256 fingerprint |
| Roles and permissions | Sales Associate, Store Manager, Owner (switchable) |
| Audit trail | SHA-256 hash chain with a verify button and a tamper test |
| Reset | One click; data is kept only in your browser's local storage |

## Simulated vs verified

**Simulated here:** the WhatsApp channel, the language model (replaced by rules), Google Sheets, the database (browser storage),
the staff identities and all data.

**Verified in the working software** (aggregate, sanitised facts; December 2026):
- an automated test suite of 2,200+ passing tests;
- a supervised live WhatsApp acceptance session on an owner-controlled business number with fictional stock. In it, a report
  PDF was delivered, and a receipt was previewed, cancelled and then confirmed exactly once;
- automatic spreadsheet sync observed live (about 1–11 s), with every row matching the database afterwards;
- a portable Windows package whose install, restore (row-for-row identical) and start/stop were verified in an isolated test install.

**Not claimed:** production deployment, independent third-party user testing, or 100% AI accuracy. The portable package has
not yet been verified on its target laptop.

## How it was built

The author did the business analysis, process design, requirements, risk controls, acceptance testing and release decisions.
The code was produced with AI coding assistants working under that direction, with every change reviewed and tested against
written acceptance criteria.

## Files

```
index.html            the single-page site
assets/styles.css     midnight navy / electric blue theme, responsive, reduced-motion aware
assets/data.js        fictional products, customers, staff roles and permissions
assets/engine.js      simulated transaction engine: parsing, previews, codes, permissions, approvals, ledger, audit
assets/pdf.js         tiny dependency-free PDF writer (A4, Helvetica)
assets/sha256.js      SHA-256 for the audit chain and document fingerprints
assets/app.js         user interface and guided tour
ARCHITECTURE.md       how the real system is built
BUSINESS-VALUE.md     why it matters to a small business
```

No build step, no frameworks, no external requests, no cookies and no analytics. To host it on GitHub Pages, serve the
repository root (a `.nojekyll` file is included).

## Notes

- All product, customer and staff names are fictional, and any resemblance is coincidental.
- STOCKMIND is a portfolio project name. It is not a registered trademark, and the project is not affiliated with any other
  product or service with a similar name.

## Copyright

© 2026 Luke Rayan. All rights reserved. See [LICENSE](LICENSE). You are welcome to view and use the live demo; copying,
modifying or redistributing the code or content requires written permission. The demo bundles no third-party code, fonts
or images (see LICENSE for details).
