/* STOCKMIND demo UI. Everything runs in the browser; no network requests. */
(function () {
  var SM = window.SM, D = window.SM_DATA, $ = function (s) { return document.querySelector(s); };
  var TOUR_KEY = "stockmind-tour-v2", tour = load(TOUR_KEY) || fresh(), typing = false;
  function fresh() { return { mode: "idle", active: 0, manual: false, verified: false, sawSheet: false, base: null, celebrated: {} }; }
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function saveTour() { try { localStorage.setItem(TOUR_KEY, JSON.stringify(tour)); } catch (e) { /* ignore */ } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function fmt(s) { return esc(s).replace(/\*([^*\n]+)\*/g, "<b>$1</b>").replace(/(^|\s)_([^_\n]+)_/g, "$1<i>$2</i>"); }
  function time(iso) { return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
  function toast(t) { var el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove("show"); }, 3200); }
  var narrow = window.matchMedia("(max-width: 760px)");

  // ---------------------------------------------------------------- mobile view switch (phone / back office)
  function showView(v) {
    document.body.classList.toggle("view-phone", v === "phone"); document.body.classList.toggle("view-office", v === "office");
    $("#view-phone").setAttribute("aria-selected", v === "phone"); $("#view-office").setAttribute("aria-selected", v === "office");
    if (v === "office") $("#office-dot").hidden = true;
  }
  function officeNews() { if (narrow.matches && document.body.classList.contains("view-phone")) $("#office-dot").hidden = false; }
  $("#view-phone").addEventListener("click", function () { showView("phone"); });
  $("#view-office").addEventListener("click", function () { showView("office"); if (isSheet() && !SM.state().sheet.pending.length) markSheetSeen(); });

  // ---------------------------------------------------------------- back-office tabs
  var TABS = ["sheet", "dash", "docs", "audit"];
  function showTab(name, focus) {
    TABS.forEach(function (t) {
      var on = t === name; $("#tab-" + t).setAttribute("aria-selected", on); $("#tab-" + t).tabIndex = on ? 0 : -1; $("#pane-" + t).hidden = !on;
    });
    if (focus) $("#tab-" + name).focus();
    if (name === "sheet" && !SM.state().sheet.pending.length && (!narrow.matches || document.body.classList.contains("view-office"))) markSheetSeen();
  }
  function isSheet() { return $("#tab-sheet").getAttribute("aria-selected") === "true"; }
  function markSheetSeen() { if (SM.state().movements.length && !tour.sawSheet) { tour.sawSheet = true; saveTour(); renderCoach(); } }
  TABS.forEach(function (t, i) {
    var b = $("#tab-" + t);
    b.addEventListener("click", function () { showTab(t); });
    b.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); showTab(TABS[(i + (e.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length], true); }
    });
  });

  // ---------------------------------------------------------------- chat
  function renderChat(hideLast) {
    var S = SM.state(), msgs = S.chats[S.persona], box = $("#chat"), html = "";
    if (!msgs.length) html = '<div class="msg out">' + fmt("👋 Hi " + D.personas[S.persona].name + "! I'm the *STOCKMIND assistant* (demo).\nAsk me about stock in plain language, or type *help*.") + "</div>";
    var list = hideLast ? msgs.slice(0, -1) : msgs;
    list.forEach(function (m) {
      var att = "";
      if (m.doc) {
        var d = S.documents.filter(function (x) { return x.id === m.doc; })[0];
        if (d) att = '<div class="attach"><span class="ico">PDF</span><span>' + esc(d.name) + '</span><button type="button" data-open="' + d.id + '">Open</button></div>';
      }
      html += '<div class="msg ' + m.dir + (m.kind === "denied" ? " denied" : "") + '">' + fmt(m.text) + att + '<span class="meta">' + time(m.ts) + (m.dir === "in" ? " ✓✓" : "") + "</span></div>";
    });
    if (hideLast) html += '<div class="typing">STOCKMIND is typing…</div>';
    box.innerHTML = html; box.scrollTop = box.scrollHeight;
    renderQuick();
  }
  var quickOpen = false;
  function renderQuick() {
    var code = SM.lastCode(), items = code ? ["YES " + code, "NO " + code] : [];
    items = items.concat(["help", "laptops", "monitors in stock?", "inventory report"]);
    var shown = quickOpen ? items : items.slice(0, code ? 2 : 3);
    $("#quick").innerHTML = shown.map(function (t) { return '<button type="button" class="' + (/^(YES|NO) /.test(t) ? "code" : "") + '" data-say="' + esc(t) + '">' + esc(t) + "</button>"; }).join("") +
      '<button type="button" class="more-btn" data-quickmore aria-expanded="' + quickOpen + '">' + (quickOpen ? "Less ▴" : "More ▾") + "</button>";
  }
  function say(text) {
    if (typing || !text) return;
    var r = SM.send(text); typing = true; renderChat(true);
    setTimeout(function () {
      typing = false; renderChat(false); renderAll();
      if (r && r.sync) startSync();
      if (r && r.doc) { toast("📄 PDF ready - open it in the chat or under Documents"); officeNews(); }
    }, 650);
  }
  $("#composer").addEventListener("submit", function (e) { e.preventDefault(); var v = $("#msg").value.trim(); $("#msg").value = ""; say(v); });
  document.addEventListener("click", function (e) {
    var t = e.target.closest("[data-say]"); if (t) { say(t.getAttribute("data-say")); return; }
    var o = e.target.closest("[data-open]"); if (o) { openDoc(+o.getAttribute("data-open")); return; }
    var dl = e.target.closest("[data-dl]"); if (dl) { downloadDoc(+dl.getAttribute("data-dl")); return; }
    var ap = e.target.closest("[data-approve]"); if (ap) { var r = SM.decide(+ap.getAttribute("data-approve"), ap.getAttribute("data-act") === "approve"); toast(r.text.replace(/\*/g, "").split("\n")[0]); renderAll(); if (r.sync) startSync(); return; }
    var st = e.target.closest("[data-start]"); if (st) { start(st.getAttribute("data-start")); return; }
    var j = e.target.closest("[data-step]"); if (j) { tour.active = +j.getAttribute("data-step"); tour.manual = true; saveTour(); renderCoach(); return; }
    var r2 = e.target.closest("[data-run]"); if (r2) { var ij = r2.getAttribute("data-run").split(":"); tour.manual = false; journey()[+ij[0]].a[+ij[1]].run(); return; }
    if (e.target.closest("[data-quickmore]")) { quickOpen = !quickOpen; renderQuick(); var mb = $("#quick [data-quickmore]"); if (mb) mb.focus(); return; }
    if (e.target.closest("[data-exit]")) { tour.mode = "idle"; saveTour(); renderCoach(); return; }
    if (e.target.closest("[data-reset]")) doReset();
  });

  // ---------------------------------------------------------------- documents
  function openDoc(id) {
    var x = SM.docBlob(id), url = URL.createObjectURL(x.blob), w = window.open(url, "_blank", "noopener");
    if (!w) downloadDoc(id);
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function downloadDoc(id) {
    var x = SM.docBlob(id), a = document.createElement("a"), url = URL.createObjectURL(x.blob);
    a.href = url; a.download = x.doc.name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  // ---------------------------------------------------------------- spreadsheet sync (simulated)
  function startSync() {
    var el = $("#sync-state"); el.textContent = "Updating…"; el.classList.add("busy"); renderSheet(false);
    setTimeout(function () {
      SM.syncSheet(); el.textContent = "Up to date · " + time(new Date().toISOString()); el.classList.remove("busy");
      renderSheet(true); renderAudit(); toast("🔄 Inventory spreadsheet updated (simulated)"); officeNews();
      if (isSheet() && (!narrow.matches || document.body.classList.contains("view-office"))) markSheetSeen();
      renderCoach();
    }, 1400);
  }
  function renderSheet(flash) {
    var S = SM.state(), pending = S.sheet.pending, recent = Date.now() - 4000;
    var h = '<thead><tr><th scope="col">Row</th><th scope="col">Product</th><th class="num" scope="col">On hand</th><th class="num" scope="col">Reserved</th><th class="num" scope="col">Available</th><th class="num" scope="col">Price</th><th scope="col">Location</th></tr></thead><tbody>';
    // the spreadsheet shows the LAST PUBLISHED values: rows still pending keep their previous figures until the sync runs
    var shown = S.sheetSnapshot || null;
    S.products.forEach(function (p, i) {
      var v = pending.indexOf(p.sku) >= 0 && shown && shown[p.sku] ? shown[p.sku] : { onHand: p.onHand, reserved: p.reserved, price: p.price };
      var cls = flash && S.sheet.changed[p.sku] > recent - 2000 && pending.indexOf(p.sku) < 0 ? ' class="flash"' : "";
      h += "<tr" + cls + "><td>" + (i + 2) + '</td><td class="prod">' + esc(p.name) + '<span class="sku">' + esc(p.sku) + " · " + esc(p.cat) + "</span></td>" +
        '<td class="num">' + v.onHand + '</td><td class="num">' + v.reserved + '</td><td class="num"><b>' + (v.onHand - v.reserved) + '</b></td><td class="num">' + SM.money(v.price) + "</td><td>" + esc(p.loc) + "</td></tr>";
    });
    $("#sheet").innerHTML = h + "</tbody>";
    if (!pending.length) S.sheetSnapshot = snapshot();
  }
  function snapshot() { var o = {}; SM.state().products.forEach(function (p) { o[p.sku] = { onHand: p.onHand, reserved: p.reserved, price: p.price }; }); return o; }

  // ---------------------------------------------------------------- approvals, documents, history, roles
  var LABEL = { demo_started: "Demo started", demo_reset: "Demo reset", session_switched: "Switched user", stock_enquiry: "Stock question answered",
    receive_previewed: "Delivery previewed", receive_cancelled: "Delivery cancelled", stock_received: "Delivery recorded", correction_previewed: "Count correction previewed",
    correction_cancelled: "Count correction cancelled", correction_requested: "Count correction requested", correction_approved: "Count correction approved",
    correction_rejected: "Count correction rejected", self_approval_refused: "Self-approval refused", permission_denied: "Not allowed for this role",
    price_previewed: "Price change previewed", price_cancelled: "Price change cancelled", price_changed: "Price changed", quote_previewed: "Quotation previewed",
    quote_cancelled: "Quotation cancelled", quote_issued: "Quotation issued", invoice_previewed: "Invoice previewed", invoice_cancelled: "Invoice cancelled",
    invoice_issued: "Invoice issued", report_generated: "Stock report created", sheet_published: "Spreadsheet updated" };
  function label(a) { return LABEL[a] || a.replace(/_/g, " ").replace(/^./, function (c) { return c.toUpperCase(); }); }
  function renderDash() {
    var S = SM.state(), on = 0, res = 0, val = 0;
    S.products.forEach(function (p) { on += p.onHand; res += p.reserved; val += SM.avail(p) * p.price; });
    var pend = S.adjustments.filter(function (a) { return a.status === "pending"; });
    $("#kpis").innerHTML = [["Products", S.products.length], ["Units on hand", on], ["Available to sell", on - res], ["Stock value", SM.money(val)], ["Awaiting approval", pend.length]]
      .map(function (k) { return '<div class="kpi"><span>' + k[0] + "</span><b>" + k[1] + "</b></div>"; }).join("");
    $("#pending-pill").hidden = !pend.length; $("#pending-pill").textContent = pend.length;
    var me = S.persona;
    $("#approvals").innerHTML = S.adjustments.length ? S.adjustments.slice().reverse().map(function (a) {
      var p = S.products.filter(function (x) { return x.sku === a.sku; })[0], why = "";
      if (a.status === "pending") {
        if (!SM.can(me, "approve")) why = D.personas[me].title + "s cannot approve - switch to the Store Manager or Owner";
        else if (a.by === me) why = "You asked for this change, so someone else must approve it";
      }
      var btns = a.status === "pending" ? '<button class="btn small primary" type="button" data-approve="' + a.id + '" data-act="approve">Approve</button> <button class="btn small" type="button" data-approve="' + a.id + '" data-act="reject">Reject</button>' : '<span class="small ' + (a.status === "approved" ? "yes" : "no") + '">' + a.status + " by " + esc(SM.who(a.decidedBy)) + "</span>";
      return '<div class="approval"><div><b>Count correction #' + a.id + "</b> · " + esc(p.name) + "<br><span class=\"small\">Shelf count " + a.from + " → " + a.to + " · asked by " + esc(SM.who(a.by)) + "</span>" + (why ? '<div class="why">ⓘ ' + esc(why) + "</div>" : "") + "</div><div>" + btns + "</div></div>";
    }).join("") : '<p class="empty">Nothing waiting. Count corrections requested on WhatsApp appear here.</p>';
    $("#ledger").innerHTML = "<thead><tr><th>Time</th><th>Product</th><th>What happened</th><th class=\"num\">Change</th><th class=\"num\">Before → after</th><th>By</th></tr></thead><tbody>" +
      (S.movements.length ? S.movements.slice().reverse().map(function (m) { return "<tr><td>" + time(m.ts) + "</td><td>" + esc(m.sku) + "</td><td>" + (m.kind === "receipt" ? "delivery" : "count correction") + '</td><td class="num">' + (m.delta > 0 ? "+" : "") + m.delta + '</td><td class="num">' + m.before + " → " + m.after + "</td><td>" + esc(SM.who(m.by)) + "</td></tr>"; }).join("") : '<tr><td colspan="6" class="empty">No stock changes yet.</td></tr>') + "</tbody>";
    var sd = S.quotes.map(function (q) { return "<li>" + q.num + " · " + esc(q.cust.name) + " · " + SM.money(q.total) + " · by " + esc(SM.who(q.by)) + "</li>"; })
      .concat(S.invoices.map(function (i) { return "<li>" + i.num + " (from " + i.ref + ") · " + SM.money(i.total) + " · by " + esc(SM.who(i.by)) + "</li>"; }));
    $("#sales-docs").innerHTML = sd.length ? "<ul>" + sd.join("") + "</ul>" : '<p class="empty">None yet. Quotations and invoices never change stock.</p>';
  }
  function renderDocs() {
    var S = SM.state();
    $("#docs-pill").hidden = !S.documents.length; $("#docs-pill").textContent = S.documents.length;
    var kind = { report: "Stock report", quote: "Quotation", invoice: "Invoice" };
    $("#docs").innerHTML = S.documents.length ? S.documents.slice().reverse().map(function (d) {
      return '<div class="doc"><span class="ico">PDF</span><div class="grow"><b>' + esc(d.name) + "</b><br><span class=\"small muted\">" + kind[d.kind] + " · " + time(d.ts) + " · " + Math.round(d.size / 1024 * 10) / 10 + " KB · by " + esc(SM.who(d.meta.by)) +
        "</span></div><button class=\"btn small\" type=\"button\" data-open=\"" + d.id + "\">Open</button><button class=\"btn small ghost\" type=\"button\" data-dl=\"" + d.id + "\">Download</button></div>";
    }).join("") : '<p class="empty">No documents yet. Ask for the inventory report on WhatsApp.</p>';
  }
  function renderAudit() {
    var S = SM.state();
    $("#audit").innerHTML = S.audit.slice().reverse().map(function (e) {
      var warn = /denied|refused/.test(e.action);
      return '<li class="' + (warn ? "warn" : "") + '"><b>' + esc(label(e.action)) + "</b> · " + esc(e.actor) + " · <span class=\"muted\">" + esc(e.channel) + " · " + time(e.ts) + "</span><br>" + esc(e.summary) +
        '<span class="fp">#' + e.n + " fingerprint " + e.hash.slice(0, 16) + "… linked to " + e.prev.slice(0, 8) + "…</span></li>";
    }).join("");
  }
  function renderRoles() {
    var P = D.personas, ids = ["sales", "manager", "owner"];
    $("#roles").innerHTML = "<thead><tr><th>Action</th>" + ids.map(function (i) { return "<th>" + P[i].name + " · " + P[i].title + "</th>"; }).join("") + "</tr></thead><tbody>" +
      D.permissionLabels.map(function (l) { return "<tr><td>" + l[1] + "</td>" + ids.map(function (i) { return SM.can(i, l[0]) ? '<td class="yes">✔ yes</td>' : '<td class="no">-</td>'; }).join("") + "</tr>"; }).join("") +
      '<tr><td>Approve their own request</td><td class="no">never</td><td class="no">never</td><td class="no">never</td></tr></tbody>';
  }
  $("#show-fp").addEventListener("change", function (e) { $("#audit").classList.toggle("show-fp", e.target.checked); });
  $("#verify").addEventListener("click", function () {
    var r = SM.verifyChain(), o = $("#verify-out");
    o.className = "small " + (r.ok ? "ok" : "bad"); o.textContent = r.ok ? "✔ History intact: all " + r.count + " records check out." : "✖ History altered at record #" + r.at;
    tour.verified = true; saveTour(); renderCoach();
  });
  $("#tamper").addEventListener("click", function () {
    var r = SM.tamperTest(), o = $("#verify-out");
    o.className = "small bad"; o.textContent = r.ok ? "Do a few actions first, then try again." : "✖ Detected: altering one past record (on a copy) is caught at record #" + r.at + ". Your demo data is untouched.";
  });
  $("#persona").addEventListener("change", function (e) { SM.setPersona(e.target.value); renderChat(); renderAll(); toast("Now using STOCKMIND as " + SM.who(e.target.value)); });
  function doReset() {
    if (!confirm("Reset the demo to its original fictional data? Your progress will be cleared.")) return;
    SM.reset(); tour = fresh(); saveTour(); $("#persona").value = "sales"; $("#sync-state").textContent = "Up to date";
    SM.state().sheetSnapshot = null; renderChat(); renderAll(); showTab("sheet"); showView("phone"); toast("Demo reset");
  }
  $("#reset").addEventListener("click", doReset);

  // ---------------------------------------------------------------- journeys: 90-second demo and full guided tour
  function asPersona(p) { if (SM.state().persona !== p) { SM.setPersona(p); $("#persona").value = p; renderChat(); } }
  function act(lbl, persona, text) { return { label: lbl, run: function () { asPersona(persona); showView("phone"); say(typeof text === "function" ? text() : text); } }; }
  function look(lbl, tab, then) { return { label: lbl, run: function () { showView("office"); showTab(tab); if (then) then(); } }; }
  var codeYes = function () { return "YES " + (SM.lastCode() || "0000"); }, codeNo = function () { return "NO " + (SM.lastCode() || "0000"); };
  function ins(re) { var c = SM.state().chats; return ["sales", "manager", "owner"].some(function (p) { return c[p].some(function (m) { return m.dir === "in" && re.test(m.text); }); }); }
  function since(S) { var b = tour.base || { audit: 0 }; return S.audit.filter(function (e) { return e.n > b.audit; }); }
  function did(S, action) { return since(S).filter(function (e) { return e.action === action; }); }

  var QUICK = [
    { t: "Ask about stock in plain language", b: "Sam from Sales asks <code>How many 16GB DDR4 do we have?</code> The answer comes straight from the stock records.",
      a: [act("Send it", "sales", "How many 16GB DDR4 do we have?")], done: function (S) { return did(S, "stock_enquiry").length > 0; } },
    { t: "Record a delivery, then confirm it", b: "Sam reports a delivery. STOCKMIND shows exactly what will change and asks for a one-time code. Nothing is saved until it's confirmed.",
      a: [act("Report the delivery", "sales", "We received 10 65W USB-C chargers at $21 each"), act("Confirm with the code", "sales", codeYes)],
      done: function (S) { return did(S, "stock_received").length > 0; } },
    { t: "See the spreadsheet update itself", b: "The shared inventory spreadsheet picks up the new figure automatically. Look for the highlighted 65W USB-C Charger row.",
      a: [look("Show the spreadsheet", "sheet", markSheetSeen)], done: function (S) { return did(S, "stock_received").length > 0 && !S.sheet.pending.length && tour.sawSheet; } },
    { t: "Get the updated stock report", b: "Ask for the report: a real PDF is created with the new totals, ready to share.",
      a: [act("Ask for the report", "sales", "Send me the inventory report")],
      done: function (S) { var r = did(S, "stock_received")[0]; return !!r && did(S, "report_generated").some(function (e) { return e.n > r.n; }); } }
  ];
  var TOUR = [
    { t: "Ask about stock in plain language", b: "As <b>Sam (Sales)</b>, ask <code>How many 16GB DDR4 do we have?</code> Unknown items get a question back, never a guess.",
      a: [act("Send it", "sales", "How many 16GB DDR4 do we have?")], done: function () { return ins(/16gb ddr4/i); } },
    { t: "Check a price", b: "Ask <code>What is the price of the ViewLine 27 monitor?</code>",
      a: [act("Send it", "sales", "What is the price of the ViewLine 27 monitor?")], done: function () { return ins(/price/i); } },
    { t: "Get the inventory report", b: "Ask for the report. A real PDF is created from current stock. Open it in the chat or under <b>Documents</b>.",
      a: [act("Send it", "sales", "Send me the inventory report")], done: function (S) { return S.documents.some(function (d) { return d.kind === "report"; }); } },
    { t: "Record a delivery, then cancel", b: "Report a delivery. You get a preview and a one-time code, and nothing is saved yet. Cancel it with <b>NO</b> and the code.",
      a: [act("Report the delivery", "sales", "We received 10 65W USB-C chargers at $21 each"), act("Cancel it", "sales", codeNo)],
      done: function (S) { return Object.keys(S.drafts).some(function (k) { return S.drafts[k].kind === "receive" && S.drafts[k].status === "cancelled"; }); } },
    { t: "Record a delivery and confirm", b: "Send it again and confirm with <b>YES</b> and the code. The spreadsheet updates by itself. Sending the same YES again does nothing: no double entries.",
      a: [act("Report the delivery", "sales", "We received 10 65W USB-C chargers at $21 each"), act("Confirm with the code", "sales", codeYes)],
      done: function (S) { return S.movements.some(function (m) { return m.kind === "receipt"; }); } },
    { t: "Correct a shelf count (needs approval)", b: "As <b>Morgan (Store Manager)</b>, report a count difference and confirm it. Then try to approve it yourself: STOCKMIND refuses, because someone else must approve. Stock is unchanged.",
      a: [act("Report the count", "manager", "The shelf count for the 1TB NVMe SSD is actually 23"), act("Confirm with the code", "manager", codeYes),
          act("Try to self-approve", "manager", function () { var a = SM.state().adjustments.slice(-1)[0]; return "approve correction " + (a ? a.id : 1); })],
      done: function (S) { return S.adjustments.length > 0 && S.audit.some(function (e) { return e.action === "self_approval_refused"; }); } },
    { t: "Approve as a different person", b: "Switch to <b>Alex (Owner)</b> and approve the correction under <b>Approvals</b>. Only now does stock change, and the spreadsheet updates. Sales staff can't approve at all.",
      a: [{ label: "Switch to Alex & open Approvals", run: function () { asPersona("owner"); showView("office"); showTab("dash"); renderAll(); $("#approvals").classList.add("hl"); setTimeout(function () { $("#approvals").classList.remove("hl"); }, 1700); } }],
      done: function (S) { return S.adjustments.some(function (a) { return a.status === "approved"; }); } },
    { t: "Get the updated report", b: "Ask for the report again: the totals now include the delivery and the approved correction.",
      a: [act("Send it", "owner", "Send me the inventory report")],
      done: function (S) { var ap = S.audit.filter(function (e) { return e.action === "correction_approved"; })[0]; return !!ap && S.documents.some(function (d) { return d.kind === "report" && d.ts > ap.ts; }); } },
    { t: "Quotation and invoice", b: "Create a quotation for a customer, then turn it into an invoice. Both are PDFs, and neither changes stock.",
      a: [act("Ask for a quote", "owner", "quote 2 SM-LT-AERO14-16 for Northwind"), act("Confirm", "owner", codeYes),
          act("Invoice it", "owner", function () { var q = SM.state().quotes.slice(-1)[0]; return "invoice " + (q ? q.num : "Q-0001"); }), act("Confirm", "owner", codeYes)],
      done: function (S) { return S.invoices.length > 0; } },
    { t: "Check the history", b: "Every preview, refusal, change and update is recorded under <b>History</b>. Check that it's intact, then see what happens if someone alters a past record.",
      a: [look("Check the history", "audit", function () { $("#verify").click(); }), look("Try altering a record", "audit", function () { $("#tamper").click(); })],
      done: function () { return tour.verified; } }
  ];
  function journey() { return tour.mode === "quick" ? QUICK : TOUR; }
  function start(mode) {
    tour.mode = mode; tour.active = 0; tour.manual = false;
    if (mode === "quick") { tour.base = { audit: SM.state().audit.length }; tour.sawSheet = false; tour.celebrated.quick = false; asPersona("sales"); showTab("sheet"); }
    saveTour(); showView("phone"); renderCoach();
    $("#demo").scrollIntoView();
    setTimeout(function () { var b = document.querySelector("#coach [data-run]"); if (b) b.focus({ preventScroll: true }); }, 350);
  }

  function renderCoach() {
    var el = $("#coach");
    if (tour.mode === "idle") {
      el.innerHTML = '<div><div class="title">Try it: you are a member of staff using the business\'s internal WhatsApp assistant</div><div class="hint">Type your own question in the phone, or follow a short guided demo.</div></div>' +
        '<div class="acts"><button class="btn small primary" type="button" data-start="quick">▶ 90-second demo</button><button class="btn small" type="button" data-start="tour">Guided tour · 4 min</button></div>';
      return;
    }
    var S = SM.state(), steps = journey(), done = 0, firstOpen = -1;
    steps.forEach(function (s, i) { s.isDone = !!s.done(S); if (s.isDone) done++; else if (firstOpen < 0) firstOpen = i; });
    if (!tour.manual) tour.active = firstOpen < 0 ? steps.length - 1 : firstOpen;
    var all = done === steps.length, s = steps[tour.active], quick = tour.mode === "quick";
    var head = (quick ? "90-second demo" : "Guided tour") + " · step " + (tour.active + 1) + " of " + steps.length;
    var body = '<div><div class="mode">' + head + '</div><div class="title">' + (s.isDone ? "✓ " : "") + s.t + '</div><div class="hint">' + s.b + "</div></div>";
    var acts = '<div class="acts">' + s.a.map(function (a, j) { return '<button class="btn small ' + (j ? "" : "primary") + '" type="button" data-run="' + tour.active + ":" + j + '">' + a.label + "</button>"; }).join("") + "</div>";
    if (all && !tour.manual) {
      body = '<div><div class="mode">' + (quick ? "90-second demo" : "Guided tour") + ' · complete</div><div class="title">🎉 ' + (quick ? "That's the core loop: ask, confirm, and everything updates." : "Tour complete. Everything you did is in the History.") +
        '</div><div class="hint">' + (quick ? "The full tour adds approvals, quotations, invoices and the history check." : "Explore freely: switch users, type your own messages, or reset to start again.") + "</div></div>";
      acts = '<div class="acts">' + (quick ? '<button class="btn small primary" type="button" data-start="tour">Take the full tour</button>' :
        s.a.map(function (a, j) { return '<button class="btn small" type="button" data-run="' + tour.active + ":" + j + '">' + a.label + "</button>"; }).join("")) + "</div>";
    }
    var dots = '<span class="dots" aria-hidden="true">' + steps.map(function (x, i) { return '<i class="' + (x.isDone ? "done" : i === tour.active ? "on" : "") + '"></i>'; }).join("") + "</span>";
    var list = '<details><summary>All steps</summary><ol>' + steps.map(function (x, i) {
      return '<li class="' + (x.isDone ? "done" : "") + (i === tour.active ? " on" : "") + '"><button type="button" data-step="' + i + '">' + x.t + "</button></li>"; }).join("") + "</ol></details>";
    var wasOpen = el.querySelector("details") && el.querySelector("details").open;
    el.innerHTML = body + acts + '<div class="bar">' + dots + '<span class="small muted" id="tour-count">' + done + " of " + steps.length + " done</span>" + list +
      '<button class="linkbtn" type="button" data-exit>Exit</button><button class="linkbtn" type="button" data-reset>Reset demo</button></div>';
    if (wasOpen) el.querySelector("details").open = true;
  }

  function renderAll() { renderSheet(false); renderDash(); renderDocs(); renderAudit(); renderRoles(); renderCoach(); }
  SM.on(function (kind) { if (kind === "decision" || kind === "persona") renderCoach(); });

  SM.load(); $("#persona").value = SM.state().persona; showView("phone");
  if (SM.state().sheet.pending.length) startSync();
  renderChat(); renderAll();
})();
