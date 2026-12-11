"use server";

import { isU1213, listTrainingAthletes } from "@/lib/trainingAthletes";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { updateTag } from "next/cache";
import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { z } from "zod";
import { getActiveRepo } from "@/lib/db";
import { expandTrainings } from "@/lib/calendar";
import { canUseTeam, requireTeam, requirePermission } from "@/lib/auth/guard";
import { notifyCalendarChange, notifyStaffChange } from "@/lib/push";
import { formatDateLong, formatDateShort, formatWeekdays } from "@/lib/format";
import { PUBLIC_CALENDAR_TAG } from "@/lib/publicCalendarData";
import { todayIso } from "@/lib/today";
import { DEFAULT_TRAINING_COLOR, TRAINING_COLORS, type TrainingRule, type TrainingRuleInput } from "@/lib/types";

/** Campi modificabili di una regola già esistente, per costruire un
 * TrainingRuleInput di partenza da passare a updateTraining() quando si
 * cambia un solo campo (es. excludedDates) senza passare dal form
 * principale, che invece li ricostruisce tutti da zero. */
function trainingToInput(training: TrainingRule): TrainingRuleInput {
  return {
    title: training.title,
    location: training.location,
    repeat: training.repeat,
    weekdays: training.weekdays,
    startTime: training.startTime,
    endTime: training.endTime,
    startDate: training.startDate,
    endDate: training.endDate,
    notes: training.notes,
    isActive: training.isActive,
    team: training.team,
    isTournament: training.isTournament,
    color: training.color,
    excludedDates: training.excludedDates,
    ageGroup: training.ageGroup,
    convokedAthleteIds: training.convokedAthleteIds,
  };
}

const schema = z
  .object({
    title: z.string().min(1, "Inserisci un titolo."),
    location: z.string().min(1, "Inserisci il luogo."),
    repeat: z.enum(["weekly", "once"]),
    weekdays: z.array(z.number().int().min(0).max(6)),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Orario di inizio non valido."),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Orario di fine non valido."),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data non valida."),
    endDate: z
      .union([z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.literal("")])
      .optional(),
    notes: z.string().optional(),
    isActive: z.boolean(),
    team: z.enum(["u14u15", "minivolley"]),
    ageGroup: z.enum(["u14u15", "u1213"]),
    isTournament: z.boolean(),
    color: z.enum(TRAINING_COLORS),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "L'orario di fine deve essere successivo a quello di inizio.",
    path: ["endTime"],
  })
  .refine((data) => !data.endDate || data.endDate >= data.startDate, {
    message: "La data di fine deve essere successiva alla data di inizio.",
    path: ["endDate"],
  })
  .refine((data) => data.repeat !== "weekly" || data.weekdays.length > 0, {
    message: "Seleziona almeno un giorno della settimana.",
    path: ["weekdays"],
  });

/** Valori grezzi così come inseriti, riportati indietro insieme a un errore
 * (di validazione o di salvataggio) perché il form non li svuoti mai: senza
 * questo, un problema di rete/Supabase intermittente (più probabile quando
 * il sito è sotto carico) farebbe perdere tutto quello che si era digitato. */
export interface TrainingFormValues {
  title: string;
  location: string;
  repeat: string;
  weekdays: number[];
  startTime: string;
  endTime: string;
  startDate: string;
  endDate: string;
  notes: string;
  isActive: boolean;
  isTournament: boolean;
  color: string;
  ageGroup: string;
  convokedAthleteIds: string[];
  /** Rimesso com'era se si torna al modulo per un errore (non deve riaccendersi da solo). */
  notify: boolean;
}

export interface TrainingFormState {
  error?: string;
  values?: TrainingFormValues;
}

