/* Minimal, dependency-free PDF 1.4 writer (A4, built-in Helvetica) used by the demo to produce real PDF files in the
   browser. Coordinates are given from the TOP-LEFT in points; the writer converts them. ASCII text only. */
(function (g) {
  var W = 595.28, H = 841.89;
  function esc(s) { return String(s).replace(/[\u00b7\u2013\u2014]/g, "-").replace(/\u2192/g, "->").replace(/[^\x20-\x7e]/g, "?").replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)"); }
  function rgb(hex) {
    var n = parseInt(hex.replace("#", ""), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(function (v) { return v.toFixed(3); }).join(" ");
  }
  // Helvetica widths (subset approximation for right-alignment of numbers and short labels)
  function width(s, size, bold) {
    var w = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      w += /[0-9$.,]/.test(c) ? 556 : /[il.,:;!|' ]/.test(c) ? 278 : /[mwMW]/.test(c) ? 833 : /[A-Z]/.test(c) ? 667 : 556;
    }
    return w * size / 1000 * (bold ? 1.05 : 1);
  }
  function Doc() { this.pages = []; this.page(); }
  Doc.prototype.page = function () { this.cur = []; this.pages.push(this.cur); return this; };
  Doc.prototype.text = function (x, y, s, o) {
    o = o || {}; var size = o.size || 10, f = o.bold ? "F2" : "F1";
    if (o.align === "right") x -= width(String(s), size, o.bold);
    this.cur.push("BT " + rgb(o.color || "#1b2433") + " rg /" + f + " " + size + " Tf " + x.toFixed(2) + " " + (H - y).toFixed(2) + " Td (" + esc(s) + ") Tj ET");
    return this;
  };
  Doc.prototype.rect = function (x, y, w, h, color) {
    this.cur.push(rgb(color) + " rg " + x.toFixed(2) + " " + (H - y - h).toFixed(2) + " " + w.toFixed(2) + " " + h.toFixed(2) + " re f");
    return this;
  };
  Doc.prototype.line = function (x1, y1, x2, y2, color) {
    this.cur.push(rgb(color || "#c9d3e3") + " RG 0.6 w " + x1 + " " + (H - y1).toFixed(2) + " m " + x2 + " " + (H - y2).toFixed(2) + " l S");
    return this;
  };
  Doc.prototype.bytes = function () {
    var objs = [], pageIds = [], n = this.pages.length;
    // 1 catalog, 2 pages, 3 font regular, 4 font bold, then (page, content) pairs
    objs[1] = "<< /Type /Catalog /Pages 2 0 R >>";
    objs[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
    objs[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
    for (var i = 0; i < n; i++) {
      var pid = 5 + i * 2, cid = pid + 1, stream = this.pages[i].join("\n");
      pageIds.push(pid + " 0 R");
      objs[pid] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 " + W + " " + H + "] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents " + cid + " 0 R >>";
      objs[cid] = "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream";
    }
    objs[2] = "<< /Type /Pages /Kids [" + pageIds.join(" ") + "] /Count " + n + " >>";
    var out = "%PDF-1.4\n", offs = [];
    for (var k = 1; k < objs.length; k++) { offs[k] = out.length; out += k + " 0 obj\n" + objs[k] + "\nendobj\n"; }
    var xref = out.length;
    out += "xref\n0 " + objs.length + "\n0000000000 65535 f \n";
    for (k = 1; k < objs.length; k++) out += ("0000000000" + offs[k]).slice(-10) + " 00000 n \n";
    out += "trailer\n<< /Size " + objs.length + " /Root 1 0 R /Info << /Producer (STOCKMIND public demo) >> >>\nstartxref\n" + xref + "\n%%EOF\n";
    var b = new Uint8Array(out.length);
    for (k = 0; k < out.length; k++) b[k] = out.charCodeAt(k) & 0xff;
    return b;
  };
  g.SMPDF = { Doc: Doc, W: W, H: H };
})(window);
