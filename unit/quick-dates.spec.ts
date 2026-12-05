import { expect, test } from "@playwright/test";
import { clockTimePlusMinutes, minutesBetween, quickDates, withDatePart, withTimePart } from "../src/lib/quickDates";

test.describe("date e orari rapidi dei moduli", () => {
  test("da un mercoledì: oggi, domani, sabato e domenica", () => {
    // 2026-12-02 è un mercoledì.
    expect(quickDates("2026-12-02")).toEqual([
      { label: "Oggi", date: "2026-12-02" },
      { label: "Domani", date: "2026-12-03" },
      { label: "Sabato 5 dic", date: "2026-12-05" },
      { label: "Domenica 6 dic", date: "2026-12-06" },
    ]);
  });

  test("se domani è sabato, il sabato non si ripete; di sabato si propone quello dopo", () => {
    const friday = quickDates("2026-12-04").map((entry) => entry.date);
    expect(friday).toEqual(["2026-12-04", "2026-12-05", "2026-12-06"]);
    const saturday = quickDates("2026-12-05").map((entry) => entry.date);
    expect(saturday).toEqual(["2026-12-05", "2026-12-06", "2026-12-12"]);
  });

  test("cambiare il giorno tiene l'ora, cambiare l'ora tiene il giorno; se manca l'altro si mette un valore di partenza", () => {
    expect(withDatePart("2026-12-02T17:30", "2026-12-05", "18:00")).toBe("2026-12-05T17:30");
    expect(withDatePart("", "2026-12-05", "18:00")).toBe("2026-12-05T18:00");
    expect(withTimePart("2026-12-02T17:30", "20:30", "2026-12-01")).toBe("2026-12-02T20:30");
    expect(withTimePart("", "20:30", "2026-12-01")).toBe("2026-12-01T20:30");
  });

  test("ora più minuti e durata", () => {
    expect(clockTimePlusMinutes("18:30", 90)).toBe("20:00");
    expect(clockTimePlusMinutes("22:30", 90)).toBeNull();
    expect(clockTimePlusMinutes("", 60)).toBeNull();
    expect(minutesBetween("18:30", "20:30")).toBe(120);
    expect(minutesBetween("20:30", "18:30")).toBeNull();
  });
});
