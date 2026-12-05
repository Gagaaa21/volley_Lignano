import { expect, test } from "@playwright/test";
import { createEmptyStore, createMemoryRepo } from "@/lib/db/memory";
import { DEFAULT_SETTINGS, addPlayer, addRally, addTimeout, endSet, newScoutData, opponentPlayer, scoutReducer, setLineup, substitute, updateSettings } from "@/lib/scout/actions";
import { deriveScout } from "@/lib/scout/derive";
import { scoutDataSchema } from "@/lib/scout/schema";
import { inMatchWindow, latestPublicLive, toPublicScoutScore } from "@/lib/scout/publicScore";
import { publicLiveScoreSchema } from "@/lib/scout/publicSnapshot";
import { backupKey, parseBackup, sameScout, scoutContent } from "@/lib/scout/sync";
import type { ScoutData, ScoutHow } from "@/lib/scout/types";
import { LIVE_SCORE_TTL_MS, type MatchInput, type PublicLiveScore } from "@/lib/types";

/** Punteggio live dallo Scout: cosa esce sul sito, cosa non esce mai, e come si sceglie tra Scout e Live score. */

const T0 = Date.UTC(2026, 9, 17, 9, 0, 0);
const MATCH = { team: "u14u15" as const, category: "U15" as const, opponent: "Pol. Esempio" };

/** Uno scout con il punteggio live spento (di partenza è acceso): così le prove lo accendono quando serve. */
function base(): ScoutData {
  let data = newScoutData({ us: [], opp: [] }, { publicLive: false });
  data = addPlayer(data, "us", { id: "a1", name: "Giulia Bianchi", number: "4", libero: false });
  data = addPlayer(data, "opp", opponentPlayer("7"));
  return data;
}

/** `us` punti nostri e `opp` loro, nell'ordine: prima tutti i nostri, poi i loro. */
function play(data: ScoutData, us: number, opp: number, startAt = 0): ScoutData {
  let next = data;
  for (let i = 0; i < us; i++) next = addRally(next, { actor: "us", how: "attack", player: "a1" }, T0 + (startAt + i) * 1000, `u${startAt}-${i}`);
  for (let i = 0; i < opp; i++) next = addRally(next, { actor: "opp", how: "attack", player: null }, T0 + (startAt + us + i) * 1000, `o${startAt}-${i}`);
  return next;
}

const live = (data: ScoutData, updatedAt = "2026-10-17T09:30:00.000Z") =>
  toPublicScoutScore({ ...data, updatedAt }, MATCH);

