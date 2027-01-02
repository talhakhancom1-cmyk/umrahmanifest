import React, { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import AssistantChat from "@/components/assistant/AssistantChat";
import { askNewTripAssistant, createTripFromChat } from "@/lib/newTripChat";

const HINTS = [
  "New manifest: Warda Al Hayah Co, Makkah to Madina, tomorrow",
  "Make a manifest with 5 passengers I will name",
  "Copy a previous manifest's company and driver"
];

export default function NewTripChat({ fallbackTrip }) {
  const navigate = useNavigate();
  const lists = useRef(null);

  const loadLists = async () => {
    if (lists.current) return lists.current;
    const [companies, drivers] = await Promise.all([
      base44.entities.CompanyTemplate.filter({ is_active: true }),
      base44.entities.Driver.filter({ is_active: true })
    ]);
    lists.current = { companies: companies || [], drivers: drivers || [] };
    return lists.current;
  };

  const onSend = async (message, history) => {
    const { companies, drivers } = await loadLists();
    const res = await askNewTripAssistant({ companies, drivers, message, history });
    if (res.action !== "create") return res.reply || "Tell me the route and date.";
    const id = await createTripFromChat(res, {
      companies,
      drivers,
      fallbackTrip
    });
    navigate(`/trips/${id}`);
    return res.reply || "Manifest created.";
  };

  return (
    <AssistantChat
      title="New manifest assistant"
      hints={HINTS}
      placeholder="e.g. Hayat Crystal, Makkah to Madina, 2026-12-21, 40 passengers"
      onSend={onSend}
    />
  );
}