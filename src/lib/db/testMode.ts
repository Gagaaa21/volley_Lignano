import "server-only";
import { createEmptyStore, createMemoryRepo, type MemoryStore } from "@/lib/db/memory";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import type { Repo } from "@/lib/db/repo";

/**
 * Modalità prova (solo developer): un archivio separato, isolato dai dati
 * reali, seminato con una copia di quelli reali quando la modalità viene
 * attivata. Tutte le operazioni sui dati di dominio (allenamenti, partite,
 * formazioni, schede, presenze, atlete) durante la modalità prova finiscono
 * qui invece che sul database vero — all'uscita basta svuotarlo perché ogni
 * modifica sparisca senza aver mai toccato i dati reali. Staff e iscrizioni
 * push restano sempre sul repo reale (mai sandboxati): la modalità prova
 * serve a testare il calendario, non l'accesso degli account.
 *
 * Persistenza: quando Supabase è configurato, l'archivio sandbox vive come
 * blob JSON nella tabella test_mode_store, non in globalThis — su Vercel
 * richieste diverse possono finire su istanze serverless diverse, che non
 * condividono la memoria di processo, quindi un archivio solo in-memory
 * apparirebbe vuoto o incompleto a seconda dell'istanza (dati che
 * "spariscono", pagine 404). In modalità demo locale (Supabase non
 * configurato) resta su globalThis: un solo processo, nessun problema.
 */

const TEST_STORE_ROW_ID = "singleton";

const globalForTestDb = globalThis as unknown as { __volleyTestStore?: MemoryStore };

function getLocalStore(): MemoryStore {
  return globalForTestDb.__volleyTestStore ?? (globalForTestDb.__volleyTestStore = createEmptyStore());
}

async function loadStore(): Promise<MemoryStore> {
  if (!isSupabaseConfigured()) return getLocalStore();
  const { data, error } = await getSupabaseAdmin()
    .from("test_mode_store")
    .select("data")
    .eq("id", TEST_STORE_ROW_ID)
    .maybeSingle();
  if (error) throw error;
  return { ...createEmptyStore(), ...((data?.data as Partial<MemoryStore>) ?? {}) };
}