test.describe("punteggio live dallo scout", () => {
  test("acceso di partenza in uno scout nuovo; spento non esce niente, anche con dei punti", () => {
    expect(newScoutData({ us: [], opp: [] }).settings.publicLive).toBe(true);
    expect(DEFAULT_SETTINGS.publicLive).toBe(true);
    expect(live(play(base(), 5, 3))).toBeNull();
  });

  test("esce solo intorno all'orario della partita: dal suo giorno a 6 ore dopo l'inizio (uno scout fatto dopo non è «in diretta»)", () => {
    const on = play(updateSettings(base(), { publicLive: true }), 5, 3);
    const match = { ...MATCH, matchDate: "2026-10-17T15:00" };
    const at = (iso: string) => toPublicScoutScore({ ...on, updatedAt: iso }, match);
    expect(at(new Date("2026-10-17T00:30").toISOString())).not.toBeNull(); // il mattino della partita
    expect(at(new Date("2026-10-17T16:00").toISOString())).not.toBeNull(); // in corso
    expect(at(new Date("2026-10-17T20:59").toISOString())).not.toBeNull(); // quasi 6 ore dopo
    expect(at(new Date("2026-10-17T21:01").toISOString())).toBeNull(); // oltre
    expect(at(new Date("2026-10-16T22:00").toISOString())).toBeNull(); // il giorno prima
    expect(at(new Date("2026-10-20T18:00").toISOString())).toBeNull(); // dal video, giorni dopo
    // Una partita appena dopo mezzanotte: si comincia 12 ore prima, la sera precedente.
    expect(inMatchWindow("2026-10-18T00:30", new Date("2026-10-17T13:00").toISOString())).toBe(true);
    expect(inMatchWindow("2026-10-18T00:30", new Date("2026-10-17T12:00").toISOString())).toBe(false);
    expect(inMatchWindow(undefined, "2026-10-20T18:00:00.000Z")).toBe(true); // senza data della partita: sempre
    expect(inMatchWindow("2026-10-17T15:00", "non è una data")).toBe(false);
  });

  test("acceso ma senza punti: partita «non iniziata» a 0–0, senza battuta né time-out", () => {
    const result = live(updateSettings(base(), { publicLive: true }));
    expect(result).toEqual({
      team: "u14u15",
      category: "U15",
      home: expect.objectContaining({ name: "Volley Lignano", score: 0, sets: 0 }),
      away: expect.objectContaining({ name: "Pol. Esempio", score: 0, sets: 0 }),
      serving: null,
      sets: [],
      timeouts: { home: 0, away: 0 },
      finished: false,
      notStarted: true,
      updatedAt: "2026-10-17T09:30:00.000Z",
    });
    // Appena c'è un punto la partita è cominciata e la marca non c'è più.
    expect(live(play(updateSettings(base(), { publicLive: true }), 1, 0))).not.toHaveProperty("notStarted");
  });

  test("spento, o chiuso a mano senza nemmeno un punto: niente", () => {
    expect(live(base())).toBeNull();
    // Acceso (di partenza) ma senza punti: la partita «non iniziata», per la grafica della diretta video.
    expect(live(newScoutData({ us: [], opp: [] }))).toMatchObject({ notStarted: true });
    expect(live({ ...updateSettings(base(), { publicLive: true }), finished: true })).toBeNull();
  });

  test("senza nome dell'avversaria anche la partita non iniziata scrive «Avversaria»", () => {
    const data = updateSettings(base(), { publicLive: true });
    expect(toPublicScoutScore({ ...data, updatedAt: "2026-10-17T09:30:00.000Z" }, { ...MATCH, opponent: " " })?.away.name).toBe("Avversaria");
  });

  test("acceso: squadre, punti del set, set vinti e chi batte", () => {
    const data = play(updateSettings(base(), { publicLive: true }), 5, 3);
    const result = live(data);
    expect(result).not.toBeNull();
    expect(result).toMatchObject({
      team: "u14u15",
      category: "U15",
      home: { name: "Volley Lignano", score: 5, sets: 0 },
      away: { name: "Pol. Esempio", score: 3, sets: 0 },
      sets: [],
      finished: false,
      updatedAt: "2026-10-17T09:30:00.000Z",
    });
    // L'ultimo punto è loro: battono loro.
    expect(result?.serving).toBe("away");
  });

  test("chi batte segue l'ultimo punto", () => {
    const data = play(updateSettings(base(), { publicLive: true }), 0, 2);
    expect(live(play(data, 1, 0, 10))?.serving).toBe("home");
  });

  test("con un set chiuso il punteggio riparte da zero e il set entra nello storico", () => {
    let data = play(updateSettings(base(), { publicLive: true }), 25, 20);
    data = endSet(data, "opp", T0 + 90_000, "end1");
    const result = live(data);
    expect(result?.sets).toEqual([{ home: 25, away: 20 }]);
    expect(result?.home).toMatchObject({ score: 0, sets: 1 });
    expect(result?.away).toMatchObject({ score: 0, sets: 0 });
    // Nel nuovo set batte chi è stato scelto a fine set.
    expect(result?.serving).toBe("away");
    expect(result?.finished).toBe(false);
  });

  test("il set in corso dice a quanti punti finisce e se è il tie-break (per «Ai vantaggi» e il cambio di campo); a partita finita no", () => {
    let data = updateSettings(base(), { publicLive: true, format: "bo3" });
    data = play(data, 3, 2);
    expect(live(data)?.setRules).toEqual({ target: 25, deciding: false });
    data = endSet(play(data, 22, 0, 10), "opp", T0 + 200_000, "e1");
    data = endSet(play(data, 0, 25, 300), "us", T0 + 400_000, "e2");
    data = play(data, 1, 0, 500);
    expect(live(data)?.setRules).toEqual({ target: 15, deciding: true });
    data = endSet(play(data, 14, 0, 600), "opp", T0 + 700_000, "e3");
    expect(live(data)?.finished).toBe(true);
    expect(live(data)).not.toHaveProperty("setRules");
  });

  test("a partita decisa: finita, set vinti, nessuno che batte", () => {
    let data = updateSettings(base(), { publicLive: true, format: "bo3" });
    for (let set = 1; set <= 2; set++) {
      data = play(data, 25, 10, set * 100);
      data = endSet(data, "us", T0 + set * 200_000, `end${set}`);
    }
    const result = live(data);
    expect(result?.finished).toBe(true);
    expect(result?.home.sets).toBe(2);
    expect(result?.away.sets).toBe(0);
    expect(result?.sets).toEqual([
      { home: 25, away: 10 },
      { home: 25, away: 10 },
    ]);
    expect(result?.serving).toBeNull();
  });

  test("partita chiusa a mano: l'ultimo set non chiuso entra comunque nel riepilogo", () => {
    const data = { ...play(updateSettings(base(), { publicLive: true }), 12, 9), finished: true };
    const result = live(data);
    expect(result?.finished).toBe(true);
    expect(result?.sets).toEqual([{ home: 12, away: 9 }]);
    expect(result?.serving).toBeNull();
  });

  test("senza nome dell'avversaria si scrive «Avversaria»", () => {
    const data = play(updateSettings(base(), { publicLive: true }), 1, 0);
    expect(toPublicScoutScore({ ...data, updatedAt: "2026-10-17T09:30:00.000Z" }, { ...MATCH, opponent: "  " })?.away.name).toBe("Avversaria");
  });

  test("senza formazione non esce niente che riguardi le giocatrici: solo i numeri di squadra", () => {
    const data = play(updateSettings(base(), { publicLive: true }), 8, 6);
    const json = JSON.stringify(live(data));
    expect(json).not.toContain("Giulia");
    expect(json).not.toContain("Bianchi");
    expect(json).not.toContain("a1");
    expect(json).not.toContain("roster");
    // Le ultime 6 sono loro: c'è anche la serie in corso.
    expect(Object.keys(live(data) ?? {}).sort()).toEqual(["away", "category", "finished", "home", "matchStats", "run", "serving", "setRules", "setStats", "sets", "team", "timeouts", "updatedAt"]);
  });
});

