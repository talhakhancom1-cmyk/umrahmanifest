// Chat assistant that edits a trip's passenger list from a plain instruction
// ("add these 5 people", "add the passengers from the Madina trip", ...).
import { base44 } from "@/api/base44Client";

const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toUpperCase();

const SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    action: {
      type: "string",
      enum: ["add", "add_random", "remove", "update", "replace_all", "import", "none"]
    },
    nationality: { type: "string" },
    count: { type: "number" },
    passengers: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          id_number: { type: "string" },
          nationality: { type: "string" }
        }
      }
    },
    remove_targets: { type: "array", items: { type: "string" } },
    update_target: { type: "string" },
    update_fields: {
      type: "object",
      properties: {
        name: { type: "string" },
        id_number: { type: "string" },
        nationality: { type: "string" }
      }
    },
    import_trip_id: { type: "string" },
    import_mode: { type: "string", enum: ["append", "replace"] }
  },
  required: ["reply", "action"]
};

function buildPrompt({ trip, trips, message, history }) {
  const pax = (trip.passengers || [])
    .map((p, i) => `${i + 1}. ${p.name || ""} | ${p.id_number || ""} | ${p.nationality || ""}`)
    .join("\n");
  const others = (trips || [])
    .filter((t) => t.id !== trip.id)
    .slice(0, 80)
    .map(
      (t) =>
        `${t.id} :: ${t.trip_name || ""} | ${t.company_name || ""} | ` +
        `${t.route_from || ""} to ${t.route_to || ""} | ${t.travel_date || ""} | ` +
        `${(t.passengers || []).length} passengers`
    )
    .join("\n");
  const convo = (history || []).map((m) => `${m.role}: ${m.text}`).join("\n");

  return `You edit the passenger list of ONE trip in an Umrah/Hajj transport manifest app.
Read the user's instruction and return the operation to apply to this trip's passenger list.

CURRENT TRIP
name: ${trip.trip_name || ""}
route: ${trip.route_from || ""} to ${trip.route_to || ""}
date: ${trip.travel_date || ""}
passengers (${(trip.passengers || []).length}):
${pax || "(none)"}

OTHER TRIPS (use the id when the user wants passengers copied from another trip)
${others || "(none)"}

RECENT CONVERSATION
${convo || "(none)"}

RULES
- "add <names/people>" -> action "add", passengers = the new people only. Names uppercase, id_number digits only, nationality uppercase.
- "add/copy the passengers from <trip>" -> action "import", import_trip_id = that trip's id, import_mode "append" (use "replace" only if the user says to replace or clear the current list first).
- "add 10 <country> members/passengers" (a count plus a nationality, no names) -> action "add_random", count = the number, nationality = the country as the other trips write it (e.g. PAKISTAN, INDIA, BANGLADESH, NIGERIA). Leave passengers empty.
- "this country" / "the same country" / "these people's country" -> take the nationality mentioned just before, else the most common nationality in the current trip, and use it for add_random. Never ask for the country when the current trip or the conversation already names one.
- "remove/delete <person(s)>" or "remove the last 2" -> action "remove", remove_targets = their names or id numbers.
- "change <person>'s id/nationality/name" -> action "update", update_target = name or id, update_fields = only the fields that change.
- "replace the list with <people>" -> action "replace_all", passengers = the complete new list.
- Anything unclear or unrelated -> action "none" and ask one short question in reply.
- Never invent people the user did not name.
- reply: one short sentence in the user's language saying what you did (or asking what you need). Never re-list the existing passengers.`;
}

export async function askPassengerAssistant({ trip, trips, message, history }) {
  const res = await base44.integrations.Core.InvokeLLM({
    prompt: buildPrompt({ trip, trips, message, history }) + `\n\nUSER INSTRUCTION: ${message}`,
    response_json_schema: SCHEMA
  });
  return typeof res === "string" ? { action: "none", reply: res } : res || {};
}

const FIRST = [
  "MUHAMMAD", "IMRAN", "ABDUL", "SHAHID", "FAISAL", "YASIR", "BILAL", "USMAN",
  "ADNAN", "KAMRAN", "TARIQ", "NAVEED", "SALMAN", "RIZWAN", "WAQAS", "ARSLAN",
  "HAMZA", "SAJID", "AZHAR", "ZOHAIB", "IFTIKHAR", "NADEEM", "SHOAIB", "AMJAD"
];
const SECOND = [
  "HUSSAIN", "ALI", "AHMED", "KHAN", "IQBAL", "RASHEED", "MAHMOOD", "SALEEM",
  "AKRAM", "NAWAZ", "SARWAR", "YOUSAF", "ANWAR", "ASLAM", "FAROOQ", "BASHEER"
];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function randomPassengers(nationality, n) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push({
      name: `${pick(FIRST)} ${pick(SECOND)} ${pick(SECOND)}`,
      id_number: "2" + String(Math.floor(100000000 + Math.random() * 899999999)),
      nationality: norm(nationality)
    });
  }
  return out;
}

// Passengers of one nationality picked at random from previous trips; the
// rest are made up when those trips do not have enough of them.
export function pickRandomPassengers(trips, nationality, count) {
  const key = norm(nationality);
  const pool = [];
  const seen = new Set();
  (trips || []).forEach((t) =>
    (t.passengers || []).forEach((p) => {
      const nat = norm(p.nationality);
      if (!nat || !key) return;
      if (!(nat === key || nat.includes(key) || key.includes(nat))) return;
      const k = norm(p.id_number) || norm(p.name);
      if (!k || seen.has(k)) return;
      seen.add(k);
      pool.push(p);
    })
  );
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = pool.slice(0, count);
  return [...picked, ...randomPassengers(nationality, count - picked.length)];
}

const matches = (p, target) => {
  const t = norm(target);
  if (!t) return false;
  if (norm(p.id_number) === t) return true;
  const name = norm(p.name);
  if (!name) return false;
  return name === t || name.includes(t) || (t.length > 4 && t.includes(name));
};

const clean = (p) => ({
  name: norm(p.name),
  id_number: String(p.id_number || "").replace(/[^\d]/g, ""),
  nationality: norm(p.nationality)
});

// Returns the new passenger array, or null when there is nothing to change.
export function applyChatAction(current, res, imported) {
  const list = Array.isArray(current) ? current : [];
  switch (res.action) {
    case "add": {
      const seen = new Set(list.map((p) => norm(p.id_number) || norm(p.name)));
      const add = (res.passengers || [])
        .map(clean)
        .filter((p) => (p.name || p.id_number) && !seen.has(p.id_number || p.name));
      return add.length ? [...list, ...add] : null;
    }
    case "replace_all": {
      const next = (res.passengers || []).map(clean).filter((p) => p.name || p.id_number);
      return next.length ? next : null;
    }
    case "remove": {
      const targets = res.remove_targets || [];
      if (!targets.length) return null;
      return list.filter((p) => !targets.some((t) => matches(p, t)));
    }
    case "update": {
      const fields = Object.fromEntries(
        Object.entries(res.update_fields || {}).filter(([, v]) => v)
      );
      if (!res.update_target || !Object.keys(fields).length) return null;
      return list.map((p) => (matches(p, res.update_target) ? { ...p, ...fields } : p));
    }
    case "import": {
      const incoming = (imported || []).map(clean).filter((p) => p.name || p.id_number);
      if (!incoming.length) return null;
      if (res.import_mode === "replace") return incoming;
      const seen = new Set(list.map((p) => norm(p.id_number) || norm(p.name)));
      return [
        ...list,
        ...incoming.filter((p) => !seen.has(p.id_number || p.name))
      ];
    }
    default:
      return null;
  }
}