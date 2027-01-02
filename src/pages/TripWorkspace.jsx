import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem
} from "@/components/ui/select";
import { ArrowLeft, Save, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import PhotoUploader from "@/components/trips/PhotoUploader";
import PassengerTable from "@/components/trips/PassengerTable";
import DriversEditor from "@/components/trips/DriversEditor";
import TemplatePanel from "@/components/trips/TemplatePanel";
import ClearPassengersButton from "@/components/trips/ClearPassengersButton";
import RouteStopsEditor from "@/components/trips/RouteStopsEditor";
import ManifestSheetUploader from "@/components/trips/ManifestSheetUploader";
import PassengerChat from "@/components/trips/PassengerChat";
import { usesWardaFlow, supportsSheetImport } from "@/lib/wardaFlow";

export default function TripWorkspace() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [trip, setTrip] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    base44.entities.Trip.get(id)
      .then(setTrip)
      .catch(() => {
        toast({ title: "Trip not found", variant: "destructive" });
        navigate("/");
      });
  }, [id]);

  const save = async () => {
    setSaving(true);
    try {
      await base44.entities.Trip.update(id, {
        trip_name: trip.trip_name,
        route_from: trip.route_from,
        route_to: trip.route_to,
        route_via: (trip.route_via || []).map((s) => s.trim()).filter(Boolean),
        travel_date: trip.travel_date,
        trip_time: trip.trip_time,
        second_party_name: trip.second_party_name,
        drivers: trip.drivers,
        vehicle_plate: trip.vehicle_plate,
        car_model: trip.car_model,
        company_name: trip.company_name,
        company_name_ar: trip.company_name_ar,
        cr_number: trip.cr_number,
        footer_ar: trip.footer_ar,
        footer_en: trip.footer_en,
        logo_url: trip.logo_url,
        stamp_url: trip.stamp_url,
        qr_url: trip.qr_url,
        passengers: trip.passengers,
        photo_urls: trip.photo_urls,
        status: trip.status
      });
      toast({ title: "Saved" });
    } catch (e) {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const onExtracted = (passengers, photoUrls) => {
    const merged = {
      ...trip,
      passengers: [...(trip.passengers || []), ...passengers],
      photo_urls: [...(trip.photo_urls || []), ...photoUrls]
    };
    setTrip(merged);
    base44.entities.Trip
      .update(id, {
        passengers: merged.passengers,
        photo_urls: merged.photo_urls
      })
      .catch(() => {});
    toast({ title: `Extracted ${passengers.length} passengers` });
  };

  const onSheetExtracted = (passengers, sheetTrip) => {
    if (!passengers.length) {
      toast({ title: "No passengers found on the sheet", variant: "destructive" });
      return;
    }
    const merged = [...(trip.passengers || []), ...passengers];
    const patch = { passengers: merged };
    // the sheet's own header carries the route, date and time
    if (sheetTrip) {
      if (sheetTrip.route_from) patch.route_from = sheetTrip.route_from;
      if (sheetTrip.route_to) patch.route_to = sheetTrip.route_to;
      if (sheetTrip.route_via?.length) patch.route_via = sheetTrip.route_via;
      if (sheetTrip.travel_date) patch.travel_date = sheetTrip.travel_date;
      if (sheetTrip.trip_time) patch.trip_time = sheetTrip.trip_time;
    }
    setTrip({ ...trip, ...patch });
    base44.entities.Trip.update(id, patch).catch(() => {});
    toast({ title: `Imported ${passengers.length} passengers from the sheet` });
  };

  const applyChatPassengers = async (passengers) => {
    setTrip({ ...trip, passengers });
    await base44.entities.Trip.update(id, { passengers });
  };

  const clearPassengers = async () => {
    try {
      await base44.entities.Trip.update(id, { passengers: [], photo_urls: [] });
      setTrip({ ...trip, passengers: [], photo_urls: [] });
      toast({ title: "All passengers cleared" });
    } catch (e) {
      toast({ title: "Could not clear passengers", variant: "destructive" });
    }
  };

  if (!trip) {
    return (
      <div className="min-h-screen flex items-center justify-center text-muted-foreground">
        Loading trip…
      </div>
    );
  }

  const destination = `${(trip.route_from || "").toUpperCase()} TO ${(
    trip.route_to || ""
  ).toUpperCase()}`;
  const isWarda = usesWardaFlow({
    name: trip.company_name,
    template_url: trip.template_url
  });
  const canImportSheet = supportsSheetImport({
    name: trip.company_name,
    template_url: trip.template_url
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <Input
              value={trip.trip_name}
              onChange={(e) => setTrip({ ...trip, trip_name: e.target.value })}
              className="h-9 max-w-xs font-medium"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={save} disabled={saving}>
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}{" "}
              Save
            </Button>
            <Button onClick={() => navigate(`/trips/${id}/document`)}>
              <FileText className="w-4 h-4" /> Open Document
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label>Trip Name</Label>
            <Input
              value={trip.trip_name || ""}
              onChange={(e) =>
                setTrip({ ...trip, trip_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Second Party Name</Label>
            <Input
              value={trip.second_party_name || ""}
              onChange={(e) =>
                setTrip({ ...trip, second_party_name: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Travel Date</Label>
            <Input
              type="date"
              value={trip.travel_date || ""}
              onChange={(e) =>
                setTrip({ ...trip, travel_date: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Trip Time</Label>
            <Input
              placeholder="e.g. 7:05 PM"
              value={trip.trip_time || ""}
              onChange={(e) =>
                setTrip({ ...trip, trip_time: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Route From</Label>
            <Input
              list="route-options"
              value={trip.route_from || ""}
              onChange={(e) => setTrip({ ...trip, route_from: e.target.value })}
              placeholder="e.g. Madina"
            />
          </div>
          <div className="space-y-1.5">
            <Label>Route To</Label>
            <Input
              list="route-options"
              value={trip.route_to || ""}
              onChange={(e) => setTrip({ ...trip, route_to: e.target.value })}
              placeholder="e.g. Makkah"
            />
          </div>
          <div className="space-y-1.5 md:col-span-3">
            <Label>Stops on the way (optional)</Label>
            <RouteStopsEditor
              stops={trip.route_via || []}
              onChange={(route_via) => setTrip({ ...trip, route_via })}
            />
          </div>
          <datalist id="route-options">
            <option value="Madina" />
            <option value="Makkah" />
            <option value="Riyadh" />
            <option value="Dammam" />
            <option value="Jeddah" />
            <option value="Zalim" />
            <option value="Tayab" />
            <option value="Al_Qasim" />
            <option value="Ramazia" />
            <option value="Al_Hanakiyyah" />
            <option value="Al_Humiyat" />
            <option value="Riswan" />
            <option value="Ajdar_Milan_Airport" />
            <option value="Ruwaydah" />
            <option value="Buraidah" />
          </datalist>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Drivers</Label>
            <DriversEditor
              drivers={trip.drivers || []}
              onChange={(drivers) => setTrip({ ...trip, drivers })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Plate No.</Label>
              <Input
                value={trip.vehicle_plate || ""}
                onChange={(e) =>
                  setTrip({ ...trip, vehicle_plate: e.target.value })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label>Car Model</Label>
              <Input
                value={trip.car_model || ""}
                onChange={(e) =>
                  setTrip({ ...trip, car_model: e.target.value })
                }
              />
            </div>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Passengers
            </h2>
            <div className="flex items-center gap-2">
              <ClearPassengersButton
                count={(trip.passengers || []).length}
                onClear={clearPassengers}
              />
              {canImportSheet && <ManifestSheetUploader onExtracted={onSheetExtracted} />}
              <PhotoUploader onExtracted={onExtracted} />
            </div>
          </div>
          <PassengerTable
            passengers={trip.passengers || []}
            onChange={(passengers) => setTrip({ ...trip, passengers })}
            destination={destination}
            date={trip.travel_date || ""}
          />
        </section>

        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
            Template & Company Assets
          </h2>
          <TemplatePanel trip={trip} setTrip={setTrip} />
        </section>
      </main>

      <PassengerChat trip={trip} onApply={applyChatPassengers} />
    </div>
  );
}