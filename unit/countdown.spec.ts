import { expect, test } from "@playwright/test";
import { countdownText } from "@/components/dashboard/Countdown";

test.describe("quanto manca alla partita", () => {
  const at = (iso: string) => new Date(iso);
  test("a parole: giorni, domani, ore, minuti, in corso", () => {
    expect(countdownText("2026-12-08T18:00", at("2026-12-06T10:00"))).toBe("Tra 2 giorni");
    expect(countdownText("2026-12-08T18:00", at("2026-12-07T23:00"))).toBe("Domani");
    expect(countdownText("2026-12-08T18:00", at("2026-12-08T14:30"))).toBe("Tra 4 ore");
    expect(countdownText("2026-12-08T18:00", at("2026-12-08T17:20"))).toBe("Tra 40 minuti");
    expect(countdownText("2026-12-08T18:00", at("2026-12-08T18:30"))).toBe("In corso adesso");
    // Finita da un pezzo o data non valida: niente.
    expect(countdownText("2026-12-08T18:00", at("2026-12-08T23:00"))).toBeNull();
    expect(countdownText("boh", at("2026-12-08T10:00"))).toBeNull();
  });
});