test.describe("punteggio live dallo scout: la grafica della diretta video", () => {
  const ROSTER = [
    { id: "p7", name: "Anna Rossi", number: "7", libero: false },
    { id: "p12", name: "Bea Bianchi", number: "12", libero: false },
    { id: "p3", name: "Carla Verdi", number: "3", libero: false },
    { id: "p9", name: "Dora Neri", number: "9", libero: false },
    { id: "p15", name: "Eva Galli", number: "15", libero: false },
    { id: "p4", name: "Fede Conti", number: "4", libero: false },
    { id: "p1", name: "Gaia Riva", number: "1", libero: true },
    { id: "p10", name: "Ilaria Costa", number: "10", libero: false },
  ];
  // Lo stesso giorno degli scout di prova (salvati il 17 ottobre): fuori dal giorno della partita non esce niente.
  const DATED = { ...MATCH, isHome: true, location: "Palazzetto di Lignano", matchDate: "2026-10-17T18:00", isFriendly: false };

  function withLineup(names = false): ScoutData {
    let data = newScoutData({ us: [], opp: [] }, { publicLive: true, publicNames: names });
    for (const player of ROSTER) data = addPlayer(data, "us", player);
    return setLineup(data, "us", { positions: ["p7", "p12", "p3", "p9", "p15", "p4"], libero: "p1", hosts: ["p3", "p4"] }, T0, "l1");
  }
  const json = (value: unknown) => JSON.stringify(value);

  test("prima del via: formazione con i soli numeri di maglia e i dati della partita; mai gli id né i nomi", () => {
    const result = toPublicScoutScore({ ...withLineup(), updatedAt: "2026-10-17T09:30:00.000Z" }, DATED);
    expect(result).toMatchObject({
      notStarted: true,
      lineup: { set: 1, positions: [{ number: "7" }, { number: "12" }, { number: "3" }, { number: "9" }, { number: "15" }, { number: "4" }], libero: { number: "1" } },
      info: { date: "2026-10-17T18:00", venue: "Palazzetto di Lignano", home: true, friendly: false },
    });
    expect(json(result)).not.toMatch(/Rossi|Anna|"p7"|"p1"/);
    // Senza data della partita (le prove, i dati di prima) non c'è la presentazione.
    expect(toPublicScoutScore({ ...withLineup(), updatedAt: "2026-10-17T09:30:00.000Z" }, MATCH)).not.toHaveProperty("info");
  });

  test("con i nomi accesi dallo staff, accanto al numero c'è anche il nome", () => {
    const result = toPublicScoutScore({ ...withLineup(true), updatedAt: "2026-10-17T09:30:00.000Z" }, DATED);
    expect(result?.lineup?.positions[0]).toEqual({ number: "7", name: "Anna Rossi" });
    expect(result?.lineup?.libero).toEqual({ number: "1", name: "Gaia Riva" });
  });

  test("i cambi del set in corso: chi entra e chi esce, con il punteggio; i nomi solo se accesi", () => {
    for (const names of [false, true]) {
      let data = withLineup(names);
      data = addRally(data, { actor: "us", how: "attack", player: "p7" }, T0 + 1000, "r1");
      data = substitute(data, "us", 2, "p10", T0 + 2000, "s1");
      const result = live(data);
      expect(result?.subs).toEqual([
        { id: "s1", in: names ? { number: "10", name: "Ilaria Costa" } : { number: "10" }, out: names ? { number: "12", name: "Bea Bianchi" } : { number: "12" }, score: { home: 1, away: 0 } },
      ]);
      // A set cominciato la formazione è quella di partenza (il cambio non la tocca).
      expect(result?.lineup?.positions[1]).toMatchObject({ number: "12" });
    }
  });

  test("numeri del set in corso e della partita, e la serie di punti dalla quarta di fila", () => {
    let data = withLineup();
    data = play(data, 3, 0);
    expect(live(data)).not.toHaveProperty("run");
    data = play(data, 1, 2, 10);
    expect(live(data)).not.toHaveProperty("run");
    data = play(data, 4, 0, 20);
    const result = live(data)!;
    expect(result.run).toEqual({ side: "home", points: 4 });
    const sum = (t: { attack: number; block: number; ace: number; gifts: number }) => t.attack + t.block + t.ace + t.gifts;
    expect(sum(result.setStats!.home)).toBe(result.home.score);
    expect(sum(result.setStats!.away)).toBe(result.away.score);
    expect(result.matchStats).toEqual(result.setStats);
  });

  test("a un set nuovo la formazione compare solo quando lo staff conferma con quale si ricomincia", () => {
    let data = play(withLineup(), 25, 20);
    data = endSet(data, "opp", T0 + 100_000, "e1");
    expect(live(data)).not.toHaveProperty("lineup");
    expect(live(data)?.matchStats?.home.attack).toBe(25);
    data = setLineup(data, "us", { positions: ["p4", "p7", "p12", "p3", "p9", "p15"], libero: "p1", hosts: ["p3", "p4"] }, T0 + 110_000, "l2");
    expect(live(data)?.lineup).toMatchObject({ set: 2, positions: [{ number: "4" }, { number: "7" }, { number: "12" }, { number: "3" }, { number: "9" }, { number: "15" }] });
  });

  /**
   * Ordine del proprietario: nella grafica della diretta non compaiono MAI le statistiche di una singola atleta. La grafica
   * mostra solo quello che riceve qui, quindi si controllano i dati pubblici in ogni momento della partita: delle nostre
   * solo numero di maglia (e nome, se acceso) in formazione e cambi; i numeri (attacchi, muri, ace, errori, serie, time-out)
   * solo di squadra. Un campo nuovo va aggiunto a TOP_LEVEL di proposito, sapendo questa regola.
   */
  test("mai le statistiche di una singola atleta, neanche con i nomi accesi: solo totali di squadra", () => {
    const TOP_LEVEL = [
      "away", "awayLineup", "category", "finished", "home", "info", "lineup", "matchStats", "notStarted", "point", "pregame", "recap",
      "run", "serving", "setRules", "setStats", "sets", "subs", "team", "timeouts", "updatedAt", "warmupAt",
    ];
    const TEAM_COUNTS = ["ace", "attack", "block", "gifts", "run", "timeouts"];
    const PLAYER = ["name", "number"];

    function check(result: PublicLiveScore | null, moment: string) {
      expect(result, moment).not.toBeNull();
      const value = result!;
      expect(Object.keys(value).filter((key) => !TOP_LEVEL.includes(key)), moment).toEqual([]);
      // Nessun riferimento alle giocatrici (id) e nessuna voce con i numeri di una sola.
      expect(json(value), moment).not.toMatch(/"p\d+"/);
      const walk = (node: unknown, path: string) => {
        if (Array.isArray(node)) return node.forEach((item, i) => walk(item, `${path}[${i}]`));
        if (!node || typeof node !== "object") return;
        if ("number" in node) expect(Object.keys(node).filter((key) => !PLAYER.includes(key)), `${moment} ${path}`).toEqual([]);
        for (const [key, child] of Object.entries(node)) walk(child, `${path}.${key}`);
      };
      walk(value, "live");
      for (const stats of [value.setStats, value.matchStats, value.recap]) {
        if (!stats) continue;
        expect(Object.keys(stats.home).sort(), moment).toEqual(TEAM_COUNTS);
        expect(Object.keys(stats.away).sort(), moment).toEqual(TEAM_COUNTS);
      }
      if (value.recap) expect(Object.keys(value.recap).sort(), moment).toEqual(["away", "home", "minutes", "n"]);
    }

    // Una sola giocatrice fa quasi tutto (attacchi, ace, muri), altre sbagliano: nei dati pubblici devono restare i totali.
    let data = withLineup(true);
    check(toPublicScoutScore({ ...data, updatedAt: "2026-10-17T09:30:00.000Z" }, DATED), "prima del via");
    let at = T0;
    const rally = (actor: "us" | "opp", how: ScoutHow, player: string | null) => {
      at += 1000;
      data = addRally(data, { actor, how, player }, at, `r${at}`);
    };
    for (let i = 0; i < 6; i++) rally("us", "attack", "p7");
    for (let i = 0; i < 3; i++) rally("us", "ace", "p12");
    rally("us", "block", "p3");
    rally("us", "serveError", "p9");
    rally("opp", "receptionError", null);
    data = substitute(data, "us", 2, "p10", (at += 1000), "s1");
    for (let i = 0; i < 5; i++) rally("us", "attack", "p7");
    const midSet = live(data)!;
    check(midSet, "set in corso");
    expect(midSet.setStats?.home).toMatchObject({ attack: 11, ace: 3, block: 1, gifts: 1 });

    data = play(data, 9, 0, 200);
    data = endSet(data, "opp", T0 + 400_000, "e1");
    check(live(data), "set chiuso");
    data = setLineup(data, "us", { positions: ["p4", "p7", "p12", "p3", "p9", "p15"], libero: "p1", hosts: ["p3", "p4"] }, T0 + 410_000, "l2");
    at = T0 + 420_000;
    for (let i = 0; i < 4; i++) rally("us", "attack", "p7");
    check(live(data), "secondo set");
    check(live({ ...data, finished: true }), "partita chiusa");
  });

  test("anche un campo in più arrivato per sbaglio nella copia pubblica viene lasciato fuori quando si legge", () => {
    const result = live(withLineup(true))!;
    const tampered = {
      ...result,
      lineup: { ...result.lineup!, positions: result.lineup!.positions.map((player) => (player ? { ...player, points: 9, aces: 2 } : null)) },
      topScorer: { number: "7", points: 9 },
    };
    expect(json(publicLiveScoreSchema.parse(tampered))).not.toMatch(/points|aces|topScorer/);
  });
});

