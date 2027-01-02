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
      enum: ["add", "remove", "update", "replace_all", "import", "none"]
    },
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