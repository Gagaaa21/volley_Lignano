import { expect, test } from "@playwright/test";
import { relativeDay } from "@/lib/relativeDay";

// «Oggi», «Domani» o la data breve nel sito pubblico 2.0 (Prossimi impegni, giorni del calendario).
const now = new Date(2026, 11, 8, 10, 30); // martedì 8 dicembre 2026

test("oggi e domani si dicono a parole", () => {
  expect(relativeDay("2026-12-08", now)).toBe("Oggi");
  expect(relativeDay("2026-12-09", now)).toBe("Domani");
});

test("gli altri giorni restano una data breve in italiano", () => {
  expect(relativeDay("2026-12-10", now)).toBe("gio 10 dic");
  expect(relativeDay("2026-12-07", now)).toBe("lun 7 dic");
  expect(relativeDay("2026-12-10", now, "EEEE d MMMM")).toBe("giovedì 10 dicembre");
});

test("a fine mese e fine anno domani è il giorno giusto", () => {
  expect(relativeDay("2027-01-01", new Date(2026, 11, 31, 23, 0))).toBe("Domani");
});