test.describe("time-out dallo scout", () => {
  const on = () => updateSettings(base(), { publicLive: true });
  const timeout = (data: ScoutData, side: "us" | "opp", n: number) => addTimeout(data, side, T0 + 500_000 + n * 1000, `to-${side}-${n}`);

  test("senza time-out sul sito risultano zero per tutte e due", () => {
    expect(live(play(on(), 5, 3))?.timeouts).toEqual({ home: 0, away: 0 });
  });

  test("ognuna ne ha due per set: il terzo non si aggiunge", () => {
    let data = play(on(), 5, 3);
    data = timeout(data, "us", 1);
    expect(live(data)?.timeouts).toEqual({ home: 1, away: 0 });
    data = timeout(timeout(data, "opp", 2), "us", 3);
    expect(live(data)?.timeouts).toEqual({ home: 2, away: 1 });
    // Il terzo di noi: stessi dati, niente di nuovo.
    const third = timeout(data, "us", 4);
    expect(third).toBe(data);
    expect(live(third)?.timeouts).toEqual({ home: 2, away: 1 });
    expect(deriveScout(data).current?.timeouts.map((t) => [t.side, t.score])).toEqual([
      ["us", { us: 5, opp: 3 }],
      ["opp", { us: 5, opp: 3 }],
      ["us", { us: 5, opp: 3 }],
    ]);
  });

  test("a ogni set si ricomincia da zero, e il time-out resta nel set in cui è stato chiesto", () => {
    let data = timeout(timeout(play(on(), 25, 20), "us", 1), "opp", 2);
    expect(live(data)?.timeouts).toEqual({ home: 1, away: 1 });
    data = endSet(data, "opp", T0 + 900_000, "end1");
    expect(live(data)?.timeouts).toEqual({ home: 0, away: 0 });
    const view = deriveScout(data);
    expect(view.sets[0].timeouts).toHaveLength(2);
    expect(view.sets[1].timeouts).toHaveLength(0);
    // Nel secondo set ne hanno di nuovo due ciascuna.
    data = timeout(timeout(timeout(data, "us", 3), "us", 4), "us", 5);
    expect(live(data)?.timeouts).toEqual({ home: 2, away: 0 });
  });

  test("a partita finita non si mostrano più", () => {
    const data = { ...timeout(play(on(), 12, 9), "us", 1), finished: true };
    expect(live(data)?.timeouts).toEqual({ home: 0, away: 0 });
  });

  test("l'annulla toglie l'ultimo time-out e il Registro ne toglie uno qualsiasi", () => {
    let data = timeout(timeout(play(on(), 5, 3), "us", 1), "opp", 2);
    data = scoutReducer(data, { type: "undo" });
    expect(live(data)?.timeouts).toEqual({ home: 1, away: 0 });
    data = scoutReducer(data, { type: "remove", id: "to-us-1" });
    expect(live(data)?.timeouts).toEqual({ home: 0, away: 0 });
    // Tolto, se ne può chiedere un altro.
    expect(live(timeout(data, "us", 9))?.timeouts).toEqual({ home: 1, away: 0 });
  });

  test("a partita decisa o chiusa non se ne aggiungono", () => {
    const closed = { ...play(on(), 12, 9), finished: true };
    expect(timeout(closed, "us", 1)).toBe(closed);
    let decided = updateSettings(base(), { publicLive: true, format: "bo3" });
    for (let set = 1; set <= 2; set++) decided = endSet(play(decided, 25, 10, set * 100), "us", T0 + set * 200_000, `end${set}`);
    expect(timeout(decided, "opp", 1)).toBe(decided);
  });

  test("un time-out in più nei dati (scritti a mano o vecchi) non conta e lo scout si legge lo stesso", () => {
    const data = play(on(), 5, 3);
    const extra = { ...data, events: [...data.events, ...[1, 2, 3].map((n) => ({ type: "timeout" as const, id: `x${n}`, at: T0 + 700_000 + n, side: "us" as const }))] };
    expect(scoutDataSchema.safeParse({ ...extra, finished: false }).success).toBe(true);
    expect(live(extra)?.timeouts).toEqual({ home: 2, away: 0 });
    // Un evento di tipo sconosciuto invece si rifiuta.
    const strange = { ...data, events: [...data.events, { type: "boh", id: "y", at: 1 }] };
    expect(scoutDataSchema.safeParse(strange).success).toBe(false);
  });

  test("un time-out non cambia punteggio, battuta e chi serve", () => {
    const data = play(on(), 5, 3);
    const withTimeout = timeout(data, "opp", 1);
    expect(live(withTimeout)).toMatchObject({ home: { score: 5 }, away: { score: 3 }, serving: "away", sets: [], finished: false });
    expect(deriveScout(withTimeout).rallies).toHaveLength(8);
  });
});

