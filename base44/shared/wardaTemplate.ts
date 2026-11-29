// Warda Al Hayah Co manifest template builder.
// 2 pages: p1 = Arabic contract + vehicle details + passenger table (13 rows),
// p2 = daily vehicle inspection record (all "Sound" cells ticked OK).
// Dynamic fields overlaid at measured page-absolute positions; baked layout,
// borders, logo and QR are preserved.
import { esc } from "./mscTemplate.ts";
import { placeNameAr } from "./placeNamesAr.ts";

export const WARDA_TEMPLATE_URL =
  "https://media.base44.com/files/public/6a5cef68337f5303ffc014f5/248622c66__merged.html";

// Page geometry (px), measured from the rendered template
const PAGE_W = 918;
const PAGE_H = 1512;
const pct = (v, ref) => (v / ref * 100).toFixed(4) + "%";

// ---- Page 1 ----
// Second-party placeholder baked into the template
const P1_SECOND_PARTY = "m0 x1b h5 y25 ff1 fs0 fc0 sc0 ls0 ws0";
// Baked "جوال: 0562220591" mobile value on page 1
const P1_MOBILE = "m0 x11 h5 y1c ff1 fs0 fc0 sc0 ls2 ws0";

// Passenger table columns (RTL: # | name | id | nationality)
const COL_NAME = { left: 464, width: 334, align: "center" };
const COL_ID = { left: 247, width: 217, align: "center" };
const COL_NAT = { left: 29, width: 218, align: "center" };
// Serial-number column (م) at the right edge of the passenger table
const COL_NO = { left: 798, width: 89 };
const ROW_BOTTOMS = [743, 714, 685, 656, 627, 598, 569, 540, 511, 482, 453, 424, 395];
const MAX_ROWS = 13;

// Vehicle details row (bottom ~858): type | plate | driver | iqama | phone
const VEH_BOTTOM = 858;
const VEH = {
  type: { left: 793, width: 94 },
  plate: { left: 678, width: 115 },
  driver: { left: 464, width: 214 },
  iqama: { left: 247, width: 217 },
  phone: { left: 29, width: 218 }
};
// Date value cell (row with التاريخ label)
const P1_DATE_CELL = { left: 678, width: 112, bottom: 828 };
// Notes value cell (left of الملاحظات label, same row as date)
const P1_NOTES_CELL = { left: 29, width: 430, bottom: 828 };
// Trip number value cell (row with رقم الرحلة label)
const P1_TRIPNO_CELL = { left: 678, width: 112, bottom: 799 };
// Route row (النقل من / وصولا الى): baked sample values are covered then overlaid
const ROUTE_ROW = { bottom: 1025, height: 30, textBottom: 1033 };


// ---- Page 2 (inspection record) ----
// Header data row: driver | plate | date | time
const P2_ROW_BOTTOM = 1257;
const P2 = {
  driver: { left: 570, width: 302 },
  plate: { left: 394, width: 176 },
  date: { left: 219, width: 175 },
  time: { left: 44, width: 175 }
};
// "Sound - سليم" column checkmarks — one per checklist item, all marked OK
const SOUND_COL = { left: 394, width: 176 };
const ITEM_BOTTOMS = [
  1149, 1112, 1075, 1038, 1001, 964,      // dashboard indicators
  863, 826, 789, 752, 715,                // exterior checks
  614, 577, 540, 503, 462                 // safety equipment
];

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceDivInner(html, fullClass, newInner) {
  const cls = escapeRegex(fullClass);
  return html.replace(
    new RegExp('(<div class="t ' + cls + '"[^>]*>)[\\s\\S]*?(</div>)'),
    "$1" + newInner + "$2"
  );
}

// Template date style: "06-06-2026"
function fmtDate(d) {
  if (!d) return "";
  const dt = new Date(d + "T00:00:00");
  if (isNaN(dt.getTime())) return String(d);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(dt.getDate())}-${p(dt.getMonth() + 1)}-${dt.getFullYear()}`;
}

// Squeeze an in-place replacement value so it stays inside its baked cell
function fitSpan(text, fits) {
  const s = String(text);
  if (s.length <= fits) return s;
  const sx = (fits / s.length).toFixed(3);
  return `<span style="display:inline-block;white-space:nowrap;transform:scaleX(${sx});transform-origin:left center">${s}</span>`;
}

// Overlay text box, squeezed horizontally if too long for its cell
function box(colOrBox, bottom, text, extra, size) {
  const s = String(text);
  if (!s) return "";
  const fs = size || 15;
  const CHAR_W = fs * 0.73; // avg px per char for bold Arial at this size
  const est = s.length * CHAR_W;
  const avail = colOrBox.width * 0.9; // margin so squeezed text stays off the cell borders
  const sx = est > avail ? (avail / est).toFixed(3) : "1";
  return `<div class="b44-cell" style="position:absolute;left:${pct(colOrBox.left, PAGE_W)};bottom:${pct(bottom, PAGE_H)};width:${pct(colOrBox.width, PAGE_W)};` +
    `text-align:center;white-space:nowrap;overflow:visible;line-height:1.1;transform:scaleX(${sx});transform-origin:center center;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:${fs}px;color:#000;z-index:9${extra || ""}">${s}</div>`;
}

