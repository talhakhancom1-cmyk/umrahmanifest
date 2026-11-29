import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";

// Places the vehicle passes through between "route from" and "route to".
// Picker (optional) renders the same place picker used for the main route.
export default function RouteStopsEditor({ stops = [], onChange, Picker }) {
  const update = (i, value) => onChange(stops.map((s, j) => (j === i ? value : s)));
  const remove = (i) => onChange(stops.filter((_, j) => j !== i));

  return (
    <div className="space-y-2">
      {stops.map((stop, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex-1">
            {Picker ? (
              <Picker value={stop} onChange={(v) => update(i, v)} />
            ) : (
              <Input
                value={stop}
                onChange={(e) => update(i, e.target.value)}
                placeholder="e.g. Jeddah"
              />
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => remove(i)}
            aria-label="Remove stop"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...stops, ""])}
      >
        <Plus className="w-4 h-4 mr-1" />
        Add stop
      </Button>
    </div>
  );
}