function readRawValues(formData: FormData): TrainingFormValues {
  return {
    title: formData.get("title")?.toString() ?? "",
    location: formData.get("location")?.toString() ?? "",
    repeat: formData.get("repeat")?.toString() === "once" ? "once" : "weekly",
    weekdays: formData.getAll("weekdays").map((v) => Number(v)),
    startTime: formData.get("startTime")?.toString() ?? "",
    endTime: formData.get("endTime")?.toString() ?? "",
    startDate: formData.get("startDate")?.toString() ?? "",
    endDate: formData.get("endDate")?.toString() ?? "",
    notes: formData.get("notes")?.toString() ?? "",
    isActive: formData.get("isActive") === "on",
    isTournament: formData.get("isTournament") === "on",
    color: formData.get("color")?.toString() ?? DEFAULT_TRAINING_COLOR,
    ageGroup: formData.get("ageGroup")?.toString() === "u1213" ? "u1213" : "u14u15",
    convokedAthleteIds: formData.getAll("convokedAthleteIds").map(String),
    notify: formData.get("notify") === "on",
  };
}

function parseTrainingForm(formData: FormData) {
  return schema.safeParse({
    title: formData.get("title")?.toString().trim() || "Allenamento",
    location: formData.get("location")?.toString().trim() ?? "",
    repeat: formData.get("repeat")?.toString() === "once" ? "once" : "weekly",
    weekdays: formData.getAll("weekdays").map((v) => Number(v)),
    startTime: formData.get("startTime")?.toString() ?? "",
    endTime: formData.get("endTime")?.toString() ?? "",
    startDate: formData.get("startDate")?.toString() ?? "",
    endDate: formData.get("endDate")?.toString() ?? "",
    notes: formData.get("notes")?.toString().trim() || undefined,
    isActive: formData.get("isActive") === "on",
    team: formData.get("team")?.toString() === "minivolley" ? "minivolley" : "u14u15",
    // La categoria U12/13 esiste solo nel calendario U14/U15; il Minivolley resta com'è.
    ageGroup:
      formData.get("team")?.toString() !== "minivolley" && formData.get("ageGroup")?.toString() === "u1213"
        ? "u1213"
        : "u14u15",
    isTournament: formData.get("isTournament") === "on",
    color: formData.get("color")?.toString() ?? DEFAULT_TRAINING_COLOR,
  });
}

