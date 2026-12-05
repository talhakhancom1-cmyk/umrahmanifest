// Seer Al Mashaer manifest: the Warda Bas document (same contract page,
// passenger table and inspection sheet) under this company's own letterhead.
// The branding of the Warda template is baked into the page images, so each
// page's header block is covered with white and redrawn with the Mashaer logo,
// company name and registration numbers.
import { buildFromWardaTemplate } from "./wardaTemplate.ts";

export const MASHAER_TEMPLATE_URL = "mashaer-warda-bas";

const LOGO =
  "https://media.base44.com/images/public/6a5cef68337f5303ffc014f5/b234f20cc72a636ff7a49faeb4ce0131_mashaer-logo3.png";
const LOGO_RATIO = 1050 / 610; // height / width of the logo file

// company seal, cut from the company's own inspection sheet
const STAMP =
  "https://base44.app/api/apps/6a5cef68337f5303ffc014f5/files/mp/public/6a5cef68337f5303ffc014f5/bc85ef03ead31c812fdad1fdb71222a4_mashaer-stamp2.png";

const PAGE_W = 918;
const PAGE_H = 1512;
const pct = (v, ref) => ((v / ref) * 100).toFixed(4) + "%";

// The contract body names the first party in the template's own Arabic run
// ("شركة وردة الحياة المحدودة رقم س ت ..."). That run is emptied and the line
// redrawn with this company's name and registration number.
const P1_FIRST_PARTY = "t m0 x5b h4 y1f ff3 fs0 fc0 sc0 ls3 ws0";
const PARTY = { left: 259, top: 370, width: 282, height: 45 };

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function arabicDigits(s) {
  return String(s).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);
}

// first-party line: Arabic on screen, Latin in the PDF (the PDF draws only the
// template's pre-shaped Arabic, so the replacement name is set in Latin there)
function partyLine(t) {
  const name = t.company_name_ar || "شركة سير المشاعر لخدمات النقل";
  const cr = String(t.cr_number || "7054329847");
  const ar = `${name} — س.ت ${arabicDigits(cr)} :`;
  const est = ar.length * 8.5;
  const sx = est > PARTY.width ? (PARTY.width / est).toFixed(3) : "1";
  return `<div class="b44-ar" dir="rtl" style="position:absolute;left:${pct(PARTY.left, PAGE_W)};top:${pct(PARTY.top, PAGE_H)};` +
    `width:${pct(PARTY.width, PAGE_W)};height:${pct(PARTY.height, PAGE_H)};line-height:${pct(PARTY.height, PAGE_H)};` +
    `text-align:right;white-space:nowrap;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:14px;color:#000;` +
    `z-index:12;transform:scaleX(${sx});transform-origin:right center">${esc(ar)}</div>` +
    `<div class="b44-cell" style="display:none;position:absolute;left:${pct(PARTY.left, PAGE_W)};` +
    `bottom:${pct(PAGE_H - PARTY.top - PARTY.height, PAGE_H)};width:${pct(PARTY.width, PAGE_W)};text-align:right;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:14px;color:#000">SEER AL MASHAER CO  C.R. ${esc(cr)}</div>`;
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

// company seal; `bottom` is the distance from the page bottom
function stamp(left, bottom, size) {
  return `<img src="${STAMP}" alt="" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(bottom, PAGE_H)};` +
    `width:${pct(size, PAGE_W)};height:${pct(size, PAGE_H)};z-index:11">`;
}

// right-aligned company line; `top` is the distance from the page top
function line(left, width, top, text, size) {
  return `<div class="b44-cell" style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(PAGE_H - top - size * 1.3, PAGE_H)};` +
    `width:${pct(width, PAGE_W)};text-align:right;white-space:nowrap;line-height:1;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:${size}px;color:#000;z-index:10">${text}</div>`;
}

// contract page: letterhead sits at the top right, next to the trip QR
function header1(t) {
  return partyLine(t)
    + cover(592, 0, 296, 216)
    + logo(602, 14, 100)
    + line(700, 190, 44, "SEER AL MASHAER CO", 13)
    + line(700, 190, 74, "C.R. 7054329847", 11)
    + line(700, 190, 94, "LIC. 35/00008901", 11)
    // the template's own round stamp carries another company's name
    + coverBottom(90, 34, 226, 210)
    + stamp(127, 60, 152);
}

// inspection sheet: letterhead sits centred at the top
function header2() {
  return cover(272, 0, 330, 186)
    + logo(298, 10, 88)
    + line(396, 180, 52, "SEER AL MASHAER CO", 12)
    + line(396, 180, 76, "C.R. 7054329847", 10)
    + line(396, 180, 94, "LIC. 35/00008901", 10)
    + coverBottom(143, 140, 258, 230)
    + stamp(197, 180, 152);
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
  let html = buildFromWardaTemplate(templateHtml, trip);
  // drop the template's own first-party run (its Arabic company name + CR)
  html = html.replace(
    new RegExp('(<div class="' + P1_FIRST_PARTY + '"[^>]*>)[\\s\\S]*?(</div>)'),
    "$1$2"
  );
  html = injectHeader(html, "pf1", header1(trip || {}));
  html = injectHeader(html, "pf2", header2());
  return html;
}