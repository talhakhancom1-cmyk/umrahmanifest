import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";
import { MessageCircle, Send, Loader2 } from "lucide-react";

// Floating "Ask" chat used by the passenger and new-manifest assistants.
export default function AssistantChat({ title, hints = [], placeholder, onSend }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef(null);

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
      const reply = await onSend(msg, history);
      setMessages((m) => [...m, { role: "assistant", text: reply || "Done." }]);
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
            <SheetTitle className="text-base">{title}</SheetTitle>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  Tell me what you need and I will do it.
                </p>
                {hints.map((h) => (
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
              placeholder={placeholder}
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