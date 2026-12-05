import { base44 } from "@/api/base44Client";
import { PLACES } from "@/lib/places";

// Reads a printed passenger manifest (the sheet handed to the driver) and
// returns every row on it as a passenger, plus the route/date/time printed in
// the sheet's header so the trip gets its location straight from the import.
const PLACE_KEYS = PLACES.map((p) => p.en).join(", ");

const SCHEMA = {
  type: "object",
  properties: {
    passengers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          id_number: { type: "string" },
          nationality: { type: "string" }
        },
        required: ["name"]
      }
    },
    trip: {
      type: "object",
      properties: {
        route_from: { type: "string" },
        route_to: { type: "string" },
        route_via: { type: "array", items: { type: "string" } },
        travel_date: { type: "string" },
        trip_time: { type: "string" }
      }
    }
  },
  required: ["passengers"]
};

const PROMPT = `You are an OCR assistant for Saudi Umrah transport manifests.
The attached image is a photo of a printed passenger manifest sheet for a bus trip.
The sheet may be split into two side-by-side tables, each with the columns
"SL NO", "NAME" and "IQAMA NO".

Extract EVERY passenger row from the whole page, in SL NO order (left table first,
then the right table). For each row return:
- name: the passenger name exactly as printed (uppercase as shown).
- id_number: the iqama / passport / ID number exactly as printed, letters and digits kept.
  If the cell is a dash, blank or unreadable, return an empty string.
- nationality: only when the sheet actually prints one, otherwise an empty string.

Also read the header above the passenger table (it may be in Arabic) and return it as "trip":
- route_from: the place the trip starts from.
- route_to: the place the trip ends at.
- route_via: any places listed in between, in the order they are passed.
- travel_date: the date printed on the sheet, as YYYY-MM-DD, or an empty string.
- trip_time: the time printed on the sheet, or an empty string.
When a place is one of these, give its key: ${PLACE_KEYS}.
Otherwise give the place exactly as printed.

Rules:
- Do not invent, correct or translate names or numbers.
- Keep placeholder rows as printed (for example a name cell reading "FAMILY").
- Ignore the header lines for the passenger list itself.
- Return only the JSON object.`;

// Place printed on the sheet (Arabic or English) -> the key the app stores.
const norm = (s) => String(s || "").toLowerCase().replace(/[_\s.\-]+/g, "");
const PLACE_LOOKUP = (() => {
  const map = new Map();
  PLACES.forEach((p) => {
    map.set(norm(p.en), p.en);
    map.set(norm(p.ar), p.en);
  });
  map.set(norm("مكة"), "Makkah");
  map.set(norm("المدينة"), "Madina");
  map.set(norm("جدة"), "Jeddah");
  return map;
})();

function placeKey(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  return PLACE_LOOKUP.get(norm(s)) || s;
}

// Date printed on the sheet -> YYYY-MM-DD (Warda sheets print DD-MM-YYYY).
function isoDate(raw) {
  const s = String(raw || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (!m) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
}

export async function extractManifestSheet(files, onProgress) {
  const results = [];
  const trip = { route_from: "", route_to: "", route_via: [], travel_date: "", trip_time: "" };
  let done = 0;
  for (const file of files) {
    try {
      const { file_uri } = await base44.integrations.Core.UploadPrivateFile({ file });
      const res = await base44.integrations.Core.InvokeLLM({
        prompt: PROMPT,
        file_urls: [file_uri],
        response_json_schema: SCHEMA
      });
      (res.passengers || []).forEach((p) => {
        const name = String(p.name || "").trim();
        if (!name) return;
        results.push({
          name,
          id_number: String(p.id_number || "").trim(),
          nationality: String(p.nationality || "").trim()
        });
      });
      // the first sheet that prints a header fills the trip details
      const t = res.trip || {};
      if (!trip.route_from) trip.route_from = placeKey(t.route_from);
      if (!trip.route_to) trip.route_to = placeKey(t.route_to);
      if (!trip.route_via.length) {
        trip.route_via = (t.route_via || []).map(placeKey).filter(Boolean);
      }
      if (!trip.travel_date) trip.travel_date = isoDate(t.travel_date);
      if (!trip.trip_time) trip.trip_time = String(t.trip_time || "").trim();
    } catch (e) {
      // a failed sheet is skipped; the others still import
    }
    done++;
    if (onProgress) onProgress(done, files.length);
  }
  return { passengers: results, trip };
}