async function saveStore(store: MemoryStore): Promise<void> {
  if (!isSupabaseConfigured()) return; // già lo stesso oggetto condiviso via globalThis
  const { error } = await getSupabaseAdmin()
    .from("test_mode_store")
    .upsert({ id: TEST_STORE_ROW_ID, data: store, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function resetTestStore(): Promise<void> {
  const empty = createEmptyStore();
  if (!isSupabaseConfigured()) {
    Object.assign(getLocalStore(), empty);
    return;
  }
  await saveStore(empty);
}

function cloneAll<T>(items: T[]): T[] {
  return items.map((item) => structuredClone(item));
}

export async function seedTestStoreFromRepo(realRepo: Repo): Promise<void> {
  const [
    trainings,
    matches,
    matchLineups,
    matchScouts,
    matchTrips,
    athleteContacts,
    matchAvailability,
    matchPredictions,
    trainingPlans,
    trainingOccurrencePlans,
    athletes,
    attendanceSessions,
    federationDecisions,
  ] = await Promise.all([
    realRepo.listTrainings(),
    realRepo.listMatches(),
    realRepo.listMatchLineups(),
    // Lo scout ha la sua tabella (da creare su Supabase): finché non c'è, la modalità prova parte comunque, senza scout.
    realRepo.listMatchScouts().catch(() => []),
    // Idem le trasferte e la rubrica dei genitori: due tabelle da creare su Supabase.
    realRepo.listMatchTrips().catch(() => []),
    realRepo.listAthleteContacts().catch(() => []),
    // Le risposte di presenza si copiano (per provare con dati veri); i link dei genitori no: sono segreti, e quelli
    // creati nella prova non funzionano comunque per i genitori, che aprono sempre il database reale.
    realRepo.listMatchAvailability().catch(() => []),
    realRepo.listPredictions(),
    realRepo.listTrainingPlans(),
    realRepo.listTrainingOccurrencePlans(),
    realRepo.listAthletes(),
    realRepo.listAttendanceSessions(),
    realRepo.listFederationDecisions(),
  ]);

  const store = createEmptyStore();
  store.trainings = cloneAll(trainings);
  store.matches = cloneAll(matches);
  store.matchLineups = cloneAll(matchLineups);
  store.matchScouts = cloneAll(matchScouts);
  store.matchTrips = cloneAll(matchTrips);
  store.athleteContacts = cloneAll(athleteContacts);
  store.matchAvailability = cloneAll(matchAvailability);
  store.matchPredictions = cloneAll(matchPredictions);
  store.trainingPlans = cloneAll(trainingPlans);
  store.trainingOccurrencePlans = cloneAll(trainingOccurrencePlans);
  store.athletes = cloneAll(athletes);
  store.attendanceSessions = cloneAll(attendanceSessions);
  store.federationDecisions = cloneAll(federationDecisions);
  // Le regole delle segnalazioni dei genitori e le scelte per partita, come sul sito vero (stanno tra le impostazioni del sito, che
  // nella prova partono vuote): così la prova mostra le stesse scadenze, e quello che si cambia resta nella prova.
  const [reportingRules, matchReporting] = await Promise.all([
    realRepo.getReportingRules().catch(() => null),
    realRepo.listMatchReporting().catch(() => []),
  ]);
  const sandbox = createMemoryRepo(store);
  if (reportingRules?.updatedAt) await sandbox.saveReportingRules(reportingRules);
  for (const setting of matchReporting) await sandbox.saveMatchReporting(setting);
  // Idem i certificati medici: la prova parte con le date vere, e quello che si cambia resta nella prova.
  for (const certificate of await realRepo.listMedicalCertificates().catch(() => [])) await sandbox.saveMedicalCertificate(certificate);

  if (!isSupabaseConfigured()) {
    Object.assign(getLocalStore(), store);
    return;
  }
  await saveStore(store);
}

/** Metodi del repo sandboxato che modificano l'archivio: dopo ognuno la
 * versione aggiornata viene ripersistita, così ogni istanza serverless la
 * rilegge alla richiesta successiva invece di vedere solo la propria copia
 * in memoria. */
const WRITE_METHODS = new Set<keyof Repo>([
  "createTraining",
  "updateTraining",
  "setTrainingOccurrenceOverrides",
  "deleteTraining",
  "createMatch",
  "updateMatch",
  "deleteMatch",
  "saveMatchLineup",
  "saveMatchScout",
  "deleteMatchScout",
  "saveMatchTrip",
  "deleteMatchTrip",
  "saveAthleteContacts",
  "ensureAthleteFamilyLink",
  "rotateAthleteFamilyLink",
  "setMatchAvailability",
  "clearMatchAvailability",
  "saveReportingRules",
  "saveMatchReporting",
  "clearMatchReporting",
  "saveMedicalCertificate",
  "clearMedicalCertificate",
  "saveCertificatePhoto",
  "deleteCertificatePhoto",
  "upsertPrediction",
  "createTrainingPlan",
  "updateTrainingPlan",
  "deleteTrainingPlan",
  "setTrainingOccurrencePlan",
  "removeTrainingOccurrencePlan",
  "createAthlete",
  "createAthletesBulk",
  "updateAthlete",
  "deleteAthlete",
  "createAttendanceSession",
  "updateAttendanceSession",
  "deleteAttendanceSession",
  "saveLiveScoreState",
  "clearLiveScoreState",
  "setFederationDecision",
  "clearFederationDecision",
]);

// Staff e iscrizioni push non sono mai sandboxati.
const ALWAYS_REAL_METHODS = new Set<keyof Repo>([
  "listStaff",
  "getStaffById",
  "getStaffByUsername",
  "createStaff",
  "updateStaffProfile",
  "setStaffPassword",
  "markGuideSeen",
  "deleteStaff",
  "listAllStaffGrants",
  "getStaffGrants",
  "replaceStaffGrants",
  "listPermissionLog",
  // Dati esterni (federazione): letti e aggiornati sempre sull'archivio vero.
  // Solo le decisioni degli admin, che riguardano le partite, seguono la sandbox.
  "listFederationSources",
  "saveFederationSource",
  "listFederationSnapshots",
  "saveFederationSnapshot",
  "getAppSetting",
  "getAppSettings",
  "setAppSetting",
  "listPushSubscriptions",
  "upsertPushSubscription",
  "deletePushSubscriptionByEndpoint",
  "getStorageOverview",
]);

export async function getTestRepo(realRepo: Repo): Promise<Repo> {
  const store = await loadStore();
  const sandboxed = createMemoryRepo(store);

  const result = {} as Record<keyof Repo, unknown>;
  for (const key of Object.keys(sandboxed) as (keyof Repo)[]) {
    if (ALWAYS_REAL_METHODS.has(key)) {
      result[key] = realRepo[key];
      continue;
    }
    // Le foto dei certificati non si copiano nella prova (pesano): quella caricata nella prova, se c'è, altrimenti quella vera.
    if (key === "getCertificatePhoto") {
      result[key] = async (athleteId: string) => (await sandboxed.getCertificatePhoto(athleteId)) ?? realRepo.getCertificatePhoto(athleteId);
      continue;
    }
    const original = sandboxed[key] as (...args: unknown[]) => Promise<unknown>;
    if (!WRITE_METHODS.has(key)) {
      result[key] = original;
      continue;
    }
    result[key] = async (...args: unknown[]) => {
      const value = await original(...args);
      await saveStore(store);
      return value;
    };
  }
  return result as unknown as Repo;
}