// Route row: the whole journey on one line — place → place → place, with small
// arrows between the names. Covers the baked sample values and labels.
const ROUTE_ROW_FULL = { left: 29, width: 889 };
function routeChain(places) {
  const arrow = '<span style="font-size:13px;padding:0 6px">&#8592;</span>';
  const inner = places.join(arrow);
  const chars = places.join("").length;
  const est = chars * 12 + (places.length - 1) * 26; // Arabic ~12px/char at 21px
  const avail = ROUTE_ROW_FULL.width * 0.97;
  const sx = est > avail ? (avail / est).toFixed(3) : "1";
  return `<div class="b44-cell" dir="rtl" style="position:absolute;left:${pct(ROUTE_ROW_FULL.left, PAGE_W)};bottom:${pct(ROUTE_ROW.bottom + 2, PAGE_H)};width:${pct(ROUTE_ROW_FULL.width, PAGE_W)};` +
    `height:${pct(ROUTE_ROW.height - 4, PAGE_H)};display:flex;align-items:center;justify-content:center;background:#fff;` +
    `text-align:center;white-space:nowrap;overflow:visible;line-height:1;transform:scaleX(${sx});transform-origin:center center;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:21px;color:#000;z-index:9">${inner}</div>`;
}

function whiteCover(left, bottom, width, height) {
  return `<div style="position:absolute;left:${pct(left, PAGE_W)};bottom:${pct(bottom, PAGE_H)};width:${pct(width, PAGE_W)};height:${pct(height, PAGE_H)};background:#fff;z-index:8"></div>`;
}

