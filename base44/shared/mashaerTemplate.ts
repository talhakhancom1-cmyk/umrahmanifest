// Seer Al Mashaer manifest: the Warda Bas document (same contract page,
// passenger table and inspection sheet) under this company's own letterhead.
// The branding of the Warda template is baked into the page images, so each
// page's header block is covered with white and redrawn with the Mashaer logo,
// company name and registration numbers.
import { buildFromWardaTemplate } from "./wardaTemplate.ts";
import { esc } from "./mscTemplate.ts";

export const MASHAER_TEMPLATE_URL = "mashaer-warda-bas";

const LOGO =
  "https://media.base44.com/images/public/6a5cef68337f5303ffc014f5/b234f20cc72a636ff7a49faeb4ce0131_mashaer-logo3.png";
const LOGO_RATIO = 1050 / 610; // height / width of the logo file

const PAGE_W = 918;
const PAGE_H = 1512;
const pct = (v, ref) => ((v / ref) * 100).toFixed(4) + "%";

// ---- contract party block ----
// The template prints the first party (its own company) on the upper line and
// the second party (the driver) on the line below. Here the driver is the
// second party and is printed first; the company is the first party and is
// printed second. Every run of that block is cleared and both lines are drawn
// again: the upper one as an overlay, the lower one inside the driver's own run
// so it keeps the template's exact position.
const RUN = {
  company: "t m0 x5b h4 y1f ff3 fs0 fc0 sc0 ls3 ws0",
  label1: "t m0 x2f h4 y1f ff2 fs0 fc0 sc0 ls0 ws0",
  colon1: "t m0 x5c h4 y4e ff2 fs0 fc0 sc0 ls0 ws0",
  value2: "t m0 x1b h5 y25 ff1 fs0 fc0 sc0 ls0 ws0",
  label2: "t m0 x5 h4 y6 ff2 fs0 fc0 sc0 ls0 ws0",
  markA: "t m0 x3 h4 y4 ff2 fs0 fc0 sc0 ls0 ws0",
  markB: "t m0 x4 h4 y5 ff2 fs0 fc0 sc0 ls0 ws0",
  markC: "t m0 x6 h4 y7 ff2 fs0 fc0 sc0 ls0 ws0"
};