test.describe("punteggio live: Scout o Live score", () => {
  const score = (updatedAt: string, label: string): PublicLiveScore => ({
    team: "u14u15",
    category: null,
    home: { name: label, color: "#000", score: 1, sets: 0 },
    away: { name: "X", color: "#fff", score: 0, sets: 0 },
    serving: null,
    sets: [],
    timeouts: { home: 0, away: 0 },
    finished: false,
    updatedAt,
  });

  test("vale quello aggiornato per ultimo", () => {
    const old = score("2026-10-17T09:00:00.000Z", "vecchio");
    const recent = score("2026-10-17T09:05:00.000Z", "recente");
    expect(latestPublicLive(old, recent)?.home.name).toBe("recente");
    expect(latestPublicLive(recent, old)?.home.name).toBe("recente");
  });

  test("una partita non ancora iniziata (0–0) non ne copre mai una in corso, anche se è più recente", () => {
    const running = score("2026-10-17T09:00:00.000Z", "in corso");
    const waiting = { ...score("2026-10-17T09:30:00.000Z", "in attesa"), notStarted: true as const };
    expect(latestPublicLive(running, waiting)?.home.name).toBe("in corso");
    expect(latestPublicLive(waiting, running)?.home.name).toBe("in corso");
    // Da sola, invece, vale.
    expect(latestPublicLive(waiting, null)).toBe(waiting);
    expect(latestPublicLive(null, waiting)).toBe(waiting);
    // Due non iniziate: l'ultima.
    const earlier = { ...waiting, updatedAt: "2026-10-17T09:10:00.000Z", home: { ...waiting.home, name: "prima" } };
    expect(latestPublicLive(earlier, waiting)?.home.name).toBe("in attesa");
  });

  test("se ce n'è uno solo vale quello, se non ce n'è nessuno niente", () => {
    const only = score("2026-10-17T09:00:00.000Z", "solo");
    expect(latestPublicLive(only, null)).toBe(only);
    expect(latestPublicLive(null, only)).toBe(only);
    expect(latestPublicLive(null, null)).toBeNull();
  });
});

