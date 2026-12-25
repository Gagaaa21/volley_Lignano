import { expect, test } from "@playwright/test";
import { holidayGreeting } from "../src/lib/holidays";

test("auguri: Natale, poi feste, poi anno nuovo, e dopo l'Epifania più niente", () => {
  expect(holidayGreeting("2026-12-07")).toBeNull();
  expect(holidayGreeting("2026-12-25")?.title).toBe("Buon Natale");
  expect(holidayGreeting("2026-12-26")?.title).toBe("Buon Natale");
  expect(holidayGreeting("2026-12-27")?.title).toBe("Buone feste");
  expect(holidayGreeting("2027-01-01")?.title).toBe("Buon 2027");
  expect(holidayGreeting("2027-01-06")?.title).toBe("Buon 2027");
  expect(holidayGreeting("2027-01-07")).toBeNull();
  expect(holidayGreeting("2027-12-25")).toBeNull();
});
