/* STOCKMIND demo engine: a browser-only SIMULATION of the real system's controlled transaction flow.
   Deterministic rules stand in for the local LLM's language understanding; every change goes through
   preview -> confirmation code -> permission check -> ledger + audit, exactly like the real design. */
(function (g) {
  var D = g.SM_DATA, KEY = "stockmind-demo-v1";
  var money = function (n) { return D.currency + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  var avail = function (p) { return p.onHand - p.reserved; };

  function fresh() {
    return {
      v: 1, products: clone(D.products), persona: "sales", chats: { sales: [], manager: [], owner: [] },
      drafts: {}, adjustments: [], quotes: [], invoices: [], documents: [], movements: [], audit: [],
      sheet: { lastSync: null, pending: [], changed: {} }, seq: { code: 0, adj: 0, quote: 0, inv: 0, doc: 0, mv: 0 },
      startedAt: new Date().toISOString()
    };
  }
  var S = null, listeners = [];
  function load() { try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; } if (!S || S.v !== 1) { S = fresh(); audit("system", "demo_started", "Fictional demo data loaded", {}); } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* private mode: memory only */ } }
  function emit(kind, data) { save(); listeners.forEach(function (f) { f(kind, data); }); }
  function reset() { S = fresh(); audit("system", "demo_reset", "Demo reset to the original fictional data", {}); emit("reset"); }

  // ------------------------------------------------------------- audit (hash chained, append only)
  function audit(actor, action, summary, detail) {
    var prev = S.audit.length ? S.audit[S.audit.length - 1].hash : "0".repeat(64);
    var ev = { n: S.audit.length + 1, ts: new Date().toISOString(), actor: actor, action: action, summary: summary,
               detail: detail || {}, channel: (detail && detail.channel) || "system", prev: prev };
    ev.hash = g.sha256(prev + "|" + ev.n + "|" + ev.ts + "|" + actor + "|" + action + "|" + summary + "|" + JSON.stringify(ev.detail));
    S.audit.push(ev);
    return ev;
  }
  function verifyChain(list) {
    list = list || S.audit;
    var prev = "0".repeat(64);
    for (var i = 0; i < list.length; i++) {
      var e = list[i], h = g.sha256(prev + "|" + e.n + "|" + e.ts + "|" + e.actor + "|" + e.action + "|" + e.summary + "|" + JSON.stringify(e.detail));
      if (e.prev !== prev || e.hash !== h) return { ok: false, at: e.n };
      prev = e.hash;
    }
    return { ok: true, count: list.length };
  }

  // ------------------------------------------------------------- language rules (stand-in for the local LLM)
  var STOP = "the a an of for me please can i we us our you do have has how many much is are any what whats in stock available price cost to send get give report inventory pdf there some".split(" ");
  function norm(t) { return String(t).replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim(); }
  function tokens(t) {
    return t.toLowerCase().replace(/(\d+)\s*(gb|tb|w|in|")\b/g, "$1$2").replace(/[^a-z0-9\- ]/g, " ").split(/\s+/)
      .filter(function (w) { return w && STOP.indexOf(w) < 0; })
      .map(function (w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; });
  }
  function findProducts(text) {
    var t = text.toLowerCase(), bySku = S.products.filter(function (p) { return t.indexOf(p.sku.toLowerCase()) >= 0; });
    if (bySku.length) return { hits: bySku, exact: true };
    var tk = tokens(text);
    if (!tk.length) return { hits: [] };
    var scored = S.products.map(function (p) {
      var hay = (p.words + " " + p.name + " " + p.cat).toLowerCase().replace(/[^a-z0-9\- ]/g, " ").split(/\s+/)
        .map(function (w) { return w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? w.slice(0, -1) : w; });
      var s = tk.filter(function (w) { return hay.indexOf(w) >= 0; }).length;
      return { p: p, s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; });
    if (!scored.length) return { hits: [], unknown: tk };
    var top = scored[0].s, best = scored.filter(function (x) { return x.s === top; }).map(function (x) { return x.p; });
    return { hits: best, exact: best.length === 1 && top >= 2 };
  }
  function findCustomer(text) {
    var t = text.toLowerCase();
    return D.customers.filter(function (c) { return t.indexOf(c.id.toLowerCase()) >= 0 || c.words.split(" ").some(function (w) { return t.indexOf(w) >= 0; }); })[0];
  }
  function nextCode() { S.seq.code++; return String(1000 + ((S.seq.code * 7919 + 4243) % 9000)); }
  function can(persona, perm) { return D.personas[persona].perms.indexOf(perm) >= 0; }
  function who(persona) { var p = D.personas[persona]; return p.name + " (" + p.title + ")"; }
  function line(p) { return "*" + p.name + "*\n" + p.sku + " · " + p.loc + "\n" + money(p.price) + " · " + (avail(p) > 0 ? "✅ " + avail(p) + " available" : "❌ none available"); }

  // ------------------------------------------------------------- documents
  function addDoc(kind, name, bytes, meta) {
    S.seq.doc++;
    var b64 = ""; for (var i = 0; i < bytes.length; i += 8192) b64 += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    var d = { id: S.seq.doc, kind: kind, name: name, ts: new Date().toISOString(), sha: g.sha256(b64), size: bytes.length,
              data: btoa(b64), meta: meta || {} };
    S.documents.push(d);
    return d;
  }
  function header(doc, title, sub) {
    doc.rect(0, 0, g.SMPDF.W, 70, "#0b1a33");
    doc.text(40, 32, "STOCKMIND", { size: 18, bold: true, color: "#ffffff" });
    doc.text(40, 50, "Your Stock. Your Data. Your AI.", { size: 9, color: "#8fb8ff" });
    doc.text(555, 32, title, { size: 14, bold: true, color: "#ffffff", align: "right" });
    doc.text(555, 50, sub, { size: 9, color: "#c9d8f2", align: "right" });
  }
  function footer(doc, page, pages) {
    doc.line(40, 805, 555, 805);
    doc.text(40, 820, "Fictional demonstration data - STOCKMIND public portfolio demo. Not a real business document.", { size: 7.5, color: "#6b7a90" });
    doc.text(555, 820, "Page " + page + " of " + pages, { size: 7.5, color: "#6b7a90", align: "right" });
  }
  function stamp() { var d = new Date(); return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); }
  function reportPdf(filter, persona) {
    var rows = S.products.filter(function (p) { return !filter || p.cat.toLowerCase().indexOf(filter) >= 0 || p.loc.toLowerCase() === filter; });
    var per = 26, pages = Math.max(1, Math.ceil(rows.length / per)), doc = new g.SMPDF.Doc(), tot = { on: 0, res: 0, av: 0, val: 0 };
    rows.forEach(function (p) { tot.on += p.onHand; tot.res += p.reserved; tot.av += avail(p); tot.val += avail(p) * p.price; });
    for (var pg = 0; pg < pages; pg++) {
      if (pg) doc.page();
      header(doc, "Stock report", (filter ? "Filter: " + filter : "All products") + " · " + stamp());
      if (pg === 0) {
        [["Lines", rows.length], ["On hand", tot.on], ["Reserved", tot.res], ["Available", tot.av], ["Sell value", money(tot.val)]].forEach(function (k, i) {
          doc.rect(40 + i * 104, 88, 96, 44, "#eef4ff");
          doc.text(48 + i * 104, 104, k[0], { size: 8, color: "#4a5b75" });
          doc.text(48 + i * 104, 123, String(k[1]), { size: 13, bold: true, color: "#0b1a33" });
        });
      }
      var y = pg === 0 ? 160 : 100, cols = [[40, "SKU"], [148, "Product"], [330, "Location"], [420, "On hand", 1], [462, "Res.", 1], [505, "Avail.", 1], [555, "Price", 1]];
      doc.rect(40, y - 13, 515, 18, "#1f6feb");
      cols.forEach(function (c) { doc.text(c[2] ? c[0] : c[0] + 4, y, c[1], { size: 8.5, bold: true, color: "#ffffff", align: c[2] ? "right" : "left" }); });
      rows.slice(pg * per, pg * per + per).forEach(function (p, i) {
        y += 22; if (i % 2) doc.rect(40, y - 14, 515, 21, "#f5f8fd");
        doc.text(44, y, p.sku, { size: 8 }); doc.text(148, y, p.name, { size: 8.5 }); doc.text(330, y, p.loc, { size: 8.5 });
        doc.text(420, y, String(p.onHand), { size: 8.5, align: "right" }); doc.text(462, y, String(p.reserved), { size: 8.5, align: "right" });
        doc.text(505, y, String(avail(p)), { size: 8.5, bold: true, align: "right" }); doc.text(555, y, money(p.price), { size: 8.5, align: "right" });
      });
      footer(doc, pg + 1, pages);
    }
    var name = "STOCKMIND-stock-report-" + (S.seq.doc + 1) + ".pdf";
    return { d: addDoc("report", name, doc.bytes(), { lines: rows.length, onHand: tot.on, available: tot.av, filter: filter || "all", by: persona }), tot: tot, rows: rows.length };
  }
  function partyPdf(kind, num, cust, lines, persona, ref) {
    var doc = new g.SMPDF.Doc(), sub = 0;
    header(doc, kind === "quote" ? "Quotation" : "Invoice", num + " · " + stamp());
    doc.text(40, 100, kind === "quote" ? "Prepared for" : "Bill to", { size: 8.5, color: "#4a5b75" });
    doc.text(40, 116, cust.name + " (fictional)", { size: 12, bold: true });
    doc.text(40, 131, "Customer " + cust.id, { size: 9, color: "#4a5b75" });
    doc.text(555, 100, kind === "quote" ? "Valid for 14 days" : "Issued from quotation " + ref, { size: 9, color: "#4a5b75", align: "right" });
    doc.text(555, 116, "Issued by " + who(persona), { size: 9, color: "#4a5b75", align: "right" });
    var y = 170;
    doc.rect(40, y - 13, 515, 18, "#1f6feb");
    [[44, "Item"], [300, "SKU"], [430, "Qty", 1], [490, "Unit", 1], [555, "Amount", 1]].forEach(function (c) { doc.text(c[0], y, c[1], { size: 8.5, bold: true, color: "#ffffff", align: c[2] ? "right" : "left" }); });
    lines.forEach(function (l) {
      y += 24; sub += l.qty * l.price;
      doc.text(44, y, l.name, { size: 9.5 }); doc.text(300, y, l.sku, { size: 8.5 });
      doc.text(430, y, String(l.qty), { size: 9.5, align: "right" }); doc.text(490, y, money(l.price), { size: 9.5, align: "right" });
      doc.text(555, y, money(l.qty * l.price), { size: 9.5, align: "right" });
    });
    y += 30; doc.line(330, y - 14, 555, y - 14, "#1b2433");
    doc.text(430, y, "Total", { size: 11, bold: true }); doc.text(555, y, money(sub), { size: 11, bold: true, align: "right" });
    doc.text(40, y + 40, kind === "quote" ? "This quotation does not reserve or deduct stock in this demo." : "Demo invoice: taxes, payment terms and numbering are illustrative only.", { size: 8.5, color: "#4a5b75" });
    footer(doc, 1, 1);
    return addDoc(kind, num + ".pdf", doc.bytes(), { customer: cust.name, total: sub, by: persona, ref: ref || null });
  }

  // ------------------------------------------------------------- stock changes (ledger + sheet outbox)
  function move(p, delta, kind, persona, note) {
    var before = p.onHand; p.onHand += delta; S.seq.mv++;
    S.movements.push({ id: S.seq.mv, sku: p.sku, kind: kind, delta: delta, before: before, after: p.onHand, by: persona, ts: new Date().toISOString(), note: note || "" });
    S.sheet.pending.push(p.sku); S.sheet.changed[p.sku] = Date.now();
    return before;
  }
  function draft(persona, kind, data, preview) {
    var code = nextCode(); S.drafts[code] = { code: code, persona: persona, kind: kind, data: data, status: "pending", ts: Date.now() };
    audit(who(persona), kind + "_previewed", "Preview shown, nothing saved (code issued)", { channel: "whatsapp" });
    return { text: preview + "\n\nNothing is saved yet.\n✅ Reply *YES " + code + "* to confirm\n❌ Reply *NO " + code + "* to cancel", code: code, kind: "draft" };
  }

  // ------------------------------------------------------------- the conversation handler
  function handle(persona, raw) {
    var text = norm(raw), low = text.toLowerCase(), m, f, p;
    if (!text) return null;
    if (/^(hi|hello|hey|help|menu|\?)\b/.test(low) && low.length < 20) return { text: helpText() };

    if ((m = low.match(/^(yes|ok|confirm|no|cancel)\s+(\d{4})[.!]*$/))) return confirm(persona, m[2], /^(yes|ok|confirm)$/.test(m[1]));
    if ((m = low.match(/^(approve|reject)\s+(?:correction|adjustment)\s*#?(\d+)/))) return decide(persona, +m[2], m[1] === "approve", "whatsapp");

    var question = /\?\s*$/.test(text) || /^(how|what|is|are|do|does|have|has|any|which|can)\b/.test(low);
    if (/\b(report|pdf)\b/.test(low) && !/^quote|^invoice/.test(low)) {
      if (!can(persona, "report")) return denied(persona, "report");
      f = ["laptop", "monitor", "accessor", "memory", "storage", "network", "showroom", "store"].filter(function (w) { return low.indexOf(w) >= 0; })[0];
      var r = reportPdf(f === "accessor" ? "accessories" : f, persona);
      audit(who(persona), "report_generated", "Stock report PDF (" + (f || "all products") + ")", { channel: "whatsapp", lines: r.rows, available: r.tot.av, sha256: r.d.sha.slice(0, 16) });
      return { text: "📊 *Stock report* · " + (f ? "filter: " + f : "All products") + "\n" + r.rows + " line(s) · On hand " + r.tot.on + " · reserved " + r.tot.res + " · available *" + r.tot.av + "*\n📄 PDF attached (read from the stock database).", doc: r.d.id };
    }
    if ((m = low.match(/^invoice\s+(q-?\d+)/))) {
      if (!can(persona, "invoice")) return denied(persona, "invoice");
      var q = S.quotes.filter(function (x) { return x.num.toLowerCase() === m[1].replace(/^q-?/, "q-").toLowerCase(); })[0];
      if (!q) return { text: "I can't find quotation " + m[1].toUpperCase() + ". I only invoice issued quotations." };
      if (S.invoices.some(function (i) { return i.ref === q.num; })) return { text: "Quotation " + q.num + " already has an invoice. Nothing was created." };
      return draft(persona, "invoice", { ref: q.num }, "🧾 *Invoice preview* from " + q.num + "\n" + q.cust.name + " · total *" + money(q.total) + "*\nStock is not changed by invoices in this demo.");
    }
    if ((m = low.match(/^quote\s+(\d+)\s+(.+?)\s+for\s+(.+)$/))) {
      if (!can(persona, "quote")) return denied(persona, "quote");
      f = findProducts(m[2]); var cust = findCustomer(m[3]);
      if (!f.hits.length) return { text: "I couldn't find \"" + m[2] + "\" in stock, so I won't guess. Try a SKU like SM-LT-AERO14-16." };
      if (f.hits.length > 1) return { text: "Which product?\n" + f.hits.map(function (x) { return "• " + x.sku + " - " + x.name; }).join("\n") };
      if (!cust) return { text: "Which customer? Try: " + D.customers.map(function (c) { return c.name; }).join(", ") + "." };
      p = f.hits[0]; var qty = +m[1];
      if (qty > avail(p)) return { text: "Only " + avail(p) + " x " + p.name + " available - I can't quote " + qty + "." };
      return draft(persona, "quote", { sku: p.sku, qty: qty, cust: cust.id }, "📝 *Quote preview* for " + cust.name + "\n" + qty + " x " + p.name + " @ " + money(p.price) + " = *" + money(qty * p.price) + "*");
    }
    if ((m = low.match(/(?:set|change|update)\s+(?:the\s+)?(?:selling\s+)?price\s+(?:of|for)\s+(.+?)\s+to\s+\$?(\d+(?:\.\d+)?)/))) {
      if (!can(persona, "price")) return denied(persona, "price");
      f = findProducts(m[1]); if (f.hits.length !== 1) return ambiguous(f, m[1]);
      p = f.hits[0];
      return draft(persona, "price", { sku: p.sku, price: +m[2] }, "💲 *Price change preview*\n" + p.name + "\n" + money(p.price) + " → *" + money(+m[2]) + "*");
    }
    if (!question && (m = low.match(/(?:received|receive|got|delivered)\s+(\d+)\s+(?:x\s+|units?\s+of\s+)?(.+?)(?:\s+(?:at|@)\s+\$?(\d+(?:\.\d+)?)(?:\s+each)?)?\s*$/))) {
      if (!can(persona, "receive")) return denied(persona, "receive");
      f = findProducts(m[2]); if (f.hits.length !== 1) return ambiguous(f, m[2]);
      p = f.hits[0]; var n = +m[1];
      return draft(persona, "receive", { sku: p.sku, qty: n, cost: m[3] ? +m[3] : null },
        "🔎 I read this as: *receive " + n + " " + p.sku + (m[3] ? " cost " + m[3] : "") + "*\n\n📥 *Stock receipt preview*\n" + p.name + " · " + p.loc + "\n➕ Receive " + n + " unit(s)" + (m[3] ? " at " + money(+m[3]) + " each" : "") + "\nAvailable to sell: " + avail(p) + " → *" + (avail(p) + n) + "*");
    }
    if (!question && (m = low.match(/(?:count|shelf count)\s+(?:for|of)\s+(?:the\s+)?(.+?)\s+(?:is\s+actually|is|=)\s+(\d+)/) || low.match(/^(?:we\s+(?:only\s+)?have|there are)\s+(\d+)\s+(.+?)\s+on the shelf/))) {
      var target = isNaN(+m[2]) ? +m[1] : +m[2], what = isNaN(+m[2]) ? m[2] : m[1];
      if (!can(persona, "count")) return denied(persona, "count");
      f = findProducts(what); if (f.hits.length !== 1) return ambiguous(f, what);
      p = f.hits[0];
      if (target === p.onHand) return { text: "The shelf count already matches the system (" + target + "). Nothing to correct." };
      return draft(persona, "count", { sku: p.sku, target: target, reason: text },
        "🔎 I read this as: *count " + p.sku + " " + target + "*\n\n🧮 *Count correction preview*\n" + p.name + "\nOn the shelf: " + p.onHand + " → *" + target + "* (" + (target - p.onHand > 0 ? "+" : "") + (target - p.onHand) + ")\nNeeds approval by a different person with approval rights.");
    }
    if (/\b(price|cost|how much)\b/.test(low)) {
      if (!can(persona, "ask")) return denied(persona, "ask");
      f = findProducts(low.replace(/\b(price|cost|how much|selling)\b/g, ""));
      if (!f.hits.length) return notFound(f);
      return { text: f.hits.slice(0, 4).map(function (x) { return "💰 " + line(x); }).join("\n\n") + "\n\n_Source: stock database, " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + "_" };
    }
    f = findProducts(low);
    if (f.hits.length) {
      audit(who(persona), "stock_enquiry", "Answered from the stock database", { channel: "whatsapp", products: f.hits.length });
      var total = f.hits.reduce(function (a, x) { return a + avail(x); }, 0);
      return { text: (f.hits.length > 1 ? "*" + f.hits.length + " matching products*, " + total + " unit(s) available:\n\n" : "") + f.hits.slice(0, 5).map(line).join("\n\n") + "\n\n_Source: stock database, " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) + "_" };
    }
    return notFound(f);
  }
  function helpText() {
    return "👋 *STOCKMIND assistant* (demo)\nI answer only from the stock database.\n\nTry:\n• how many 16GB DDR4 do we have?\n• price of the ViewLine 27 monitor\n• send me the inventory report\n• we received 10 65W USB-C chargers at $21 each\n• the shelf count for the 1TB NVMe SSD is actually 23\n• quote 2 SM-LT-AERO14-16 for Northwind\n• invoice Q-0001";
  }
  function notFound(f) {
    return { text: "I couldn't find that in the stock database" + (f && f.unknown ? " (\"" + f.unknown.join(" ") + "\")" : "") + ", so I won't guess.\nTry a product type (laptop, monitor, charger), a model or a SKU, or type *help*." };
  }
  function ambiguous(f, what) {
    if (!f.hits.length) return notFound(f);
    return { text: "Which product did you mean by \"" + what + "\"?\n" + f.hits.slice(0, 6).map(function (x) { return "• " + x.sku + " - " + x.name; }).join("\n") + "\nReply again with the SKU. Nothing was changed." };
  }
  function denied(persona, perm) {
    var label = D.permissionLabels.filter(function (x) { return x[0] === perm; })[0][1];
    audit(who(persona), "permission_denied", label + " refused (role " + D.personas[persona].title + ")", { channel: "whatsapp" });
    return { text: "⛔ " + D.personas[persona].title + "s can't do this: *" + label + "*. Nothing was changed.", kind: "denied" };
  }

  function confirm(persona, code, yes) {
    var d = S.drafts[code];
    if (!d) return { text: "I don't have a pending request with code " + code + ". Nothing was changed." };
    if (d.persona !== persona) return { text: "Code " + code + " belongs to someone else's request. Nothing was changed." };
    if (d.status !== "pending") return { text: "Already " + d.status + " - code " + code + " can only be used once. Nothing was changed again.", kind: "replay" };
    if (!yes) { d.status = "cancelled"; audit(who(persona), d.kind + "_cancelled", "Cancelled by the requester, nothing saved", { channel: "whatsapp" }); return { text: "❌ Draft " + code + " cancelled. Nothing was saved.", kind: "cancelled" }; }
    d.status = "done";
    var x = d.data, p = x.sku ? S.products.filter(function (y) { return y.sku === x.sku; })[0] : null;
    if (d.kind === "receive") {
      var b = move(p, x.qty, "receipt", persona, x.cost ? "cost " + x.cost : "");
      audit(who(persona), "stock_received", "Received " + x.qty + " x " + p.sku, { channel: "whatsapp", sku: p.sku, before: b, after: p.onHand });
      return { text: "✅ *Received " + x.qty + " x " + p.sku + "* at " + p.loc + "\nAvailable to sell now: *" + avail(p) + "*\n🔄 Spreadsheet update queued.", kind: "done", sync: true };
    }
    if (d.kind === "count") {
      S.seq.adj++;
      var a = { id: S.seq.adj, sku: p.sku, from: p.onHand, to: x.target, by: persona, reason: x.reason, status: "pending", ts: new Date().toISOString() };
      S.adjustments.push(a);
      audit(who(persona), "correction_requested", "Count correction #" + a.id + " for " + p.sku + " (" + a.from + " → " + a.to + ")", { channel: "whatsapp", sku: p.sku });
      return { text: "✅ *Correction #" + a.id + " sent for approval*\n" + p.sku + ": " + a.from + " → " + a.to + "\nStock is unchanged until a different person with approval rights approves it (reply *approve correction " + a.id + "* or use the dashboard).", kind: "done" };
    }
    if (d.kind === "price") {
      var old = p.price; p.price = x.price; S.sheet.pending.push(p.sku); S.sheet.changed[p.sku] = Date.now();
      audit(who(persona), "price_changed", p.sku + " " + money(old) + " → " + money(x.price), { channel: "whatsapp", sku: p.sku, before: old, after: x.price });
      return { text: "✅ *Price updated*: " + p.name + " now " + money(x.price) + "\n🔄 Spreadsheet update queued.", kind: "done", sync: true };
    }
    if (d.kind === "quote") {
      S.seq.quote++;
      var cust = D.customers.filter(function (c) { return c.id === x.cust; })[0], num = "Q-" + ("000" + S.seq.quote).slice(-4);
      var lines = [{ sku: p.sku, name: p.name, qty: x.qty, price: p.price }], doc = partyPdf("quote", num, cust, lines, persona);
      S.quotes.push({ num: num, cust: cust, lines: lines, total: x.qty * p.price, by: persona, doc: doc.id });
      audit(who(persona), "quote_issued", num + " for " + cust.name + " (" + money(x.qty * p.price) + ")", { channel: "whatsapp", sha256: doc.sha.slice(0, 16) });
      return { text: "✅ *Quotation " + num + " issued*\nTotal " + money(x.qty * p.price) + "\n📄 PDF attached. Stock is not reduced by quotations.", kind: "done", doc: doc.id };
    }
    if (d.kind === "invoice") {
      var q = S.quotes.filter(function (y) { return y.num === x.ref; })[0]; S.seq.inv++;
      var inum = "INV-" + ("000" + S.seq.inv).slice(-4), idoc = partyPdf("invoice", inum, q.cust, q.lines, persona, q.num);
      S.invoices.push({ num: inum, ref: q.num, total: q.total, by: persona, doc: idoc.id });
      audit(who(persona), "invoice_issued", inum + " from " + q.num + " (" + money(q.total) + ")", { channel: "whatsapp", sha256: idoc.sha.slice(0, 16) });
      return { text: "✅ *Invoice " + inum + " issued* from " + q.num + "\nTotal " + money(q.total) + "\n📄 PDF attached.", kind: "done", doc: idoc.id };
    }
  }
  function decide(persona, id, approve, channel) {
    var a = S.adjustments.filter(function (x) { return x.id === id; })[0];
    if (!a) return { text: "There is no correction #" + id + "." };
    if (!can(persona, "approve")) return denied(persona, "approve");
    if (a.status !== "pending") return { text: "Correction #" + id + " is already " + a.status + ". Nothing was changed.", kind: "replay" };
    if (a.by === persona) { audit(who(persona), "self_approval_refused", "Correction #" + id + ": requester cannot approve own request", { channel: channel }); return { text: "⛔ You can't approve your own correction. A different person with approval rights must.", kind: "denied" }; }
    var p = S.products.filter(function (y) { return y.sku === a.sku; })[0];
    if (approve) {
      a.status = "approved"; a.decidedBy = persona;
      var b = move(p, a.to - p.onHand, "count_correction", persona, "correction #" + id);
      audit(who(persona), "correction_approved", "Correction #" + id + " approved: " + p.sku + " " + b + " → " + p.onHand, { channel: channel, sku: p.sku, before: b, after: p.onHand, requested_by: who(a.by) });
      return { text: "✅ *Correction #" + id + " approved*\n" + p.sku + ": available to sell now *" + avail(p) + "*\n🔄 Spreadsheet update queued.", kind: "done", sync: true };
    }
    a.status = "rejected"; a.decidedBy = persona;
    audit(who(persona), "correction_rejected", "Correction #" + id + " rejected; stock unchanged", { channel: channel, sku: p.sku });
    return { text: "Correction #" + id + " rejected. Stock unchanged.", kind: "done" };
  }
  function syncSheet() {
    if (!S.sheet.pending.length) return 0;
    var n = S.sheet.pending.length; S.sheet.pending = []; S.sheet.lastSync = new Date().toISOString();
    audit("Sheets sync worker", "sheet_published", n + " change(s) published to the spreadsheet mirror (simulated)", { channel: "sync" });
    emit("sync");
    return n;
  }

  g.SM = {
    load: load, reset: reset, on: function (f) { listeners.push(f); }, state: function () { return S; },
    money: money, avail: avail, who: who, can: can, verifyChain: verifyChain, syncSheet: syncSheet,
    send: function (text) {
      var persona = S.persona, t = new Date().toISOString();
      S.chats[persona].push({ dir: "in", text: text, ts: t });
      var r = handle(persona, text) || { text: "" };
      S.chats[persona].push({ dir: "out", text: r.text, ts: new Date().toISOString(), doc: r.doc || null, kind: r.kind || "" });
      emit("message", r);
      return r;
    },
    decide: function (id, approve) { var r = decide(S.persona, id, approve, "dashboard"); emit("decision", r); return r; },
    setPersona: function (p) { S.persona = p; audit(who(p), "session_switched", "Demo viewer switched to " + who(p), { channel: "demo" }); emit("persona"); },
    lastCode: function () { var c = Object.keys(S.drafts).filter(function (k) { return S.drafts[k].persona === S.persona && S.drafts[k].status === "pending"; }); return c.length ? c.sort(function (a, b) { return S.drafts[a].ts - S.drafts[b].ts; })[c.length - 1] : null; },
    docBlob: function (id) { var d = S.documents.filter(function (x) { return x.id === id; })[0]; var s = atob(d.data), b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return { doc: d, blob: new Blob([b], { type: "application/pdf" }) }; },
    tamperTest: function () { var copy = clone(S.audit); if (copy.length > 2) copy[1].summary += " (edited)"; return verifyChain(copy); }
  };
})(window);