test.describe("punteggio live: salvataggio", () => {
  test("uno scout salvato prima di questa funzione vale «spento»", () => {
    const old = { settings: { format: "bo5", setPoints: 25, lastSetPoints: 15, firstServer: "us" }, roster: { us: [], opp: [] }, events: [], finished: false };
    const parsed = scoutDataSchema.parse(old);
    expect(parsed.settings.publicLive).toBe(false);
    expect(scoutContent(old as unknown as ScoutData).settings.publicLive).toBe(false);
  });

  test("lo schema accetta e conserva il valore acceso", () => {
    const data = updateSettings(base(), { publicLive: true });
    expect(scoutDataSchema.parse(data).settings.publicLive).toBe(true);
  });

  test("accenderlo cambia il contenuto: il salvataggio parte", () => {
    const off = base();
    const on = updateSettings(off, { publicLive: true });
    expect(sameScout(off, on)).toBe(false);
    expect(sameScout(on, updateSettings(base(), { publicLive: true }))).toBe(true);
  });

  test("una copia nel telefono fatta prima di questa funzione si legge ancora", () => {
    const raw = JSON.stringify({
      data: { settings: { format: "bo5", setPoints: 25, lastSetPoints: 15, firstServer: "us" }, roster: { us: [], opp: [] }, events: [], finished: false },
      baseVersion: 2,
      dirty: true,
      savedAt: 1,
    });
    expect(backupKey("m1")).toBe("volley-scout-m1");
    expect(parseBackup(raw)?.data.settings.publicLive).toBe(false);
  });
});

