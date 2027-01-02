import React, { useEffect, useRef, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { MessageCircle, Send, Loader2 } from "lucide-react";
import { askPassengerAssistant, applyChatAction } from "@/lib/passengerChat";

const HINTS = [
  "Add passengers from a previous trip",
  "Remove the last passenger",
  "Change a passenger's ID number"
];

export default function PassengerChat({ trip, onApply }) {
  const [open, setOpen] = useState(false);
  const [trips, setTrips] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    if (!open || trips.length) return;
    base44.entities.Trip
      .list({ sort: "-created_date", limit: 80 })
      .then((page) => setTrips(page.items || []))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const send = async (text) => {
    const msg = (text ?? input).trim();
    if (!msg || busy) return;
    setInput("");
    const history = messages.slice(-6);
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setBusy(true);
    try {
      const res = await askPassengerAssistant({ trip, trips, message: msg, history });
      let imported = [];
      if (res.action === "import" && res.import_trip_id) {
        const src = await base44.entities.Trip.get(res.import_trip_id);
        imported = src.passengers || [];
      }
      const next = applyChatAction(trip.passengers || [], res, imported);
      if (next) await onApply(next);
      setMessages((m) => [
        ...m,
        { role: "assistant", text: res.reply || (next ? "Done." : "Nothing to change.") }
      ]);
    } catch (e) {
      setMessages((m) => [
        ...m,
        { role: "assistant", text: "That did not work. Try saying it another way." }
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 rounded-full shadow-lg"
        size="lg"
      >
        <MessageCircle className="w-5 h-5" /> Ask
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
          <SheetHeader className="px-4 py-3 border-b border-border">
            <SheetTitle className="text-base">Passenger assistant</SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Tell me what to change in this trip's passenger list.
                </p>
                {HINTS.map((h) => (
                  <button
                    key={h}
                    onClick={() => send(h)}
                    className="block w-full text-left text-sm rounded-md border border-border px-3 py-2 hover:bg-accent"
                  >
                    {h}
                  </button>
                ))}
              </div>
            )}
            {messages.map((m, i) => (
              <div
                key={i}
                className={
                  m.role === "user"
                    ? "ml-8 rounded-lg bg-primary text-primary-foreground px-3 py-2 text-sm"
                    : "mr-8 rounded-lg bg-muted px-3 py-2 text-sm"
                }
              >
                {m.text}
              </div>
            ))}
            {busy && (
              <div className="mr-8 rounded-lg bg-muted px-3 py-2 text-sm flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Working…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            className="border-t border-border p-3 flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="e.g. add 5 passengers from the Madina trip"
              disabled={busy}
            />
            <Button type="submit" size="icon" disabled={busy || !input.trim()}>
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}