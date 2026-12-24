"use client";

import { CalendarPlus } from "lucide-react";
import { useFileDelivery } from "@/components/files/FileLink";
import { buildICSSingleEvent, eventFullTitle } from "@/lib/ics";
import type { CalendarEvent } from "@/lib/types";

/** «Calendario»: mette solo questo impegno nel calendario del telefono (tutti insieme si aggiungono dal menu del calendario). */
export function EventCalendarButton({ event, className }: { event: CalendarEvent; className?: string }) {
  const { deliver, element } = useFileDelivery();
  const title = eventFullTitle(event);
  const name = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}.ics`;
  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => deliver(new File([buildICSSingleEvent(event)], name, { type: "text/calendar" }), `${title} · calendario`)}
        title="Aggiungi al calendario del telefono"
        data-event-calendar
      >
        <CalendarPlus size={18} aria-hidden /> Calendario
      </button>
      {element}
    </>
  );
}
