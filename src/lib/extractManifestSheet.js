import { base44 } from "@/api/base44Client";

// Reads a printed passenger manifest (the sheet handed to the driver) and
// returns every row on it as a passenger.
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

Rules:
- Do not invent, correct or translate names or numbers.
- Keep placeholder rows as printed (for example a name cell reading "FAMILY").
- Ignore the header lines (company name, route, driver, time, bus number, date).
- Return only the JSON object.`;

export async function extractManifestSheet(files, onProgress) {
  const results = [];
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
    } catch (e) {
      // a failed sheet is skipped; the others still import
    }
    done++;
    if (onProgress) onProgress(done, files.length);
  }
  return results;
}