test.describe("punteggio live: archivio in memoria", () => {
  const matchInput = (opponent: string): MatchInput => ({
    team: "u14u15",
    category: "U15",
    opponent,
    matchDate: "2026-10-17T15:00:00",
    location: "Palestra",
    isHome: true,
    isFriendly: false,
    isTournament: false,
    meetingTime: null,
    meetingLocation: null,
    notes: null,
    calledUpAthleteIds: [],
    setScores: null,
    resultSetsWon: null,
    resultSetsLost: null,
    tournamentGames: null,
  });

  test("restituisce solo lo scout con il live acceso e salvato da poco", async () => {
    const repo = createMemoryRepo(createEmptyStore());
    const a = await repo.createMatch(matchInput("Prima"), null);
    const b = await repo.createMatch(matchInput("Seconda"), null);
    const c = await repo.createMatch(matchInput("Terza"), null);
    expect(await repo.getPublicLiveScout()).toBeNull();

    // Spento: niente.
    await repo.saveMatchScout(a.id, play(base(), 3, 1), null, null);
    expect(await repo.getPublicLiveScout()).toBeNull();

    // Acceso: esce, con la sua partita.
    await repo.saveMatchScout(b.id, play(updateSettings(base(), { publicLive: true }), 3, 1), null, null);
    const found = await repo.getPublicLiveScout();
    expect(found?.match.opponent).toBe("Seconda");
    expect(found?.scout.settings.publicLive).toBe(true);

    // Due accesi: l'ultimo salvato.
    await new Promise((resolve) => setTimeout(resolve, 5));
    await repo.saveMatchScout(c.id, play(updateSettings(base(), { publicLive: true }), 1, 1), null, null);
    expect((await repo.getPublicLiveScout())?.match.opponent).toBe("Terza");

    // Spegnerlo: torna l'altro.
    const current = await repo.getMatchScout(c.id);
    await repo.saveMatchScout(c.id, updateSettings(base(), { publicLive: false }), null, current?.version ?? null);
    expect((await repo.getPublicLiveScout())?.match.opponent).toBe("Seconda");
  });

  test("uno scout fermo da più di tre ore non conta", async () => {
    const store = createEmptyStore();
    const repo = createMemoryRepo(store);
    const match = await repo.createMatch(matchInput("Vecchia"), null);
    await repo.saveMatchScout(match.id, play(updateSettings(base(), { publicLive: true }), 3, 1), null, null);
    expect(await repo.getPublicLiveScout()).not.toBeNull();
    store.matchScouts[0].updatedAt = new Date(Date.now() - LIVE_SCORE_TTL_MS - 60_000).toISOString();
    expect(await repo.getPublicLiveScout()).toBeNull();
  });

  test("cancellare la partita toglie anche il punteggio live", async () => {
    const repo = createMemoryRepo(createEmptyStore());
    const match = await repo.createMatch(matchInput("Da cancellare"), null);
    await repo.saveMatchScout(match.id, play(updateSettings(base(), { publicLive: true }), 3, 1), null, null);
    await repo.deleteMatch(match.id);
    expect(await repo.getPublicLiveScout()).toBeNull();
  });
});

test.describe("punteggio live: set point e match point", () => {
  const on = (settings: Partial<ScoutData["settings"]> = {}) => updateSettings(base(), { publicLive: true, ...settings });
  /** Un set già chiuso: `us` punti nostri contro `opp`, poi la chiusura con chi batte dopo. */
  const closedSet = (data: ScoutData, us: number, opp: number, startAt: number, id: string) =>
    endSet(play(data, us, opp, startAt), "us", T0 + (startAt + us + opp + 5) * 1000, id);

  test("lontano dal limite non c'è niente da segnalare e la chiave non compare nemmeno", () => {
    const result = live(play(on(), 10, 8));
    expect(result).not.toBeNull();
    expect(result).not.toHaveProperty("point");
    expect(live(play(on(), 24, 24))).not.toHaveProperty("point");
  });

  test("a un punto dalla fine del set: set point di chi lo ha in mano, anche ai vantaggi", () => {
    expect(live(play(on(), 24, 23))?.point).toEqual({ side: "home", kind: "set" });
    expect(live(play(on(), 23, 24))?.point).toEqual({ side: "away", kind: "set" });
    expect(live(play(on(), 26, 25))?.point).toEqual({ side: "home", kind: "set" });
  });

  test("a set già vinto, in attesa di chiuderlo, non c'è più un punto da segnalare", () => {
    expect(live(play(on(), 25, 20))).not.toHaveProperty("point");
  });

  test("match point: l'ultimo set che serve per vincere, in base alla formula", () => {
    // 2 set su 3, avanti 1-0: il set point del 2° set è anche match point.
    const bo3 = closedSet(on({ format: "bo3" }), 25, 20, 0, "end1");
    expect(live(play(bo3, 24, 20, 100))?.point).toEqual({ side: "home", kind: "match" });
    // Chi è sotto 0-1 e sta per chiudere il 2° set pareggia i conti: solo set point.
    expect(live(play(bo3, 20, 24, 100))?.point).toEqual({ side: "away", kind: "set" });
    // 3 set su 5, avanti 1-0: servono ancora due set.
    const bo5 = closedSet(on({ format: "bo5" }), 25, 20, 0, "end1");
    expect(live(play(bo5, 24, 20, 100))?.point).toEqual({ side: "home", kind: "set" });
  });

  test("set decisivo: si gioca a 15 e chi ha il punto in mano ha anche il match point", () => {
    let data = closedSet(on({ format: "bo3" }), 25, 20, 0, "end1");
    data = closedSet(data, 20, 25, 100, "end2");
    expect(live(play(data, 14, 13, 200))?.point).toEqual({ side: "home", kind: "match" });
    expect(live(play(data, 13, 14, 200))?.point).toEqual({ side: "away", kind: "match" });
    expect(live(play(data, 14, 14, 200))).not.toHaveProperty("point");
  });

  test("con 3 set obbligatori la partita non finisce prima: solo set point; a partita finita niente", () => {
    // Avanti 1-0 e poi 2-0: vincere il set non decide mai la partita, che si gioca tutta (il 3° set è a 15).
    const one = closedSet(on({ format: "fixed3" }), 25, 20, 0, "end1");
    expect(live(play(one, 24, 20, 100))?.point).toEqual({ side: "home", kind: "set" });
    const two = closedSet(one, 25, 20, 100, "end2");
    expect(live(play(two, 14, 10, 200))?.point).toEqual({ side: "home", kind: "set" });
    expect(live(play(two, 10, 8, 200))).not.toHaveProperty("point");
    // Due set su tre vinti e partita decisa (formula 2 su 3): finita, nessun punto in mano.
    const done = closedSet(closedSet(on({ format: "bo3" }), 25, 20, 0, "end1"), 25, 20, 100, "end2");
    expect(live(done)?.finished).toBe(true);
    expect(live(done)).not.toHaveProperty("point");
  });
});

