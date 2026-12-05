import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { extractManifestSheet } from "@/lib/extractManifestSheet";

// Imports a printed manifest sheet (photo of the paper handed to the driver)
// and pulls every passenger on it into the trip.
export default function ManifestSheetUploader({ onExtracted }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setBusy(true);
    setProgress({ done: 0, total: files.length });
    try {
      const { passengers, trip } = await extractManifestSheet(files, (done, total) =>
        setProgress({ done, total })
      );
      onExtracted(passengers, trip);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <FileSpreadsheet className="w-4 h-4" />
        )}
        {busy
          ? `Reading sheet ${progress.done}/${progress.total}...`
          : "Import Manifest Sheet"}
      </Button>
    </div>
  );
}