// page px: the upper line ends where the old label ended, the lower line starts
// where the driver value started and runs to the right margin
const LINE1 = { left: 259, right: 640, top: 370, pdfBottom: 1126 };
const LINE2 = { left: 532, right: 900, top: 399, pdfBottom: 1097 };
// the runs' own coordinate space is scaled by this factor
const RUN_SCALE = 0.375;

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function arabicDigits(s) {
  return String(s).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

// clear a run's text, keeping its box
function clearRun(html, cls) {
  return html.replace(
    new RegExp('(<div class="' + cls + '"[^>]*>)[\\s\\S]*?(</div>)'),
    "$1$2"
  );
}

// put replacement markup inside a run, keeping its exact position and size
function fillRun(html, cls, inner) {
  return html.replace(
    new RegExp('(<div class="' + cls + '"[^>]*>)[\\s\\S]*?(</div>)'),
    "$1" + inner + "$2"
  );
}

// upper line: the second party is the driver
function partyDriver(t) {
  const d = (t.drivers || [])[0] || {};
  const name = d.name || t.second_party_name || "";
  return name ? `الطرف الثاني : السيد ${name}` : "الطرف الثاني :";
}

// lower line: the first party is the transport company
function partyCompany(t) {
  const name = t.company_name_ar || "شركة سير المشاعر لخدمات النقل";
  const cr = String(t.cr_number || "7054329847");
  return `الطرف الأول : ${name} — س.ت ${arabicDigits(cr)}`;
}

// browser-rendered Arabic line, right-aligned in its box
function arLine(box, text, size) {
  const width = box.right - box.left;
  const est = text.length * size * 0.52;
  const sx = est > width ? (width / est).toFixed(3) : "1";
  return `<div class="b44-ar" dir="rtl" style="position:absolute;left:${pct(box.left, PAGE_W)};top:${pct(box.top, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};height:${pct(18, PAGE_H)};line-height:${pct(18, PAGE_H)};text-align:right;white-space:nowrap;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:${size}px;color:#000;` +
    `z-index:12;transform:scaleX(${sx});transform-origin:right center">${esc(text)}</div>`;
}

// the same line for the PDF, set in Latin: the PDF draws only the template's
// pre-shaped Arabic, so free Arabic cannot be printed there
function pdfLine(box, text, size) {
  return `<div class="b44-cell" style="display:none;position:absolute;left:${pct(box.left, PAGE_W)};` +
    `bottom:${pct(box.pdfBottom, PAGE_H)};width:${pct(box.right - box.left, PAGE_W)};text-align:right;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:${size}px;color:#000">${esc(text)}</div>`;
}

// lower line markup, set inside the driver run (units of the run's own space)
function companyRun(t) {
  const text = partyCompany(t);
  const width = (LINE2.right - LINE2.left) / RUN_SCALE;
  const size = 44.16; // the run's font size in its own space
  const est = text.length * size * 0.5;
  const sx = est > width ? (width / est).toFixed(3) : "1";
  return `<span dir="rtl" style="display:inline-block;width:${width.toFixed(0)}px;text-align:right;direction:rtl;` +
    `unicode-bidi:isolate;white-space:nowrap;letter-spacing:normal;font-family:Arial,Helvetica,sans-serif;` +
    `font-weight:700;transform:scaleX(${sx});transform-origin:right center">${esc(text)}</span>`;
}

// opaque box that hides the template's own letterhead
function cover(left, top, width, height) {
  return `<div class="b44-cover" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(PAGE_H - top - height, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};height:${pct(height, PAGE_H)};background:#fff;z-index:10"></div>`;
}

// opaque box measured from the page bottom (the baked company stamp lives there)
function coverBottom(left, bottom, width, height) {
  return `<div class="b44-cover" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(bottom, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};height:${pct(height, PAGE_H)};background:#fff;z-index:10"></div>`;
}

function logo(left, top, width) {
  const h = width * LOGO_RATIO;
  return `<img src="${LOGO}" alt="" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(PAGE_H - top - h, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};height:${pct(h, PAGE_H)};z-index:10">`;
}

// company seal, drawn as vectors so it stays crisp in print and in the PDF
// (same wording and number as the company's own rubber stamp)
function seal(left, bottom, size) {
  const ink = "#2a5591";
  const t = (y, text, fs, weight) =>
    `<text x="100" y="${y}" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" ` +
    `font-size="${fs}" font-weight="${weight}" fill="${ink}">${text}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid meet" ` +
    `style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(bottom, PAGE_H)};` +
    `width:${pct(size, PAGE_W)};height:${pct(size, PAGE_H)};opacity:0.92;z-index:11">` +
    `<circle cx="100" cy="100" r="94" fill="none" stroke="${ink}" stroke-width="3.2"/>` +
    `<circle cx="100" cy="100" r="85" fill="none" stroke="${ink}" stroke-width="1.1"/>` +
    t(62, "شركة سير المشاعر", 18, 700) +
    t(84, "لخدمات النقل", 12, 400) +
    t(112, "الرقم الموحد", 10, 400) +
    t(134, "7054329847", 17, 700) +
    t(158, "مكة المكرمة", 12, 400) +
    `<text x="30" y="108" font-size="13" fill="${ink}">★</text>` +
    `<text x="152" y="108" font-size="13" fill="${ink}">★</text>` +
    `</svg>`;
}

// company footer: name centred, unified number left, address right
function footerLine() {
  const box = (left, width, align, text, size, weight) =>
    `<div class="b44-cell" dir="rtl" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(16, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};text-align:${align};white-space:nowrap;line-height:1;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:${weight};font-size:${size}px;color:#000;z-index:11">${esc(text)}</div>`;
  return box(0, PAGE_W, "center", "شركة سير المشاعر لخدمات النقل", 15, 700)
    + box(24, 320, "left", "الرقم الموحد: 7054329847", 12, 700)
    + box(PAGE_W - 344, 320, "right", "العنوان: مكة المكرمة", 12, 700);
}

// right-aligned company line; `top` is the distance from the page top
function line(left, width, top, text, size) {
  return `<div class="b44-cell" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(PAGE_H - top - size * 1.3, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};text-align:right;white-space:nowrap;line-height:1;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:${size}px;color:#000;z-index:10">${text}</div>`;
}

// contract page: letterhead sits at the top right, next to the trip QR
function header1(t) {
  const driver = (t.drivers || [])[0] || {};
  const latinDriver = String(driver.name || t.second_party_name || "");
  return arLine(LINE1, partyDriver(t), 15)
    + pdfLine(LINE1, latinDriver ? `SECOND PARTY : MR ${latinDriver}` : "SECOND PARTY", 13)
    + pdfLine(LINE2, "FIRST PARTY : SEER AL MASHAER CO", 12)
    + cover(592, 0, 296, 216)
    + logo(602, 14, 100)
    + line(700, 190, 44, "SEER AL MASHAER CO", 13)
    + line(700, 190, 74, "C.R. 7054329847", 11)
    + line(700, 190, 94, "LIC. 35/00008901", 11)
    // the template's footer line and round stamp carry another company's name
    + coverBottom(0, 0, PAGE_W, 330)
    + seal(96, 56, 172)
    + footerLine();
}

// inspection sheet: letterhead sits centred at the top
function header2() {
  return cover(272, 0, 330, 186)
    + logo(298, 10, 88)
    + line(396, 180, 52, "SEER AL MASHAER CO", 12)
    + line(396, 180, 76, "C.R. 7054329847", 10)
    + line(396, 180, 94, "LIC. 35/00008901", 10)
    + coverBottom(0, 0, PAGE_W, 400)
    + seal(150, 156, 172);
}

function injectHeader(html, pageId, overlay) {
  const idx = html.indexOf('<div id="' + pageId + '"');
  if (idx < 0) return html;
  const before = html.slice(0, idx);
  const after = html.slice(idx).replace(
    /(<div class="pc[^"]*">)/,
    `$1<div style="position:absolute;left:0;bottom:0;width:100%;height:100%;overflow:visible;z-index:10">${overlay}</div>`
  );
  return before + after;
}

export function buildFromMashaerTemplate(templateHtml, trip) {
  const t = trip || {};
  let html = buildFromWardaTemplate(templateHtml, trip);
  // clear the template's own party block (its Arabic company name and labels)
  for (const cls of [RUN.company, RUN.label1, RUN.colon1, RUN.label2, RUN.markA, RUN.markB, RUN.markC]) {
    html = clearRun(html, cls);
  }
  // the driver's run now carries the company line
  html = fillRun(html, RUN.value2, companyRun(t));
  html = injectHeader(html, "pf1", header1(t));
  html = injectHeader(html, "pf2", header2());
  return html;
}