export async function saveTrainingAction(
  _prevState: TrainingFormState,
  formData: FormData,
): Promise<TrainingFormState> {
  const session = await requirePermission("allenamenti", "view");
  const values = readRawValues(formData);
  const parsed = parseTrainingForm(formData);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dati non validi.", values };
  }

  const id = formData.get("id")?.toString();
  const notify = formData.get("notify") === "on";
  // Crea o modifica: il permesso giusto si sceglie dopo aver letto l'input e PRIMA di qualunque scrittura; un avviso richiesto senza «Notificare» si rifiuta.
  await requirePermission("allenamenti", id ? "update" : "create");
  if (notify) await requirePermission("allenamenti", "notify");
  // Un torneo è per natura un evento singolo: forza "once" anche se il
  // checkbox è stato spuntato senza passare dai radio Settimanale/Singolo
  // giorno (es. submit rapido), qualunque cosa sia arrivata dal client.
  const isOnce = parsed.data.repeat === "once" || parsed.data.isTournament;

  // Un errore qui (es. Supabase lento/irraggiungibile) non deve far perdere
  // quanto digitato: si torna al form con i valori originali invece di
  // lasciar risalire l'eccezione (che smonterebbe il form senza un
  // error.tsx dedicato).
  try {
    const repo = await getActiveRepo();
    // Le date saltate (vedi skipTrainingOccurrenceAction) non passano da
    // questo form: vanno preservate esplicitamente in modifica, altrimenti
    // ogni salvataggio del form principale le azzererebbe silenziosamente.
    const existing = id ? await repo.getTraining(id) : null;
    // Un allenamento si crea e si cambia solo sulle squadre di chi lo fa (e una regola non passa a un'altra squadra di nascosto).
    if ((existing && !(await canUseTeam(session, existing.team))) || !(await canUseTeam(session, parsed.data.team))) {
      return { error: "Non puoi gestire gli allenamenti di questa squadra.", values };
    }

    // Convocate: solo per gli allenamenti U12/13, e solo atlete U12/13 che esistono davvero (un id vecchio o inventato si scarta). U14/U15: nessuna convocazione, contano tutte le atlete della squadra.
    const ageGroup = parsed.data.ageGroup;
    const asked = new Set(formData.getAll("convokedAthleteIds").map(String));
    const convokedAthleteIds =
      ageGroup !== "u1213" || asked.size === 0
        ? []
        : (await listTrainingAthletes(repo, parsed.data.team))
            .filter((a) => isU1213(a) && asked.has(a.id))
            .map((a) => a.id);

    const input: TrainingRuleInput = {
      title: parsed.data.title,
      location: parsed.data.location,
      repeat: isOnce ? "once" : parsed.data.repeat,
      weekdays: isOnce ? [] : [...new Set(parsed.data.weekdays)].sort((a, b) => a - b),
      startTime: parsed.data.startTime,
      endTime: parsed.data.endTime,
      startDate: parsed.data.startDate,
      endDate: isOnce ? parsed.data.startDate : parsed.data.endDate || null,
      notes: parsed.data.notes ?? null,
      isActive: parsed.data.isActive,
      team: parsed.data.team,
      isTournament: parsed.data.isTournament,
      color: parsed.data.color,
      excludedDates: isOnce ? [] : (existing?.excludedDates ?? []),
      ageGroup,
      convokedAthleteIds,
    };

    const scheduleLabel = isOnce
      ? `il ${formatDateLong(input.startDate)}`
      : `${formatWeekdays(input.weekdays)} ${input.startTime}–${input.endTime}`;

    if (id) {
      await repo.updateTraining(id, input);
      // Passando a U14/U15 le convocate di un singolo giorno non servono più: restano solo orari e luogo.
      if (ageGroup !== "u1213" && existing?.occurrenceOverrides?.some((o) => o.convokedAthleteIds)) {
        await repo.setTrainingOccurrenceOverrides(
          id,
          existing.occurrenceOverrides.map(({ convokedAthleteIds: _drop, ...rest }) => {
            void _drop;
            return rest;
          }),
        );
      }
      if (notify) {
        await notifyCalendarChange(
          {
            title: "Allenamento modificato",
            body: `${input.title} · ${scheduleLabel} · ${input.location}`,
            url: input.team === "minivolley" ? "/minivolley" : "/",
          },
          input.team,
        );
      }
    } else {
      await repo.createTraining(input, session.sub);
      if (notify) {
        await notifyCalendarChange(
          {
            title: "Allenamento creato",
            body: `${input.title} · ${scheduleLabel} · ${input.location}`,
            url: input.team === "minivolley" ? "/minivolley" : "/",
          },
          input.team,
        );
      }
    }

    revalidatePath("/admin/allenamenti");
    revalidatePath("/admin/allenamenti/elenco");
    // Solo il sito pubblico della squadra toccata: i due siti sono
    // indipendenti, modificare un allenamento U14/U15 non deve invalidare
    // (né tantomeno mostrare cambiamenti su) la pagina pubblica Minivolley
    // e viceversa.
    revalidatePath(input.team === "minivolley" ? "/minivolley" : "/");
    updateTag(PUBLIC_CALENDAR_TAG);
  } catch (err) {
    console.error("[saveTrainingAction]", err);
    return { error: "Non è stato possibile salvare l'allenamento. Riprova.", values };
  }

  redirect("/admin/allenamenti/elenco");
}

export async function setOccurrencePlanAction(formData: FormData): Promise<void> {
  const session = await requirePermission("allenamenti", "update");
  const ruleId = formData.get("ruleId")?.toString();
  const date = formData.get("date")?.toString();
  const planId = formData.get("planId")?.toString();
  const isPublic = formData.get("isPublic") === "on";
  if (!ruleId || !date || !planId) return;

  const repo = await getActiveRepo();
  const [training, plan] = await Promise.all([repo.getTraining(ruleId), repo.getTrainingPlan(planId)]);
  // Solo una scheda della stessa squadra dell'allenamento, e solo sulle squadre di chi la collega.
  if (!training || !plan || plan.team !== training.team) return;
  await requireTeam(session, training.team);
  await repo.setTrainingOccurrencePlan(ruleId, date, planId, isPublic, session.sub);
  revalidatePath(`/admin/allenamenti/${ruleId}`);
  revalidatePath(`/admin/allenamenti/scheda/${ruleId}/${date}`);
  revalidatePath("/admin/allenamenti");
  revalidatePath(training.team === "minivolley" ? "/minivolley" : "/");
  updateTag(PUBLIC_CALENDAR_TAG);
  await notifyStaffChange(
    {
      title: "Scheda assegnata a un allenamento",
      body: `${plan.title} · ${training.title} del ${formatDateShort(date)}`,
      url: `/admin/allenamenti/scheda/${ruleId}/${date}`,
    },
    training.team,
    "allenamenti",
  );
}

