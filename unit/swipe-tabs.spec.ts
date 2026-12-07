import { expect, test } from "@playwright/test";
import { directionBetween, dragOffset, isHorizontal, neighbourTab, normalizePath, swipeResult, tabIndex } from "@/lib/swipe-tabs";

/** Scorrere di lato per cambiare scheda: quando vale, dove porta, dove non deve portare. */
const TABS = ["/", "/calendario", "/classifica"];

test("normalizePath toglie query, ancora e «/» finale", () => {
  expect(normalizePath("/calendario/")).toBe("/calendario");
  expect(normalizePath("/calendario?month=2026-12")).toBe("/calendario");
  expect(normalizePath("/calendario/#x")).toBe("/calendario");
  expect(normalizePath("/")).toBe("/");
});

test("tabIndex: solo le pagine radice delle schede (una pagina interna non scorre)", () => {
  expect(tabIndex(TABS, "/")).toBe(0);
  expect(tabIndex(TABS, "/classifica/")).toBe(2);
  expect(tabIndex(TABS, "/calendario/partita-1")).toBe(-1);
  expect(tabIndex(TABS, "/altro")).toBe(-1);
});

test("neighbourTab: nessuna scheda oltre la prima e l'ultima", () => {
  expect(neighbourTab(TABS, "/", "next")).toBe("/calendario");
  expect(neighbourTab(TABS, "/", "prev")).toBeNull();
  expect(neighbourTab(TABS, "/classifica", "next")).toBeNull();
  expect(neighbourTab(TABS, "/classifica", "prev")).toBe("/calendario");
  expect(neighbourTab(TABS, "/fuori", "next")).toBeNull();
});

test("directionBetween: da che lato entra la scheda di destinazione", () => {
  expect(directionBetween(TABS, "/", "/classifica")).toBe("next");
  expect(directionBetween(TABS, "/classifica", "/")).toBe("prev");
  expect(directionBetween(TABS, "/", "/")).toBeNull();
  expect(directionBetween(TABS, "/", "/fuori")).toBeNull();
  expect(directionBetween(TABS, "/fuori", "/")).toBeNull();
});

test("isHorizontal: una scorsa verso il basso con sbandamento non è un cambio scheda", () => {
  expect(isHorizontal({ dx: -80, dy: 10 })).toBe(true);
  expect(isHorizontal({ dx: -80, dy: 70 })).toBe(false);
  expect(isHorizontal({ dx: 6, dy: 0 })).toBe(false);
});

test("swipeResult: sinistra = successiva, destra = precedente; corto o lento = niente", () => {
  expect(swipeResult({ dx: -90, dy: 5, ms: 400 })).toBe("next");
  expect(swipeResult({ dx: 90, dy: 5, ms: 400 })).toBe("prev");
  expect(swipeResult({ dx: -50, dy: 5, ms: 400 })).toBeNull(); // corto e lento
  expect(swipeResult({ dx: -50, dy: 5, ms: 80 })).toBe("next"); // corto ma veloce
  expect(swipeResult({ dx: -20, dy: 0, ms: 10 })).toBeNull(); // troppo corto anche se veloce
  expect(swipeResult({ dx: -120, dy: 100, ms: 300 })).toBeNull(); // storto
});

test("dragOffset: segue il dito con resistenza, e frena di più dove non c'è altra scheda", () => {
  expect(dragOffset(100, true)).toBeCloseTo(42);
  expect(dragOffset(1000, true)).toBe(90);
  expect(dragOffset(-1000, true)).toBe(-90);
  expect(dragOffset(1000, false)).toBe(28);
  expect(Math.abs(dragOffset(100, false))).toBeLessThan(Math.abs(dragOffset(100, true)));
});
