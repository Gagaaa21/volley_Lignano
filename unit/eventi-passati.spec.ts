import { expect, test } from "@playwright/test";
import { eventHasPassed, matchHasPassed } from "@/lib/calendar";
import type { CalendarEvent } from "@/lib/types";

/** «Prossimo appuntamento» non deve mostrare quello che è già finito oggi. */

const training = (date: string, startTime: string, endTime: string) => ({ kind: "training", date, startTime, endTime }) as unknown as CalendarEvent;
const match = (date: string, time: string) => ({ kind: "match", date, time }) as unknown as CalendarEvent;
const at = (iso: string) => new Date(iso);

test.describe("impegni già passati", () => {
  test("un allenamento di oggi è passato quando è finito", () => {
    expect(eventHasPassed(training("2026-12-06", "18:30", "20:30"), at("2026-12-06T19:00"))).toBe(false);
    expect(eventHasPassed(training("2026-12-06", "18:30", "20:30"), at("2026-12-06T20:30"))).toBe(true);
    expect(eventHasPassed(training("2026-12-06", "18:30", "20:30"), at("2026-12-06T22:00"))).toBe(true);
  });

  test("una partita di oggi è passata tre ore dopo l'inizio", () => {
    expect(eventHasPassed(match("2026-12-06", "18:00"), at("2026-12-06T20:30"))).toBe(false);
    expect(eventHasPassed(match("2026-12-06", "18:00"), at("2026-12-06T21:00"))).toBe(true);
    expect(matchHasPassed("2026-12-06T18:00", at("2026-12-06T17:00"))).toBe(false);
  });

  test("ieri è passato, domani no", () => {
    expect(eventHasPassed(training("2026-12-05", "18:30", "20:30"), at("2026-12-06T09:00"))).toBe(true);
    expect(eventHasPassed(match("2026-12-07", "10:00"), at("2026-12-06T23:59"))).toBe(false);
  });
});