export async function removeOccurrencePlanAction(formData: FormData): Promise<void> {
  const session = await requirePermission("allenamenti", "update");
  const ruleId = formData.get("ruleId")?.toString();
  const date = formData.get("date")?.toString();
  if (!ruleId || !date) return;

  const repo = await getActiveRepo();
  const training = await repo.getTraining(ruleId);
  if (!training) return;
  await requireTeam(session, training.team);
  await repo.removeTrainingOccurrencePlan(ruleId, date);
  revalidatePath(`/admin/allenamenti/${ruleId}`);
  revalidatePath(`/admin/allenamenti/scheda/${ruleId}/${date}`);
  revalidatePath("/admin/allenamenti");
  revalidatePath(training?.team === "minivolley" ? "/minivolley" : "/");
  updateTag(PUBLIC_CALENDAR_TAG);
}

export async function deleteTrainingAction(formData: FormData): Promise<void> {
  const session = await requirePermission("allenamenti", "delete");
  await requirePermission("allenamenti", "notify");
  const id = formData.get("id")?.toString();
  if (!id) return;
  const repo = await getActiveRepo();
  const training = await repo.getTraining(id);
  if (!training) return;
  await requireTeam(session, training.team);
  await repo.deleteTraining(id);
  const scheduleLabel =
    training.repeat === "once"
      ? `il ${formatDateLong(training.startDate)}`
      : `${formatWeekdays(training.weekdays)} ${training.startTime}–${training.endTime}`;
  await notifyCalendarChange(
    {
      title: "Allenamento eliminato",
      body: `${training.title} · ${scheduleLabel} · non è più in calendario.`,
      url: training.team === "minivolley" ? "/minivolley" : "/",
    },
    training.team,
  );
  revalidatePath("/admin/allenamenti");
  revalidatePath("/admin/allenamenti/elenco");
  revalidatePath(training.team === "minivolley" ? "/minivolley" : "/");
  updateTag(PUBLIC_CALENDAR_TAG);
  redirect("/admin/allenamenti/elenco");
}

/** Salta una singola data di una regola ricorrente (es. una festività) senza
 * disattivare né spezzare la regola: expandTrainings() smette di generare
 * un'occorrenza per quella data, tutte le altre restano invariate. Con
 * "notify" avvisa chi segue il calendario; con "redirectTo" (solo pagine
 * dell'area tecnici) ci torna dopo, es. dalla pagina del giorno annullato. */
