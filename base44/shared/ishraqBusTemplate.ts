// Bus version of the Ishraq Qafila Rahlah document.
// Same 3 pages as the van template, but the passenger list repeats over as many
// pages as a bus needs (14 rows per page) and the row numbers continue 1..n
// across those pages instead of restarting at 1.
import { buildFromIshraqTemplate } from "./ishraqTemplate.ts";

export const ISHRAQ_BUS_TEMPLATE_URL = "ishraq-qafila-bus";

const ROWS_PER_PAGE = 14;

function splitDoc(html) {
  const parts = html.split(/(<div id="pf[123]")/);
  return {
    head: parts[0] || "",
    p1: (parts[1] || "") + (parts[2] || ""),
    p2: (parts[3] || "") + (parts[4] || ""),
    p3: (parts[5] || "") + (parts[6] || "")
  };
}

// Renumbers the template's own row-number cells (column x5b, rows 1..14) so the
// list keeps counting on continuation pages, and drops the numbers of rows that
// carry no passenger.
function renumberRows(page, offset, count) {
  let n = 0;
  return page.replace(
    /(<div class="c x5b[^"]*"><div class="t [^"]*">)([\s\S]*?)(<\/div><\/div>)/g,
    (m, open, inner, close) => {
      const plain = inner.replace(/<[^>]+>/g, "").trim();
      if (!/^\d+$/.test(plain)) return m;
      n++;
      if (n > count) return "";
      return open + String(offset + n) + close;
    }
  );
}

export function buildFromIshraqBusTemplate(templateHtml, trip) {
  const t = trip || {};
  const passengers = t.passengers || [];
  const chunks = Math.max(1, Math.ceil(passengers.length / ROWS_PER_PAGE));

  // Pages 1 (contract) and 3 (inspection) do not depend on the passenger list.
  const base = splitDoc(buildFromIshraqTemplate(templateHtml, { ...t, passengers: [] }));

  const listPages = [];
  for (let c = 0; c < chunks; c++) {
    const slice = passengers.slice(c * ROWS_PER_PAGE, (c + 1) * ROWS_PER_PAGE);
    const page = splitDoc(buildFromIshraqTemplate(templateHtml, { ...t, passengers: slice })).p2;
    listPages.push(renumberRows(page, c * ROWS_PER_PAGE, slice.length));
  }

  return base.head + base.p1 + listPages.join("") + base.p3;
}