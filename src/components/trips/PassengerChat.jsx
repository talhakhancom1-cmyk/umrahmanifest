import React, { useRef } from "react";
import { base44 } from "@/api/base44Client";
import AssistantChat from "@/components/assistant/AssistantChat";
import {
  askPassengerAssistant,
  applyChatAction,
  pickRandomPassengers
} from "@/lib/passengerChat";

const HINTS = [
  "Add passengers from a previous trip",
  "Remove the last passenger",
  "Change a passenger's ID number"
];

export default function PassengerChat({ trip, onApply }) {
  const tripsRef = useRef([]);

  const onSend = async (message, history) => {
    if (!tripsRef.current.length) {
      const page = await base44.entities.Trip.list({
        sort: "-created_date",
        limit: 80
      });
      tripsRef.current = page.items || [];
    }
    const res = await askPassengerAssistant({
      trip,
      trips: tripsRef.current,
      message,
      history
    });
    if (res.action === "add_random") {
      const count = Math.max(1, Math.min(200, Number(res.count) || 10));
      const picked = pickRandomPassengers(tripsRef.current, res.nationality, count);
      const next = applyChatAction(trip.passengers || [], {
        action: "add",
        passengers: picked
      });
      const added = next ? next.length - (trip.passengers || []).length : 0;
      if (next) await onApply(next);
      return added
        ? `${added} ${String(res.nationality || "").toUpperCase()} passengers added.`
        : "Those passengers are already in the list.";
    }
    let imported = [];
    if (res.action === "import" && res.import_trip_id) {
      const src = await base44.entities.Trip.get(res.import_trip_id);
      imported = src.passengers || [];
    }
    const next = applyChatAction(trip.passengers || [], res, imported);
    if (next) await onApply(next);
    return res.reply || (next ? "Done." : "Nothing to change.");
  };

  return (
    <AssistantChat
      title="Passenger assistant"
      hints={HINTS}
      placeholder="e.g. add 5 passengers from the Madina trip"
      onSend={onSend}
    />
  );
}