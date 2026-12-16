# STOCKMIND architecture (the real system)

*STOCKMIND - Your Stock. Your Data. Your AI. Local-First AI Inventory & Operations Management.*
An internal staff system; quotations and invoices are internal admin documents.

```
WhatsApp Business (Cloud API)
        │  signed webhook, allow-listed staff numbers
        ▼
Webhook-only process  ── outbound tunnel; no dashboard or login reachable from outside
        │
        ▼
Transaction engine (Python / Django) ───── Local LLM (Ollama + Qwen, on the owner's GPU)
  • validation, previews, single-use codes        interprets language into a JSON-schema request;
  • role permissions, second-person approval      never writes data itself
  • idempotent commands                     
        │
        ├──► PostgreSQL: system of record, append-only stock ledger, hash-chained audit log
        ├──► Document generation: quotation, invoice and stock-report PDFs (SHA-256 fingerprints)
        ├──► Google Sheets: restricted writer publishes one stock tab; stops if the tab was edited by hand
        └──► Staff dashboard: local network only; roles, approvals, settings, AI model selection
```

## Request lifecycle

1. A staff member writes "we received 10 chargers at $21 each".
2. The local LLM (or a deterministic rule, for well-known phrasings) turns it into a structured request.
3. The engine resolves the product from the database. If it is ambiguous, it asks which product; it never guesses.
4. The engine checks the sender's permissions and shows a **preview** with a **single-use code**. Nothing is saved yet.
5. **YES + code** applies the change exactly once: a ledger movement, an audit event and a sheet outbox event.
   **NO + code** cancels it.
6. Changes that need oversight (count corrections) wait for **a different approver**.
7. A background worker publishes the stock tab to the spreadsheet and verifies it by reading it back.

## Deployment

- One Windows PC, with PostgreSQL bound to localhost and the dashboard on the local machine.
- The WhatsApp webhook is exposed only through an outbound tunnel during an authorised connection window.
- A portable package (app + Python + PostgreSQL + launchers) copies to another PC as one folder. Credentials are kept separately,
  in an owner-only folder.
- Only one computer should hold the WhatsApp connection at a time. Before connecting, the supervisor checks whether WhatsApp is
  already routed elsewhere and asks before taking over; when it stops it restores the previous configuration. This guards the
  WhatsApp channel only; it is not a general lock on the data.

## This public demo

`assets/engine.js` re-enacts steps 3–7 in the browser with fictional data, so the controls can be experienced without any
backend. It is a simulation, not the production code.