export async function skipTrainingOccurrenceAction(formData: FormData): Promise<void> {
  const session = await requirePermission("allenamenti", "update");
  const ruleId = formData.get("ruleId")?.toString();
  const date = formData.get("date")?.toString();
  const notify = formData.get("notify") === "on";
  if (notify) await requirePermission("allenamenti", "notify");
  const redirectTo = formData.get("redirectTo")?.toString();
  if (!ruleId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;

  const repo = await getActiveRepo();
  const training = await repo.getTraining(ruleId);
  if (!training || training.repeat === "once") return;
  await requireTeam(session, training.team);
  if (training.excludedDates.includes(date)) return;
  // Solo una data vera della serie: una pagina rimasta aperta dopo un cambio dei giorni non annulla (né avvisa) un giorno che
  // non c'è.
  const day = parseISO(date);
  if (!expandTrainings([training], day, day).some((event) => event.date === date)) return;

  await repo.updateTraining(ruleId, {
    ...trainingToInput(training),
    excludedDates: [...training.excludedDates, date].sort(),
  });

  if (notify) {
    await notifyCalendarChange(
      {
        title: "Allenamento annullato",
        body: `${training.title} di ${dayLabel(date)}: non si fa. Le altre date restano come sempre.`,
        url: training.team === "minivolley" ? "/minivolley" : "/",
      },
      training.team,
    );
  }

  revalidatePath(`/admin/allenamenti/${ruleId}`);
  revalidatePath("/admin/allenamenti");
  revalidatePath("/admin/allenamenti/elenco");
  revalidatePath(training.team === "minivolley" ? "/minivolley" : "/");
  updateTag(PUBLIC_CALENDAR_TAG);
  if (redirectTo?.startsWith("/admin/")) redirect(redirectTo);
}

/** Ripristina una data precedentemente saltata (vedi skipTrainingOccurrenceAction). */
export async function restoreTrainingOccurrenceAction(formData: FormData): Promise<void> {
  const session = await requirePermission("allenamenti", "update");
  const ruleId = formData.get("ruleId")?.toString();
  const date = formData.get("date")?.toString();
  const notify = formData.get("notify") === "on";
  if (notify) await requirePermission("allenamenti", "notify");
  if (!ruleId || !date) return;

  const repo = await getActiveRepo();
  const training = await repo.getTraining(ruleId);
  if (!training) return;
  await requireTeam(session, training.team);
  if (!training.excludedDates.includes(date)) return;

  await repo.updateTraining(ruleId, {
    ...trainingToInput(training),
    excludedDates: training.excludedDates.filter((d) => d !== date),
  });

  // Chi aveva ricevuto «non si fa» deve sapere che si fa di nuovo (solo per le date che devono ancora venire).
  if (notify && date >= todayIso()) {
    await notifyCalendarChange(
      {
        title: "Allenamento confermato",
        body: `${training.title} di ${dayLabel(date)}: si fa, come sempre.`,
        url: training.team === "minivolley" ? "/minivolley" : "/",
      },
      training.team,
    );
  }

  revalidatePath(`/admin/allenamenti/${ruleId}`);
  revalidatePath("/admin/allenamenti");
  revalidatePath("/admin/allenamenti/elenco");
  revalidatePath(training.team === "minivolley" ? "/minivolley" : "/");
  updateTag(PUBLIC_CALENDAR_TAG);
}

const occurrenceOverrideSchema = z
  .object({
    ruleId: z.string().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data non valida."),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Orario di inizio non valido."),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Orario di fine non valido."),
    location: z.string().trim().min(1, "Inserisci il luogo."),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "L'orario di fine deve essere successivo a quello di inizio.",
  });

/** "venerdì 9 ottobre" */
function dayLabel(date: string): string {
  return format(parseISO(date), "EEEE d MMMM", { locale: it });
}

export interface OccurrenceOverrideState {
  error?: string;
  message?: string;
}

/**
 * Cambia orario e/o luogo di un allenamento ricorrente solo per una data
 * (intent "save"), oppure lo riporta a quelli di sempre (intent "reset").
 * Tutte le altre date della serie, la scheda collegata e le presenze di quel
 * giorno restano come sono.
 */