// Inject overlay markup inside a page's first .pc container
function inject(pageHtml, pageId, overlay) {
  const idx = pageHtml.indexOf('<div id="' + pageId + '"');
  if (idx < 0) return pageHtml;
  const before = pageHtml.slice(0, idx);
  const after = pageHtml.slice(idx).replace(/(<div class="pc[^"]*">)/, `$1<div style="position:absolute;left:0;bottom:0;width:100%;height:100%;overflow:visible;z-index:9">${overlay}</div>`);
  return before + after;
}

// Continuation sheet: passengers only — the contract page's table layout
// (same columns, same row height) repeated for groups longer than 13 names.
// Values sit in .b44-cell overlays so the PDF builder can draw them too.
const LIST_COLS = [
  { left: 29, width: 218, key: "nationality", label: "الجنسية" },
  { left: 247, width: 217, key: "id_number", label: "رقم الهوية" },
  { left: 464, width: 334, key: "name", label: "الاسم" },
  { left: 798, width: 89, key: "__no", label: "م" }
];
const LIST_ROW_H = 29;
const LIST_LEFT = 29;
const LIST_WIDTH = 858;
// A continuation sheet uses the whole page: header band near the top, rows
// filling everything below it down to a small bottom margin.
const LIST_TITLE_BOTTOM = PAGE_H - 42;   // title line above the header
const LIST_HEADER = PAGE_H - 92;         // bottom border of the header band
const LIST_BOTTOM = 60;                  // bottom margin of the last row
const LIST_CAP = Math.floor((LIST_HEADER - LIST_BOTTOM) / LIST_ROW_H); // rows per sheet

function listPage(chunk, meta, startNo) {
  // squeeze a long value so it stays inside its column on screen
  const fitCell = (text, width) => {
    const max = Math.floor((width - 10) / 8.6);
    if (text.length <= max) return text;
    const sx = (max / text.length).toFixed(3);
    return `<span style="display:inline-block;white-space:nowrap;transform:scaleX(${sx});transform-origin:center center">${text}</span>`;
  };
  const cellText = (col, bottom, html) =>
    `<div class="b44-cell" style="position:absolute;left:${col.left}px;bottom:${bottom}px;width:${col.width}px;` +
    `text-align:center;white-space:nowrap;overflow:visible;line-height:1;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:15px;color:#000;z-index:9">${html}</div>`;

  // table grid: header band + one bordered row per passenger slot
  let grid =
    `<div style="position:absolute;left:${LIST_LEFT}px;bottom:${LIST_HEADER}px;width:${LIST_WIDTH}px;` +
    `height:${LIST_ROW_H}px;border:1px solid #000;background:#f1f1f1;box-sizing:border-box"></div>`;
  for (let i = 0; i < LIST_CAP; i++) {
    grid += `<div style="position:absolute;left:${LIST_LEFT}px;bottom:${LIST_HEADER - LIST_ROW_H * (i + 1)}px;` +
      `width:${LIST_WIDTH}px;height:${LIST_ROW_H}px;border:1px solid #000;border-top:0;box-sizing:border-box"></div>`;
  }
  [247, 464, 798].forEach((x) => {
    grid += `<div style="position:absolute;left:${x}px;bottom:${LIST_BOTTOM}px;width:1px;` +
      `height:${LIST_HEADER + LIST_ROW_H - LIST_BOTTOM}px;background:#000"></div>`;
  });

  let text = "";
  LIST_COLS.forEach((c) => { text += cellText(c, LIST_HEADER + 7, c.label); });
  chunk.forEach((p, i) => {
    const bottom = LIST_HEADER - LIST_ROW_H * (i + 1) + 7;
    LIST_COLS.forEach((c) => {
      const raw = c.key === "__no" ? String(startNo + i) : String(p[c.key] || "");
      text += cellText(c, bottom, fitCell(esc(raw), c.width));
    });
  });

  const title = [meta.company, meta.from && `من ${meta.from}`, meta.to && `إلى ${meta.to}`, meta.date]
    .filter(Boolean).join(" — ");

  return `<div id="pf1" class="pf w0 h0" style="position:relative;width:${PAGE_W}px;height:${PAGE_H}px;background:#fff;overflow:hidden">` +
    `<div style="position:absolute;left:${LIST_LEFT}px;bottom:${LIST_TITLE_BOTTOM}px;width:${LIST_WIDTH}px;text-align:center;` +
    `font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:16px;color:#000">${title}</div>` +
    grid + text + `</div>`;
}

export function buildFromWardaTemplate(templateHtml, trip) {
  const t = trip || {};
  const passengers = t.passengers || [];
  const drivers = t.drivers || [];
  const date = fmtDate(t.travel_date);
  const time = esc(t.trip_time || "");
  // Warda is an Arabic contract — route places are printed in Arabic
  const from = esc(placeNameAr(t.route_from));
  const to = esc(placeNameAr(t.route_to));
  // places passed through on the way (adjustable per trip)
  const stops = (t.route_via || [])
    .map((s) => esc(placeNameAr(String(s || "").trim())))
    .filter(Boolean);
  // the whole route as one chain: origin, stops, destination
  const chain = [from, ...stops, to].filter(Boolean);
  const fromText = chain.join(" — ");
  const driverName = esc((drivers[0] || {}).name || "");
  const driverIqama = esc((drivers[0] || {}).iqama_no || "");
  const driverPhone = esc((drivers[0] || {}).phone || "");
  const plate = esc(t.vehicle_plate || "");
  const carModel = esc(t.car_model || "");

  const parts = templateHtml.split(/(<div id="pf[12])/);
  let head = parts[0];
  let p1 = (parts[1] || "") + (parts[2] || "");
  let p2 = (parts[3] || "") + (parts[4] || "");

  // ---- Page 1: top date + second party (in-place text swaps) ----
  if (date) p1 = p1.replace(/06-06-2<span class="_ _0"><\/span>026/, date);
  const secondParty = driverName
    ? `${driverName} WITH ${passengers.length} PASSENGERS`
    : esc(t.second_party_name || "");
  if (secondParty) p1 = replaceDivInner(p1, P1_SECOND_PARTY, fitSpan(secondParty, 26));
  if (driverPhone) p1 = replaceDivInner(p1, P1_MOBILE, fitSpan(driverPhone, 10));

  // ---- Page 1 overlays ----
  let ov1 = "";
  // route row: cover baked sample values, overlay real ones
  if (chain.length) ov1 += routeChain(chain);
  // vehicle details row
  ov1 += box(VEH.type, VEH_BOTTOM, carModel);
  ov1 += box(VEH.plate, VEH_BOTTOM, plate);
  // two drivers share the vehicle: both men sit in the driver box, each on his
  // own line, with his iqama and mobile in the cells beside him. The name cell
  // is widened a little (no dividers in this row) so long names stay unsqueezed.
  const driver2 = drivers[1] || {};
  const d2name = esc(driver2.name || "");
  if (d2name) {
    const NAME_CELL = { left: 436, width: 270 };
    const pair = (col, a, b) => box(col, VEH_BOTTOM + 9, a, "", 10) + box(col, VEH_BOTTOM - 4, b, "", 10);
    ov1 += pair(NAME_CELL, driverName, d2name);
    ov1 += pair(VEH.iqama, driverIqama, esc(driver2.iqama_no || ""));
    ov1 += pair(VEH.phone, driverPhone, esc(driver2.phone || ""));
  } else {
    ov1 += box(VEH.driver, VEH_BOTTOM, driverName);
    ov1 += box(VEH.iqama, VEH_BOTTOM, driverIqama);
    ov1 += box(VEH.phone, VEH_BOTTOM, driverPhone);
  }
  // A working QR over the baked sample one — opens this trip's manifest.
  // Geometry is in % (like every other overlay) so it lands on the exact same
  // spot on screen and in print; px offsets shifted it in print and left the
  // template's own code visible underneath.
  if (t.id) {
    const pdf = encodeURIComponent(`https://kasafpdf.base44.app/functions/manifestView?trip_id=${t.id}`);
    ov1 += `<img class="b44-qr" alt="" src="https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=10&data=${pdf}&f=.png" ` +
      `style="position:absolute;left:${pct(24, PAGE_W)};bottom:${pct(1308, PAGE_H)};width:${pct(204, PAGE_W)};height:${pct(204, PAGE_H)};background:#fff;z-index:9">`;
  }
  // date / notes / trip number cells
  ov1 += box(P1_DATE_CELL, P1_DATE_CELL.bottom, date);
  ov1 += box(P1_NOTES_CELL, P1_NOTES_CELL.bottom, esc(t.notes || ""));
  ov1 += box(P1_TRIPNO_CELL, P1_TRIPNO_CELL.bottom, esc(t.trip_number || ""));
  // passenger rows — the table holds MAX_ROWS names, so bigger groups continue
  // on repeated copies of the contract page (a full bus of 56 = 5 pages)
  // contract page holds the first 13 names; everyone else fills full-page sheets
  let ov = ov1;
  passengers.slice(0, MAX_ROWS).forEach((p, i) => {
    ov += box(COL_NO, ROW_BOTTOMS[i], String(i + 1));
    ov += box(COL_NAME, ROW_BOTTOMS[i], esc(p.name || ""));
    ov += box(COL_ID, ROW_BOTTOMS[i], esc(p.id_number || ""));
    ov += box(COL_NAT, ROW_BOTTOMS[i], esc(p.nationality || ""));
  });
  let list = inject(p1, "pf1", ov);
  const rest = passengers.slice(MAX_ROWS);
  for (let i = 0; i < rest.length; i += LIST_CAP) {
    list += listPage(rest.slice(i, i + LIST_CAP), {
      company: esc(t.company_name_ar || t.company_name || ""),
      from: fromText, to, date
    }, MAX_ROWS + i + 1);
  }

  // ---- Page 2 overlays: header row + all items marked Sound/OK ----
  let ov2 = "";
  ov2 += box(P2.driver, P2_ROW_BOTTOM, driverName);
  ov2 += box(P2.plate, P2_ROW_BOTTOM, plate);
  ov2 += box(P2.date, P2_ROW_BOTTOM, date);
  ov2 += box(P2.time, P2_ROW_BOTTOM, time);
  for (const b of ITEM_BOTTOMS) {
    ov2 += box(SOUND_COL, b, "\u2713");
  }
  p2 = inject(p2, "pf2", ov2);

  // ---- CSS overrides (same print-safe setup as the other templates) ----
  const extraCss = `
<style>
#sidebar{display:none!important}
#page-container{left:0!important}
.loading-indicator{display:none!important}
.t{overflow:visible!important}
@media screen{.pc{display:block!important;opacity:1!important}}
@media print{@page{size:A4;margin:0}.pf{zoom:0.62;margin:0 auto}}
</style>`;
  head = head.replace("</head>", extraCss + "\n</head>");
  head = head.replace("<title></title>", `<title>${esc(t.trip_name || "Trip Manifest")}</title>`);

  return head + list + p2;
}