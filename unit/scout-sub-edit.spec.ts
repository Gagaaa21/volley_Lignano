import { expect, test } from "@playwright/test";
import {
  addPlayer,
  addRally,
  courtBefore,
  newScoutData,
  opponentPlayer,
  scoutReducer,
  setLineup,
  subEditProblem,
  substitute,
  updateSub,
  type LineupInput,
} from "@/lib/scout/actions";
import { deriveScout } from "@/lib/scout/derive";
import type { ScoutData, ScoutSide } from "@/lib/scout/types";

/**
 * Correggere un cambio già fatto (chi esce, chi entra) o toglierlo, anche con dei punti segnati dopo: il campo si ricalcola
 * da solo, e un cambio che dopo la correzione non si può più applicare resta segnato (non si perde in silenzio).
 */

const T0 = Date.UTC(2026, 9, 17, 9, 0, 0);
const MIN = 60_000;

function roster(): ScoutData {
  let data = newScoutData({ us: [], opp: [] }, { firstServer: "us" });
  for (let i = 1; i <= 9; i++) data = addPlayer(data, "us", { id: `u${i}`, name: `Atleta ${i}`, number: String(i), libero: false });
  data = addPlayer(data, "us", { id: "ul", name: "Libera", number: "20", libero: true });
  for (let n = 1; n <= 8; n++) data = addPlayer(data, "opp", opponentPlayer(String(n)));
  return data;
}

const OURS: LineupInput = { positions: ["u1", "u2", "u3", "u4", "u5", "u6"], libero: "ul", hosts: ["u3", "u6"] };
let seq = 0;
const id = () => `x${++seq}`;
const at = (data: ScoutData) => T0 + data.events.length * MIN;
const point = (data: ScoutData, winner: ScoutSide) => addRally(data, { actor: winner, how: "attack", player: null, victim: null }, at(data), id());
const started = () => setLineup(roster(), "us", OURS, T0, id());
const onCourt = (data: ScoutData) => deriveScout(data).court.us!.positions;

test.describe("correggere un cambio già fatto", () => {
  test("si cambia chi entra e chi esce, e il campo di adesso si ricalcola (anche con punti dopo)", () => {
    let data = started();
    data = substitute(data, "us", 2, "u7", at(data), "sub1"); // esce u2, entra u7
    data = point(data, "us");
    data = point(data, "opp");
    expect(onCourt(data)).toContain("u7");
    // Entrava u7: in realtà entrava u8.
    const changedIn = updateSub(data, "sub1", { player: "u8" });
    expect(onCourt(changedIn)).toContain("u8");
    expect(onCourt(changedIn)).not.toContain("u7");
    expect(onCourt(changedIn)).not.toContain("u2");
    // Usciva u4 (posizione 4) invece di u2.
    const changedOut = updateSub(data, "sub1", { position: 4 });
    expect(onCourt(changedOut)).toContain("u2");
    expect(onCourt(changedOut)).not.toContain("u4");
    expect(deriveScout(changedOut).current?.subs[0]).toMatchObject({ id: "sub1", position: 4, out: "u4", in: "u7" });
    // I punti non cambiano.
    expect(deriveScout(changedOut).current?.score).toEqual(deriveScout(data).current?.score);
  });

  test("i controlli sono quelli del campo di quel momento: già in campo, libero, posizione vuota, non in squadra", () => {
    let data = started();
    data = substitute(data, "us", 2, "u7", at(data), "sub1");
    data = point(data, "us");
    // u1 era in campo (posizione 1) al momento del cambio.
    expect(subEditProblem(data, "sub1", { player: "u1" })).toMatch(/già in campo/);
    expect(updateSub(data, "sub1", { player: "u1" })).toBe(data);
    expect(subEditProblem(data, "sub1", { player: "ul" })).toMatch(/libero/);
    expect(subEditProblem(data, "sub1", { player: "nessuna" })).toMatch(/squadra/);
    expect(subEditProblem(data, "non-c-e", { player: "u8" })).toMatch(/non c'è più/);
    // Quello che era in panchina allora va bene (u2, uscito proprio con questo cambio, no: era in campo).
    expect(subEditProblem(data, "sub1", { player: "u9" })).toBeNull();
    expect(courtBefore(data, "sub1", "us")?.positions).toEqual(["u1", "u2", "u3", "u4", "u5", "u6"]);
  });

  test("togliere un cambio a metà set riporta chi era in campo; un cambio dopo che non si può più applicare resta segnato", () => {
    let data = started();
    data = substitute(data, "us", 2, "u7", at(data), "sub1"); // u7 per u2
    data = point(data, "us");
    data = substitute(data, "us", 4, "u2", at(data), "sub2"); // rientra u2 al posto di u4 (u4 esce)
    data = point(data, "opp");
    expect(deriveScout(data).current?.subs.map((s) => s.id)).toEqual(["sub1", "sub2"]);
    expect(deriveScout(data).current?.skippedSubs).toEqual([]);

    // Tolto il primo cambio: u2 non è mai uscito, quindi il secondo (che lo faceva rientrare) non si può più applicare.
    const removed = scoutReducer(data, { type: "remove", id: "sub1" });
    const view = deriveScout(removed);
    expect(view.current?.subs).toEqual([]);
    expect(view.current?.skippedSubs).toMatchObject([{ id: "sub2", side: "us", position: 4, in: "u2" }]);
    expect(onCourt(removed)).toEqual(["u1", "u2", "u3", "u4", "u5", "u6"]);
    // Si può togliere anche quello, o correggerlo.
    expect(deriveScout(scoutReducer(removed, { type: "remove", id: "sub2" })).current?.skippedSubs).toEqual([]);
    expect(subEditProblem(removed, "sub2", { player: "u8" })).toBeNull();
    const fixed = scoutReducer(removed, { type: "updateSub", id: "sub2", patch: { player: "u8" } });
    expect(deriveScout(fixed).current?.skippedSubs).toEqual([]);
    expect(onCourt(fixed)).toContain("u8");
  });

  test("il reducer ignora una correzione non valida e lascia tutto com'è", () => {
    let data = started();
    data = substitute(data, "us", 2, "u7", at(data), "sub1");
    expect(scoutReducer(data, { type: "updateSub", id: "sub1", patch: { player: "u1" } })).toBe(data);
    // Stessa correzione di prima: nessun cambiamento (stessi eventi).
    expect(updateSub(data, "sub1", {}).events).toEqual(data.events);
  });

  test("anche per l'avversaria: il numero che entra si cambia", () => {
    let data = setLineup(started(), "opp", { positions: ["opp-1", "opp-2", "opp-3", "opp-4", "opp-5", "opp-6"], libero: null, hosts: [null, null] }, T0, id());
    data = substitute(data, "opp", 3, "opp-7", at(data), "sub1");
    const fixed = updateSub(data, "sub1", { player: "opp-8" });
    expect(deriveScout(fixed).court.opp?.positions).toContain("opp-8");
    expect(deriveScout(fixed).court.opp?.positions).not.toContain("opp-7");
  });
});