test.describe("formazione dell'avversaria nella diretta (solo numeri)", () => {
  const ROSTER_US = [
    { id: "p7", name: "Anna Rossi", number: "7", libero: false },
    { id: "p12", name: "Bea Bianchi", number: "12", libero: false },
    { id: "p3", name: "Carla Verdi", number: "3", libero: false },
    { id: "p9", name: "Dora Neri", number: "9", libero: false },
    { id: "p15", name: "Eva Galli", number: "15", libero: false },
    { id: "p4", name: "Fede Conti", number: "4", libero: false },
    { id: "p1", name: "Gaia Riva", number: "1", libero: true },
  ];
  const DATED = { ...MATCH, isHome: true, location: "Palazzetto di Lignano", matchDate: "2026-10-17T18:00", isFriendly: false };
  const OPP_NUMBERS = ["5", "11", "2", "8", "14", "6", "3"];

  function prepared(names: boolean, opponent: boolean): ScoutData {
    let data = newScoutData({ us: [], opp: [] }, { publicLive: true, publicNames: names });
    for (const player of ROSTER_US) data = addPlayer(data, "us", player);
    data = setLineup(data, "us", { positions: ["p7", "p12", "p3", "p9", "p15", "p4"], libero: "p1", hosts: ["p3", "p4"] }, T0, "l1");
    if (opponent) {
      for (const number of OPP_NUMBERS) data = addPlayer(data, "opp", opponentPlayer(number));
      data = setLineup(data, "opp", { positions: ["opp-5", "opp-11", "opp-2", "opp-8", "opp-14", "opp-6"], libero: "opp-3", hosts: [null, null] }, T0 + 1, "l2");
    }
    return data;
  }
  const at = (data: ScoutData) => toPublicScoutScore({ ...data, updatedAt: "2026-10-17T09:30:00.000Z" }, DATED);

  test("se lo Scout ha i numeri dell'avversaria, la formazione esce con i soli numeri, anche con i nomi accesi per noi", () => {
    const result = at(prepared(true, true));
    expect(result?.awayLineup).toEqual({
      set: 1,
      positions: [{ number: "5" }, { number: "11" }, { number: "2" }, { number: "8" }, { number: "14" }, { number: "6" }],
      libero: { number: "3" },
    });
    // Nostri nomi sì (acceso), loro mai: né il «n. 5» del referto né un id.
    expect(result?.lineup?.positions[0]).toEqual({ number: "7", name: "Anna Rossi" });
    expect(JSON.stringify(result?.awayLineup)).not.toMatch(/name|n\. |opp-/);
  });

  test("senza i loro numeri, o senza la loro formazione, non esce niente per l'avversaria", () => {
    expect(at(prepared(false, false))).not.toHaveProperty("awayLineup");
    // Numeri in rosa ma nessuna formazione scritta: la loro formazione non si inventa.
    let data = newScoutData({ us: [], opp: [] }, { publicLive: true });
    for (const player of ROSTER_US) data = addPlayer(data, "us", player);
    data = setLineup(data, "us", { positions: ["p7", "p12", "p3", "p9", "p15", "p4"], libero: "p1", hosts: ["p3", "p4"] }, T0, "l1");
    for (const number of OPP_NUMBERS) data = addPlayer(data, "opp", opponentPlayer(number));
    expect(at(data)).not.toHaveProperty("awayLineup");
  });

  test("la copia pubblica toglie un nome arrivato per sbaglio nella formazione avversaria", () => {
    const result = at(prepared(false, true))!;
    const tampered = { ...result, awayLineup: { ...result.awayLineup!, positions: result.awayLineup!.positions.map((p) => (p ? { ...p, name: "Zoe Rossi" } : null)) } };
    expect(JSON.stringify(publicLiveScoreSchema.parse(tampered))).not.toMatch(/Zoe/);
  });
});