export async function saveOccurrenceOverrideAction(
  _prevState: OccurrenceOverrideState,
  formData: FormData,
): Promise<OccurrenceOverrideState> {
  const session = await requirePermission("allenamenti", "update");
  const reset = formData.get("intent") === "reset";
  const notify = formData.get("notify") === "on";
  if (notify) await requirePermission("allenamenti", "notify");
  const parsed = occurrenceOverrideSchema.safeParse({
    ruleId: formData.get("ruleId")?.toString() ?? "",
    date: formData.get("date")?.toString() ?? "",
    startTime: formData.get("startTime")?.toString() ?? "",
    endTime: formData.get("endTime")?.toString() ?? "",
    location: formData.get("location")?.toString() ?? "",
  });
  if (!parsed.success && !reset) {
    return { error: parsed.error.issues[0]?.message ?? "Dati non validi." };
  }
  const ruleId = formData.get("ruleId")?.toString() ?? "";
  const date = formData.get("date")?.toString() ?? "";

  try {
    const repo = await getActiveRepo();
    const training = await repo.getTraining(ruleId);
    if (!training) return { error: "Allenamento non trovato." };
    if (!(await canUseTeam(session, training.team))) return { error: "Non puoi gestire gli allenamenti di questa squadra." };
    if (training.repeat === "once") {
      return { error: "È un allenamento singolo: modifica direttamente l'allenamento." };
    }
    // Solo una data che fa davvero parte della serie (giorno giusto, non saltata).
    const day = new Date(`${date}T00:00:00`);
    if (expandTrainings([{ ...training, occurrenceOverrides: [] }], day, day).length === 0) {
      return { error: "Questa data non fa parte dell'allenamento." };
    }

    const existing = training.occurrenceOverrides ?? [];
    const others = existing.filter((o) => o.date !== date);
    const current = existing.find((o) => o.date === date);
    // Le convocate di quel giorno non c'entrano con orario e luogo: si tengono come sono.
    const keptConvoked = current?.convokedAthleteIds ? { convokedAthleteIds: current.convokedAthleteIds } : {};
    const wasChanged =
      !!current &&
      (current.startTime !== training.startTime ||
        current.endTime !== training.endTime ||
        (current.location.trim() || training.location) !== training.location);
    const sameAsUsual =
      parsed.success &&
      parsed.data.startTime === training.startTime &&
      parsed.data.endTime === training.endTime &&
      parsed.data.location === training.location;

    let body: string;
    let message: string;
    if (reset || sameAsUsual) {
      if (!wasChanged) return { message: "Orario e luogo sono già quelli di sempre." };
      await repo.setTrainingOccurrenceOverrides(
        ruleId,
        current?.convokedAthleteIds
          ? [
              ...others,
              {
                date,
                startTime: training.startTime,
                endTime: training.endTime,
                location: training.location,
                ...keptConvoked,
              },
            ].sort((a, b) => a.date.localeCompare(b.date))
          : others,
      );
      body = `${training.title} di ${dayLabel(date)}: torna all'orario di sempre, ${training.startTime}–${training.endTime} · ${training.location}.`;
      message = "Tornato all'orario e al luogo di sempre.";
    } else {
      if (!parsed.success) return { error: "Dati non validi." };
      const { startTime, endTime, location } = parsed.data;
      await repo.setTrainingOccurrenceOverrides(
        ruleId,
        [...others, { date, startTime, endTime, location, ...keptConvoked }].sort((a, b) => a.date.localeCompare(b.date)),
      );
      body = `${training.title} di ${dayLabel(date)}: ${startTime}–${endTime} · ${location} (solo questa volta).`;
      message = `Salvato: solo ${dayLabel(date)} l'allenamento è ${startTime}–${endTime} · ${location}.`;
    }

    if (notify) {
      await notifyCalendarChange(
        {
          title: reset || sameAsUsual ? "Allenamento: orario di sempre" : "Allenamento spostato",
          body,
          url: training.team === "minivolley" ? "/minivolley" : "/",
        },
        training.team,
      );
    }

    revalidatePath(`/admin/allenamenti/${ruleId}`);
    revalidatePath(`/admin/allenamenti/scheda/${ruleId}/${date}`);
    revalidatePath(`/admin/presenze/registra/${ruleId}/${date}`);
    revalidatePath("/admin/allenamenti");
    revalidatePath("/admin/allenamenti/elenco");
    revalidatePath(training.team === "minivolley" ? "/minivolley" : "/");
    updateTag(PUBLIC_CALENDAR_TAG);
    return { message };
  } catch (err) {
    console.error("[saveOccurrenceOverrideAction]", err);
    if (err instanceof Error && err.message.includes("occurrence_overrides")) {
      return {
        error:
          "Il database non è ancora pronto per le modifiche di un solo giorno: va eseguita l'istruzione SQL di aggiornamento (colonna occurrence_overrides).",
      };
    }
    return { error: "Non è stato possibile salvare. Riprova." };
  }
}


