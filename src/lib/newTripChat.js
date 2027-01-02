// Chat assistant that creates a brand-new trip from a plain instruction.
import { base44 } from "@/api/base44Client";

const SCHEMA = {
  type: "object",
  properties: {
    reply: { type: "string" },
    action: { type: "string", enum: ["create", "none"] },
    company_id: { type: "string" },
    driver_id: { type: "string" },
    trip_name: { type: "string" },
    route_from: { type: "string" },
    route_to: { type: "string" },
    route_via: { type: "array", items: { type: "string" } },
    travel_date: { type: "string" },
    trip_time: { type: "string" },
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
    }
  },
  required: ["reply", "action"]
};

const today = () => new Date().toISOString().slice(0, 10);

export async function askNewTripAssistant({ companies, drivers, message, history }) {
  const comp = companies
    .map((c) => `${c.id} :: ${c.name}${c.name_ar ? " / " + c.name_ar : ""}`)
    .join("\n");
  const drv = drivers
    .map(
      (d) =>
        `${d.id} :: ${d.name}${d.iqama_no ? " | " + d.iqama_no : ""}` +
        `${d.vehicle_plate ? " | " + d.vehicle_plate : ""}` +
        `${d.car_model ? " | " + d.car_model : ""}`
    )
    .join("\n");
  const convo = (history || []).map((m) => `${m.role}: ${m.text}`).join("\n");

  const prompt = `You create a new transport manifest (trip) in an Umrah/Hajj manifest app.
Today is ${today()}.

COMPANIES (use the id when the user names a company)
${comp || "(none)"}

DRIVERS (use the id when the user names a driver)
${drv || "(none)"}

RECENT CONVERSATION
${convo || "(none)"}

RULES
- action "create" when the route (from and to) and the travel date are known.
- route_from / route_to: short place names (Makkah, Madina, Jeddah, ...). route_via: intermediate stops only.
- travel_date: YYYY-MM-DD.
- company_id / driver_id: the id from the lists above, or "" when the user did not name one.
- passengers: everyone the user names, with name uppercase, id_number digits only, nationality uppercase.
- Never invent passengers, companies or drivers.
- If something needed is missing, action "none" and ask for it in one short question.
- reply: one short sentence in the user's language.

USER INSTRUCTION: ${message}`;

  const res = await base44.integrations.Core.InvokeLLM({
    prompt,
    response_json_schema: SCHEMA
  });
  return typeof res === "string" ? { action: "none", reply: res } : res || {};
}

const norm = (s) => String(s || "").replace(/\s+/g, " ").trim().toUpperCase();

// Creates the trip from the assistant's answer; returns the new trip id.
export async function createTripFromChat(res, { companies, drivers, fallbackTrip }) {
  const company = companies.find((c) => c.id === res.company_id);
  const driver = drivers.find((d) => d.id === res.driver_id);
  const base = fallbackTrip || {};
  const from = norm(res.route_from) || base.route_from || "";
  const to = norm(res.route_to) || base.route_to || "";
  const stops = (res.route_via || []).map((s) => String(s).trim()).filter(Boolean);
  const date = res.travel_date || today();
  const label = stops.length
    ? `${from} via ${stops.join(", ")} to ${to}`
    : `${from} to ${to}`;

  const driversArr = [];
  if (driver) {
    driversArr.push({
      name: driver.name,
      iqama_no: driver.iqama_no || "",
      phone: driver.phone || ""
    });
    if (driver.name2)
      driversArr.push({ name: driver.name2, iqama_no: driver.iqama_no2 || "" });
  }

  const created = await base44.entities.Trip.create({
    trip_name:
      res.trip_name || `${company?.name || base.company_name || "Trip"} - ${label} - ${date}`,
    route_from: from,
    route_to: to,
    route_via: stops,
    travel_date: date,
    trip_time: res.trip_time || "",
    second_party_name: "",
    drivers: driversArr,
    vehicle_plate: driver?.vehicle_plate || base.vehicle_plate || "",
    car_model: driver?.car_model || base.car_model || "",
    company_name: company?.name || base.company_name || "",
    company_name_ar: company?.name_ar || base.company_name_ar || "",
    cr_number: company?.cr_number || base.cr_number || "",
    logo_url: company?.logo_url || base.logo_url || "",
    stamp_url: company?.stamp_url || base.stamp_url || "",
    qr_url: company?.qr_url || base.qr_url || "",
    footer_ar: company?.footer_ar || base.footer_ar || "",
    footer_en: company?.footer_en || base.footer_en || "",
    template_url: company?.template_url || base.template_url || "",
    passengers: (res.passengers || []).map((p) => ({
      name: norm(p.name),
      id_number: String(p.id_number || "").replace(/[^\d]/g, ""),
      nationality: norm(p.nationality)
    })),
    photo_urls: [],
    status: "draft"
  });
  return created.id;
}