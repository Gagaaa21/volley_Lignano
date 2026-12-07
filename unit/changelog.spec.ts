import { expect, test } from "@playwright/test";
import { CHANGELOG, changelogFor } from "@/lib/changelog";

test("novità: ogni voce ha id unico, data valida, titolo e testo", () => {
  const ids = new Set<string>();
  for (const e of CHANGELOG) {
    expect(ids.has(e.id)).toBe(false);
    ids.add(e.id);
    expect(e.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(e.title.trim()).not.toBe("");
    expect(e.body.trim()).not.toBe("");
  }
});

test("novità: ordinate dalla più recente", () => {
  const dates = CHANGELOG.map((e) => e.date);
  expect([...dates].sort().reverse()).toEqual(dates);
});

test("novità: chi non è Developer non vede le voci riservate", () => {
  expect(changelogFor(false).every((e) => !e.devOnly)).toBe(true);
  expect(changelogFor(true)).toHaveLength(CHANGELOG.length);
});