export type OccurrenceConvokedState = { error?: string; message?: string };

/**
 * Chi è convocato a un solo allenamento di una serie. «Come sempre» (o la stessa scelta della serie) toglie la
 * variazione; nessuna atleta spuntata = convocate tutte, solo per quel giorno.
 */
export async function saveOccurrenceConvokedAction(
  _prev: OccurrenceConvokedState,
  formData: FormData,
): Promise<OccurrenceConvokedState> {
  const session = await requirePermission("allenamenti", "update");
  const reset = formData.get("intent") === "reset";
  const ruleId = formData.get("ruleId")?.toString() ?? "";
  const date = formData.get("date")?.toString() ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Data non valida." };

  try {
    const repo = await getActiveRepo();
    const training = await repo.getTraining(ruleId);
    if (!training) return { error: "Allenamento non trovato." };
    if (!(await canUseTeam(session, training.team))) return { error: "Non puoi gestire gli allenamenti di questa squadra." };
    if (training.ageGroup !== "u1213") return { error: "Si convoca solo agli allenamenti U12/13." };
    if (training.repeat === "once") {
      return { error: "È un allenamento singolo: modifica direttamente l'allenamento." };
    }
    const day = new Date(`${date}T00:00:00`);
    if (expandTrainings([{ ...training, occurrenceOverrides: [] }], day, day).length === 0) {
      return { error: "Questa data non fa parte dell'allenamento." };
    }

    // Solo atlete U12/13 che esistono davvero; nessuna spuntata = nessuna convocata.
    const asked = new Set(formData.getAll("convokedAthleteIds").map(String));
    const picked = (await listTrainingAthletes(repo, training.team))
      .filter((a) => isU1213(a) && asked.has(a.id))
      .map((a) => a.id);
    const seriesIds = [...training.convokedAthleteIds].sort();
    const sameAsSeries = picked.length === seriesIds.length && [...picked].sort().every((id, i) => id === seriesIds[i]);

    const existing = training.occurrenceOverrides ?? [];
    const current = existing.find((o) => o.date === date);
    const others = existing.filter((o) => o.date !== date);
    const moved =
      !!current &&
      (current.startTime !== training.startTime ||
        current.endTime !== training.endTime ||
        (current.location.trim() || training.location) !== training.location);

    const base = current ?? {
      date,
      startTime: training.startTime,
      endTime: training.endTime,
      location: training.location,
    };
    const { convokedAthleteIds: _drop, ...withoutConvoked } = base;
    void _drop;
    const asSeries = reset || sameAsSeries;
    let next = others;
    if (asSeries) {
      if (moved) next = [...others, withoutConvoked];
    } else {
      next = [...others, { ...withoutConvoked, convokedAthleteIds: picked }];
    }
    next = [...next].sort((a, b) => a.date.localeCompare(b.date));
    if (asSeries && !current?.convokedAthleteIds) {
      return { message: "Le convocate di questo giorno sono già quelle di sempre." };
    }
    await repo.setTrainingOccurrenceOverrides(ruleId, next);

    revalidatePath(`/admin/allenamenti/${ruleId}`);
    revalidatePath(`/admin/allenamenti/scheda/${ruleId}/${date}`);
    revalidatePath(`/admin/presenze/registra/${ruleId}/${date}`);
    revalidatePath("/admin/allenamenti");
    return {
      message: asSeries
        ? "Tornate le convocate di sempre."
        : picked.length === 0
          ? `Salvato: ${dayLabel(date)} non è convocata nessuna atleta.`
          : `Salvato: ${dayLabel(date)} sono convocate ${picked.length} atlete.`,
    };
  } catch (err) {
    console.error("[saveOccurrenceConvokedAction]", err);
    if (err instanceof Error && err.message.includes("occurrence_overrides")) {
      return {
        error:
          "Il database non è ancora pronto per le modifiche di un solo giorno: va eseguita l'istruzione SQL di aggiornamento (colonna occurrence_overrides).",
      };
    }
    return { error: "Non è stato possibile salvare. Riprova." };
  }
}
