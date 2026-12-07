import bcrypt from "bcryptjs";
import type { PermissionLogEntry } from "@/lib/auth/permissions";
import { seedDemo } from "@/lib/db/demoSeed";
import { ADMIN_PAGES, CATEGORIES, LIVE_SCORE_TTL_MS, TEAMS } from "@/lib/types";
import type {
  Athlete,
  AthleteInput,
  AttendanceSession,
  AttendanceSessionInput,
  LiveScoreState,
  Match,
  MatchInput,
  MatchLineup,
  MatchLineupInput,
  MatchPrediction,
  MatchPredictionInput,
  PhysicalTest,
  PhysicalTestInput,
  PushSubscriptionRecord,
  StaffMember,
  TrainingOccurrencePlan,
  TrainingPlan,
  TrainingPlanInput,
  TrainingRule,
  TrainingRuleInput,
} from "@/lib/types";
import type { MatchFilter, NewStaffInput, Repo, TeamFilter, TrainingFilter } from "@/lib/db/repo";
import type { MatchScout, MatchScoutInput } from "@/lib/scout/types";
import type { AthleteContacts, MatchTrip } from "@/lib/trips/types";
import type { AthleteFamilyLink, MatchAvailability } from "@/lib/availability/types";
import {
  CERTIFICATE_PREFIX,
  certificateKey,
  parseCertificate,
  serializeCertificate,
  type MedicalCertificate,
} from "@/lib/medical/certificate";
import {
  MATCH_REPORTING_PREFIX,
  REPORTING_RULES_KEY,
  matchReportingKey,
  parseMatchReporting,
  parseReportingRules,
  serializeMatchReporting,
  serializeReportingRules,
  type MatchReporting,
} from "@/lib/availability/reporting";
import {
  DEFAULT_FEDERATION_SOURCES,
  type FederationDecision,
  type FederationSnapshot,
  type FederationSource,
} from "@/lib/federation/types";

/**
 * In-memory demo backend, used automatically when Supabase env vars are not
 * configured. Lets the site be previewed locally without a database — starts
 * empty except for the seeded DEV account. Data resets on server restart.
 *
 * Anche la "modalità prova" del developer (src/lib/db/testMode.ts) usa questa
 * stessa implementazione, ma su un archivio separato: createMemoryRepo() è
 * per questo una fabbrica parametrizzata sullo store, non un singleton fisso.
 *
 * Next.js compiles Route Handlers (app/api/.../route.ts) as bundles separate
 * from pages and Server Actions, each getting its own module instantiation —
 * plain top-level `const` arrays here would then desync (a match created via
 * a page action would be invisible to an API route reading the "same"
 * module). Anchoring each store on `globalThis` keeps it a true singleton for
 * the whole Node.js process, regardless of which bundle touches it.
 */

export interface MemoryStore {
  trainings: TrainingRule[];
  matches: Match[];
  matchLineups: MatchLineup[];
  matchScouts: MatchScout[];
  matchTrips: MatchTrip[];
  athleteContacts: AthleteContacts[];
  athleteFamilyLinks: AthleteFamilyLink[];
  matchAvailability: MatchAvailability[];
  matchPredictions: MatchPrediction[];
  trainingPlans: TrainingPlan[];
  trainingOccurrencePlans: TrainingOccurrencePlan[];
  athletes: Athlete[];
  attendanceSessions: AttendanceSession[];
  physicalTests: PhysicalTest[];
  federationSources: FederationSource[];
  federationSnapshots: FederationSnapshot[];
  federationDecisions: FederationDecision[];
  appSettings: Record<string, string>;
  /** Le foto dei certificati medici, per atleta, in base64 (l'archivio della modalità prova si salva come JSON). */
  certificatePhotos: Record<string, { contentType: string; base64: string }>;
  pushSubscriptions: PushSubscriptionRecord[];
  staff: StaffMember[];
  staffSeeded: boolean;
  /** Permessi individuali per persona e registro delle modifiche (prove locali e modalità prova). */
  staffGrants: Record<string, string[]>;
  permissionLog: PermissionLogEntry[];
  liveScoreState: { state: LiveScoreState; updatedAt: string } | null;
}

export function createEmptyStore(): MemoryStore {
  return {
    trainings: [],
    matches: [],
    matchLineups: [],
    matchScouts: [],
    matchTrips: [],
    athleteContacts: [],
    athleteFamilyLinks: [],
    matchAvailability: [],
    matchPredictions: [],
    trainingPlans: [],
    trainingOccurrencePlans: [],
    athletes: [],
    attendanceSessions: [],
    physicalTests: [],
    federationSources: [],
    federationSnapshots: [],
    federationDecisions: [],
    appSettings: {},
    certificatePhotos: {},
    pushSubscriptions: [],
    staff: [],
    staffSeeded: false,
    staffGrants: {},
    permissionLog: [],
    liveScoreState: null,
  };
}

const globalForMemoryDb = globalThis as unknown as { __volleyMemoryStore?: MemoryStore };

function createDemoStore(): MemoryStore {
  const store = createEmptyStore();
  // Solo per guardare il sito in locale: `VL_DEMO_SEED=1 npm run dev` (vedi demoSeed.ts). Mai in produzione.
  if (process.env.VL_DEMO_SEED === "1") seedDemo(store);
  return store;
}

const demoStore: MemoryStore =
  globalForMemoryDb.__volleyMemoryStore ?? (globalForMemoryDb.__volleyMemoryStore = createDemoStore());

function uid() {
  return crypto.randomUUID();
}

export function createMemoryRepo(store: MemoryStore): Repo {
  const trainings = store.trainings;
  const matches = store.matches;
  const matchLineups = store.matchLineups;
  // Un archivio sandbox salvato prima dello scout non ha questo campo.
  store.matchScouts ??= [];
  const matchScouts = store.matchScouts;
  // Idem per le trasferte e la rubrica dei genitori.
  store.matchTrips ??= [];
  store.athleteContacts ??= [];
  const matchTrips = store.matchTrips;
  const athleteContacts = store.athleteContacts;
  // Idem per i link dei genitori e le risposte di presenza.
  store.athleteFamilyLinks ??= [];
  store.matchAvailability ??= [];
  const athleteFamilyLinks = store.athleteFamilyLinks;
  const matchAvailability = store.matchAvailability;
  const matchPredictions = store.matchPredictions;
  const trainingPlans = store.trainingPlans;
  const trainingOccurrencePlans = store.trainingOccurrencePlans;
  const athletes = store.athletes;
  const attendanceSessions = store.attendanceSessions;
  const physicalTests = store.physicalTests;
  // Un archivio sandbox salvato prima di questa funzione non ha questi campi.
  store.federationSources ??= [];
  store.federationSnapshots ??= [];
  store.federationDecisions ??= [];
  store.appSettings ??= {};
  store.certificatePhotos ??= {};
  store.staffGrants ??= {};
  store.permissionLog ??= [];
  const federationSources = store.federationSources;
  const federationSnapshots = store.federationSnapshots;
  const federationDecisions = store.federationDecisions;
  const pushSubscriptions = store.pushSubscriptions;
  const staff = store.staff;

  async function ensureStaffSeeded() {
    if (store.staffSeeded) return;
    store.staffSeeded = true;
    const passwordHash = await bcrypt.hash("Gaga211", 10);
    staff.push({
      id: uid(),
      username: "Gaga",
      passwordHash,
      fullName: "Gaga",
      role: "dev",
      mustChangePassword: true,
      hasSeenGuide: false,
      allowedPages: ADMIN_PAGES,
      allowedTeams: TEAMS,
      hiddenFromAdmins: false,
      createdBy: null,
      createdAt: new Date().toISOString(),
    });
  }

  /** Tabellone live salvato, o null se manca o è più vecchio di LIVE_SCORE_TTL_MS. */
  function readLiveScore() {
    const saved = store.liveScoreState;
    if (!saved) return null;
    const age = Date.now() - new Date(saved.updatedAt).getTime();
    if (age > LIVE_SCORE_TTL_MS) {
      // Stessa pulizia della versione Supabase: oltre le 3 ore la riga
      // viene proprio scartata, non solo ignorata in lettura.
      store.liveScoreState = null;
      return null;
    }
    return saved;
  }

  return {
    async listTrainings(filter?: TrainingFilter) {
      let result = [...trainings];
      if (filter?.team) result = result.filter((t) => t.team === filter.team);
      return result.sort((a, b) => a.startTime.localeCompare(b.startTime));
    },
    async getTraining(id) {
      return trainings.find((t) => t.id === id) ?? null;
    },
    async createTraining(input: TrainingRuleInput, createdBy) {
      const now = new Date().toISOString();
      const row: TrainingRule = {
        ...input,
        occurrenceOverrides: [],
        id: uid(),
        createdBy,
        createdAt: now,
        updatedAt: now,
      };
      trainings.push(row);
      return row;
    },
    async updateTraining(id, input: TrainingRuleInput) {
      const idx = trainings.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error("Allenamento non trovato");
      trainings[idx] = { ...trainings[idx], ...input, updatedAt: new Date().toISOString() };
      return trainings[idx];
    },
    async setTrainingOccurrenceOverrides(id, overrides) {
      const idx = trainings.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error("Allenamento non trovato");
      trainings[idx] = { ...trainings[idx], occurrenceOverrides: overrides, updatedAt: new Date().toISOString() };
      return trainings[idx];
    },
    async deleteTraining(id) {
      const idx = trainings.findIndex((t) => t.id === id);
      if (idx !== -1) trainings.splice(idx, 1);
    },

    async listMatches(filter?: MatchFilter) {
      let result = [...matches];
      if (filter?.category) result = result.filter((m) => m.category === filter.category);
      if (filter?.from) result = result.filter((m) => m.matchDate.slice(0, 10) >= filter.from!);
      if (filter?.to) result = result.filter((m) => m.matchDate.slice(0, 10) <= filter.to!);
      if (filter?.team) result = result.filter((m) => m.team === filter.team);
      return result.sort((a, b) => a.matchDate.localeCompare(b.matchDate));
    },
    async getMatch(id) {
      return matches.find((m) => m.id === id) ?? null;
    },
    async createMatch(input: MatchInput, createdBy) {
      const now = new Date().toISOString();
      const row: Match = { ...input, id: uid(), createdBy, createdAt: now, updatedAt: now };
      matches.push(row);
      return row;
    },
    async updateMatch(id, input: MatchInput) {
      const idx = matches.findIndex((m) => m.id === id);
      if (idx === -1) throw new Error("Partita non trovata");
      matches[idx] = { ...matches[idx], ...input, updatedAt: new Date().toISOString() };
      return matches[idx];
    },
    async deleteMatch(id) {
      const idx = matches.findIndex((m) => m.id === id);
      if (idx !== -1) matches.splice(idx, 1);
      const lineupIdx = matchLineups.findIndex((l) => l.matchId === id);
      if (lineupIdx !== -1) matchLineups.splice(lineupIdx, 1);
      const scoutIdx = matchScouts.findIndex((s) => s.matchId === id);
      if (scoutIdx !== -1) matchScouts.splice(scoutIdx, 1);
      const tripIdx = matchTrips.findIndex((t) => t.matchId === id);
      if (tripIdx !== -1) matchTrips.splice(tripIdx, 1);
      // Come in database (on delete cascade): via anche le risposte di presenza per la partita.
      for (let i = matchAvailability.length - 1; i >= 0; i--) {
        if (matchAvailability[i].matchId === id) matchAvailability.splice(i, 1);
      }
      for (let i = federationDecisions.length - 1; i >= 0; i--) {
        if (federationDecisions[i].matchId === id) federationDecisions.splice(i, 1);
      }
      for (let i = matchPredictions.length - 1; i >= 0; i--) {
        if (matchPredictions[i].matchId === id) matchPredictions.splice(i, 1);
      }
    },

    async listFederationSources() {
      return CATEGORIES.map((category) => {
        const saved = federationSources.find((src) => src.category === category);
        return saved ? structuredClone(saved) : { ...DEFAULT_FEDERATION_SOURCES[category], updatedAt: null };
      });
    },
    async saveFederationSource(category, input) {
      const row: FederationSource = {
        category,
        url: input.url,
        teamAliases: [...input.teamAliases],
        enabled: input.enabled,
        updatedAt: new Date().toISOString(),
      };
      const idx = federationSources.findIndex((src) => src.category === category);
      if (idx === -1) federationSources.push(row);
      else federationSources[idx] = row;
      return structuredClone(row);
    },
    async listFederationSnapshots() {
      return structuredClone(federationSnapshots);
    },
    async saveFederationSnapshot(snapshot) {
      const idx = federationSnapshots.findIndex((snap) => snap.category === snapshot.category);
      const copy = structuredClone(snapshot);
      if (idx === -1) federationSnapshots.push(copy);
      else federationSnapshots[idx] = copy;
    },
    async listFederationDecisions() {
      return structuredClone(federationDecisions);
    },
    async setFederationDecision(input) {
      const row: FederationDecision = { ...input, decidedAt: new Date().toISOString() };
      const idx = federationDecisions.findIndex(
        (d) => d.category === input.category && d.externalId === input.externalId,
      );
      if (idx === -1) federationDecisions.push(row);
      else federationDecisions[idx] = row;
    },
    async clearFederationDecision(category, externalId) {
      const idx = federationDecisions.findIndex((d) => d.category === category && d.externalId === externalId);
      if (idx !== -1) federationDecisions.splice(idx, 1);
    },

    async listMatchLineups() {
      return [...matchLineups];
    },
    async getMatchLineup(matchId) {
      return matchLineups.find((l) => l.matchId === matchId) ?? null;
    },
    async saveMatchLineup(matchId, input: MatchLineupInput, updatedBy) {
      const now = new Date().toISOString();
      const idx = matchLineups.findIndex((l) => l.matchId === matchId);
      const row: MatchLineup = { matchId, sets: input.sets, updatedBy, updatedAt: now };
      if (idx === -1) {
        matchLineups.push(row);
      } else {
        matchLineups[idx] = row;
      }
      return row;
    },

    async listMatchScouts() {
      return structuredClone(matchScouts);
    },
    async getMatchScout(matchId) {
      const row = matchScouts.find((s) => s.matchId === matchId);
      return row ? structuredClone(row) : null;
    },
    async saveMatchScout(matchId, input: MatchScoutInput, updatedBy, baseVersion) {
      const idx = matchScouts.findIndex((s) => s.matchId === matchId);
      const existing = idx === -1 ? null : matchScouts[idx];
      // Chi salva dichiara la versione su cui si è basato: se è cambiata, non si scrive.
      if (existing && existing.version !== baseVersion) return { ok: false, current: structuredClone(existing) };
      const row: MatchScout = {
        ...structuredClone(input),
        matchId,
        version: (existing?.version ?? 0) + 1,
        updatedBy,
        updatedAt: new Date().toISOString(),
      };
      if (idx === -1) matchScouts.push(row);
      else matchScouts[idx] = row;
      return { ok: true, scout: structuredClone(row) };
    },
    async deleteMatchScout(matchId) {
      const idx = matchScouts.findIndex((s) => s.matchId === matchId);
      if (idx !== -1) matchScouts.splice(idx, 1);
    },
    async listMatchTrips() {
      return structuredClone(matchTrips);
    },
    async getMatchTrip(matchId) {
      const row = matchTrips.find((t) => t.matchId === matchId);
      return row ? structuredClone(row) : null;
    },
    async saveMatchTrip(matchId, input, updatedBy, baseVersion) {
      const idx = matchTrips.findIndex((t) => t.matchId === matchId);
      const existing = idx === -1 ? null : matchTrips[idx];
      // Chi salva dichiara la versione su cui si è basato: se è cambiata, non si scrive.
      if (existing && existing.version !== baseVersion) return { ok: false, current: structuredClone(existing) };
      if (!existing && baseVersion !== null) return { ok: false, current: null };
      const row: MatchTrip = {
        ...structuredClone(input),
        matchId,
        version: (existing?.version ?? 0) + 1,
        updatedBy,
        updatedAt: new Date().toISOString(),
      };
      if (idx === -1) matchTrips.push(row);
      else matchTrips[idx] = row;
      return { ok: true, trip: structuredClone(row) };
    },
    async deleteMatchTrip(matchId) {
      const idx = matchTrips.findIndex((t) => t.matchId === matchId);
      if (idx !== -1) matchTrips.splice(idx, 1);
    },
    async listAthleteContacts() {
      return structuredClone(athleteContacts);
    },
    async saveAthleteContacts(athleteId, contacts, updatedBy) {
      const idx = athleteContacts.findIndex((c) => c.athleteId === athleteId);
      // Nessun numero: la riga non serve più.
      if (contacts.length === 0) {
        if (idx !== -1) athleteContacts.splice(idx, 1);
        return null;
      }
      const row: AthleteContacts = {
        athleteId,
        contacts: structuredClone(contacts),
        updatedBy,
        updatedAt: new Date().toISOString(),
      };
      if (idx === -1) athleteContacts.push(row);
      else athleteContacts[idx] = row;
      return structuredClone(row);
    },

    async listAthleteFamilyLinks() {
      return structuredClone(athleteFamilyLinks);
    },
    async findAthleteByFamilyToken(token) {
      const link = athleteFamilyLinks.find((l) => l.token === token);
      const athlete = link ? athletes.find((a) => a.id === link.athleteId) : undefined;
      return athlete ? structuredClone(athlete) : null;
    },
    async ensureAthleteFamilyLink(athleteId, token) {
      const existing = athleteFamilyLinks.find((l) => l.athleteId === athleteId);
      if (existing) return structuredClone(existing);
      // Come in database (chiave esterna): senza l'atleta non c'è un link da creare.
      if (!athletes.some((a) => a.id === athleteId)) throw new Error("Atleta non trovata.");
      const row: AthleteFamilyLink = { athleteId, token, createdAt: new Date().toISOString(), rotatedAt: null };
      athleteFamilyLinks.push(row);
      return structuredClone(row);
    },
    async rotateAthleteFamilyLink(athleteId, token) {
      const existing = athleteFamilyLinks.find((l) => l.athleteId === athleteId);
      if (!existing) {
        if (!athletes.some((a) => a.id === athleteId)) throw new Error("Atleta non trovata.");
        const row: AthleteFamilyLink = { athleteId, token, createdAt: new Date().toISOString(), rotatedAt: null };
        athleteFamilyLinks.push(row);
        return structuredClone(row);
      }
      existing.token = token;
      existing.rotatedAt = new Date().toISOString();
      return structuredClone(existing);
    },
    async listMatchAvailability(filter) {
      const matchIds = filter?.matchIds ? new Set(filter.matchIds) : null;
      return structuredClone(
        matchAvailability.filter(
          (row) => (!matchIds || matchIds.has(row.matchId)) && (!filter?.athleteId || row.athleteId === filter.athleteId),
        ),
      );
    },
    async setMatchAvailability(input) {
      // Come in database (chiavi esterne): servono la partita e l'atleta.
      if (!matches.some((m) => m.id === input.matchId)) throw new Error("Partita non trovata.");
      if (!athletes.some((a) => a.id === input.athleteId)) throw new Error("Atleta non trovata.");
      const row: MatchAvailability = { ...structuredClone(input), updatedAt: new Date().toISOString() };
      const idx = matchAvailability.findIndex((u) => u.matchId === input.matchId && u.athleteId === input.athleteId);
      if (idx === -1) matchAvailability.push(row);
      else matchAvailability[idx] = row;
      return structuredClone(row);
    },
    async clearMatchAvailability(matchId, athleteId) {
      const idx = matchAvailability.findIndex((u) => u.matchId === matchId && u.athleteId === athleteId);
      if (idx !== -1) matchAvailability.splice(idx, 1);
    },
    // Come su Supabase: tra le impostazioni del sito, con le stesse chiavi.
    async getReportingRules() {
      return parseReportingRules(store.appSettings[REPORTING_RULES_KEY]);
    },
    async saveReportingRules(rules) {
      store.appSettings[REPORTING_RULES_KEY] = serializeReportingRules(rules);
    },
    async listMatchReporting(matchIds) {
      const wanted = matchIds ? new Set(matchIds) : null;
      return Object.entries(store.appSettings)
        .filter(([key]) => key.startsWith(MATCH_REPORTING_PREFIX))
        .map(([key, value]) => parseMatchReporting(key.slice(MATCH_REPORTING_PREFIX.length), value))
        .filter((setting): setting is MatchReporting => setting !== null && (!wanted || wanted.has(setting.matchId)));
    },
    async saveMatchReporting(setting) {
      store.appSettings[matchReportingKey(setting.matchId)] = serializeMatchReporting(setting);
    },
    async clearMatchReporting(matchId) {
      delete store.appSettings[matchReportingKey(matchId)];
    },
    // Come su Supabase: tra le impostazioni del sito, una chiave per atleta.
    async listMedicalCertificates() {
      return Object.entries(store.appSettings)
        .filter(([key]) => key.startsWith(CERTIFICATE_PREFIX))
        .map(([key, value]) => parseCertificate(key.slice(CERTIFICATE_PREFIX.length), value))
        .filter((certificate): certificate is MedicalCertificate => certificate !== null);
    },
    async getMedicalCertificate(athleteId) {
      return parseCertificate(athleteId, store.appSettings[certificateKey(athleteId)]);
    },
    async saveMedicalCertificate(certificate) {
      store.appSettings[certificateKey(certificate.athleteId)] = serializeCertificate(certificate);
    },
    async clearMedicalCertificate(athleteId) {
      delete store.appSettings[certificateKey(athleteId)];
    },
    async saveCertificatePhoto(athleteId, data, contentType) {
      store.certificatePhotos[athleteId] = { contentType, base64: Buffer.from(data).toString("base64") };
    },
    async getCertificatePhoto(athleteId) {
      const photo = store.certificatePhotos[athleteId];
      return photo ? { contentType: photo.contentType, data: new Uint8Array(Buffer.from(photo.base64, "base64")) } : null;
    },
    async deleteCertificatePhoto(athleteId) {
      delete store.certificatePhotos[athleteId];
    },
    async getPublicLiveScout() {
      const recent = Date.now() - LIVE_SCORE_TTL_MS;
      const live = matchScouts
        .filter((s) => s.settings.publicLive === true && Date.parse(s.updatedAt) >= recent)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      for (const scout of live) {
        const match = matches.find((m) => m.id === scout.matchId);
        if (match) return structuredClone({ scout, match });
      }
      return null;
    },

    async listPredictions(filter?: { matchId?: string }) {
      let result = [...matchPredictions];
      if (filter?.matchId) result = result.filter((p) => p.matchId === filter.matchId);
      return result;
    },
    async getPrediction(matchId, staffId) {
      return matchPredictions.find((p) => p.matchId === matchId && p.staffId === staffId) ?? null;
    },
    async upsertPrediction(matchId, staffId, input: MatchPredictionInput) {
      const now = new Date().toISOString();
      const idx = matchPredictions.findIndex((p) => p.matchId === matchId && p.staffId === staffId);
      if (idx === -1) {
        const row: MatchPrediction = {
          id: uid(),
          matchId,
          staffId,
          setScores: input.setScores,
          tournamentGames: input.tournamentGames,
          createdAt: now,
          updatedAt: now,
        };
        matchPredictions.push(row);
        return row;
      }
      matchPredictions[idx] = {
        ...matchPredictions[idx],
        setScores: input.setScores,
        tournamentGames: input.tournamentGames,
        updatedAt: now,
      };
      return matchPredictions[idx];
    },

    async listAllStaffGrants() {
      return Object.fromEntries(Object.entries(store.staffGrants).map(([id, grants]) => [id, [...grants]]));
    },
    async getStaffGrants(staffId) {
      return [...(store.staffGrants[staffId] ?? [])];
    },
    async replaceStaffGrants(input) {
      const before = [...(store.staffGrants[input.staffId] ?? [])].sort();
      const after = [...new Set(input.grants)].sort();
      store.staffGrants[input.staffId] = after;
      store.permissionLog.push({
        id: store.permissionLog.length + 1,
        at: new Date().toISOString(),
        actorId: input.actorId,
        actorLabel: input.actorLabel,
        subjectStaffId: input.staffId,
        subjectLabel: input.subjectLabel,
        kind: input.kind,
        copiedFrom: input.copiedFrom ?? null,
        before,
        after,
      });
    },
    async listPermissionLog(staffId, limit) {
      return store.permissionLog
        .filter((entry) => staffId === null || entry.subjectStaffId === staffId)
        .slice()
        .reverse()
        .slice(0, limit);
    },

    async listStaff() {
      await ensureStaffSeeded();
      return [...staff].sort((a, b) => a.username.localeCompare(b.username));
    },
    async getStaffById(id) {
      await ensureStaffSeeded();
      return staff.find((s) => s.id === id) ?? null;
    },
    async getStaffByUsername(username) {
      await ensureStaffSeeded();
      return staff.find((s) => s.username.toLowerCase() === username.toLowerCase()) ?? null;
    },
    async createStaff(input: NewStaffInput) {
      await ensureStaffSeeded();
      const row: StaffMember = {
        ...input,
        id: uid(),
        hasSeenGuide: false,
        hiddenFromAdmins: false,
        createdAt: new Date().toISOString(),
      };
      staff.push(row);
      return row;
    },
    async updateStaffProfile(id, input) {
      await ensureStaffSeeded();
      const idx = staff.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error("Utente non trovato");
      staff[idx] = {
        ...staff[idx],
        username: input.username,
        fullName: input.fullName,
        hiddenFromAdmins: input.hiddenFromAdmins,
      };
      return staff[idx];
    },
    async setStaffPassword(id, passwordHash, mustChangePassword) {
      await ensureStaffSeeded();
      const idx = staff.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error("Utente non trovato");
      staff[idx] = { ...staff[idx], passwordHash, mustChangePassword };
    },
    async updateStaffPermissions(id, input) {
      await ensureStaffSeeded();
      const idx = staff.findIndex((s) => s.id === id);
      if (idx !== -1) staff[idx] = { ...staff[idx], ...input };
    },
    async markGuideSeen(id) {
      await ensureStaffSeeded();
      const idx = staff.findIndex((s) => s.id === id);
      if (idx !== -1) staff[idx] = { ...staff[idx], hasSeenGuide: true };
    },
    async deleteStaff(id) {
      await ensureStaffSeeded();
      const idx = staff.findIndex((s) => s.id === id);
      if (idx !== -1) staff.splice(idx, 1);
    },

    async listTrainingPlans(filter?: TeamFilter) {
      let result = [...trainingPlans];
      if (filter?.team) result = result.filter((p) => p.team === filter.team);
      return result.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async getTrainingPlan(id) {
      return trainingPlans.find((p) => p.id === id) ?? null;
    },
    async createTrainingPlan(input: TrainingPlanInput, createdBy) {
      const now = new Date().toISOString();
      const row: TrainingPlan = { ...input, id: uid(), createdBy, createdAt: now, updatedAt: now };
      trainingPlans.push(row);
      return row;
    },
    async updateTrainingPlan(id, input: TrainingPlanInput) {
      const idx = trainingPlans.findIndex((p) => p.id === id);
      if (idx === -1) throw new Error("Scheda non trovata");
      trainingPlans[idx] = { ...trainingPlans[idx], ...input, updatedAt: new Date().toISOString() };
      return trainingPlans[idx];
    },
    async deleteTrainingPlan(id) {
      const idx = trainingPlans.findIndex((p) => p.id === id);
      if (idx !== -1) trainingPlans.splice(idx, 1);
    },

    async listTrainingOccurrencePlans() {
      return [...trainingOccurrencePlans];
    },
    async getTrainingOccurrencePlan(trainingRuleId, occurrenceDate) {
      return (
        trainingOccurrencePlans.find(
          (o) => o.trainingRuleId === trainingRuleId && o.occurrenceDate === occurrenceDate,
        ) ?? null
      );
    },
    async setTrainingOccurrencePlan(trainingRuleId, occurrenceDate, planId, isPublic, createdBy) {
      const now = new Date().toISOString();
      const idx = trainingOccurrencePlans.findIndex(
        (o) => o.trainingRuleId === trainingRuleId && o.occurrenceDate === occurrenceDate,
      );
      if (idx !== -1) {
        trainingOccurrencePlans[idx] = {
          ...trainingOccurrencePlans[idx],
          planId,
          isPublic,
          updatedAt: now,
        };
        return trainingOccurrencePlans[idx];
      }
      const row: TrainingOccurrencePlan = {
        id: uid(),
        trainingRuleId,
        occurrenceDate,
        planId,
        isPublic,
        createdBy,
        createdAt: now,
        updatedAt: now,
      };
      trainingOccurrencePlans.push(row);
      return row;
    },
    async removeTrainingOccurrencePlan(trainingRuleId, occurrenceDate) {
      const idx = trainingOccurrencePlans.findIndex(
        (o) => o.trainingRuleId === trainingRuleId && o.occurrenceDate === occurrenceDate,
      );
      if (idx !== -1) trainingOccurrencePlans.splice(idx, 1);
    },

    async listAthletes(filter?: TeamFilter) {
      let result = [...athletes];
      if (filter?.team) result = result.filter((a) => a.team === filter.team);
      return result.sort((a, b) => a.fullName.localeCompare(b.fullName));
    },
    async getAthlete(id) {
      return athletes.find((a) => a.id === id) ?? null;
    },
    async createAthlete(input: AthleteInput, createdBy) {
      const now = new Date().toISOString();
      const row: Athlete = { ...input, jerseyNumber: input.jerseyNumber ?? null, id: uid(), createdBy, createdAt: now, updatedAt: now };
      athletes.push(row);
      return row;
    },
    async createAthletesBulk(inputs: AthleteInput[], createdBy) {
      const now = new Date().toISOString();
      const rows: Athlete[] = inputs.map((input) => ({
        ...input,
        jerseyNumber: input.jerseyNumber ?? null,
        id: uid(),
        createdBy,
        createdAt: now,
        updatedAt: now,
      }));
      athletes.push(...rows);
      return rows;
    },
    async updateAthlete(id, input: AthleteInput) {
      const idx = athletes.findIndex((a) => a.id === id);
      if (idx === -1) throw new Error("Atleta non trovata");
      athletes[idx] = { ...athletes[idx], ...input, updatedAt: new Date().toISOString() };
      return athletes[idx];
    },
    async deleteAthlete(id) {
      const idx = athletes.findIndex((a) => a.id === id);
      if (idx !== -1) athletes.splice(idx, 1);
      // I test fisici hanno senso solo abbinati alla loro atleta (a
      // differenza delle presenze, legate alla seduta di allenamento):
      // eliminata l'atleta, vanno via anche loro.
      for (let i = physicalTests.length - 1; i >= 0; i--) {
        if (physicalTests[i].athleteId === id) physicalTests.splice(i, 1);
      }
      // Come in database (on delete cascade): via anche i suoi numeri in rubrica.
      const contactsIdx = athleteContacts.findIndex((c) => c.athleteId === id);
      if (contactsIdx !== -1) athleteContacts.splice(contactsIdx, 1);
      // Idem il suo link per i genitori e le sue risposte.
      const linkIdx = athleteFamilyLinks.findIndex((l) => l.athleteId === id);
      if (linkIdx !== -1) athleteFamilyLinks.splice(linkIdx, 1);
      for (let i = matchAvailability.length - 1; i >= 0; i--) {
        if (matchAvailability[i].athleteId === id) matchAvailability.splice(i, 1);
      }
    },

    async listAttendanceSessions(filter?: TeamFilter) {
      let result = [...attendanceSessions];
      if (filter?.team) result = result.filter((s) => s.team === filter.team);
      return result.sort((a, b) => b.sessionDate.localeCompare(a.sessionDate));
    },
    async getAttendanceSession(id) {
      return attendanceSessions.find((s) => s.id === id) ?? null;
    },
    async getAttendanceSessionByOccurrence(trainingRuleId, sessionDate) {
      return (
        attendanceSessions.find(
          (s) => s.trainingRuleId === trainingRuleId && s.sessionDate === sessionDate,
        ) ?? null
      );
    },
    async createAttendanceSession(input: AttendanceSessionInput, createdBy) {
      const now = new Date().toISOString();
      const row: AttendanceSession = { ...input, id: uid(), createdBy, createdAt: now, updatedAt: now };
      attendanceSessions.push(row);
      return row;
    },
    async updateAttendanceSession(id, input: AttendanceSessionInput) {
      const idx = attendanceSessions.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error("Registro non trovato");
      attendanceSessions[idx] = {
        ...attendanceSessions[idx],
        ...input,
        updatedAt: new Date().toISOString(),
      };
      return attendanceSessions[idx];
    },
    async deleteAttendanceSession(id) {
      const idx = attendanceSessions.findIndex((s) => s.id === id);
      if (idx !== -1) attendanceSessions.splice(idx, 1);
    },

    async listPhysicalTests(filter?: TeamFilter) {
      let result = [...physicalTests];
      if (filter?.team) result = result.filter((t) => t.team === filter.team);
      return result.sort((a, b) => b.date.localeCompare(a.date));
    },
    async getPhysicalTest(id) {
      return physicalTests.find((t) => t.id === id) ?? null;
    },
    async createPhysicalTest(input: PhysicalTestInput, createdBy) {
      const now = new Date().toISOString();
      const row: PhysicalTest = { ...input, id: uid(), createdBy, createdAt: now, updatedAt: now };
      physicalTests.push(row);
      return row;
    },
    async updatePhysicalTest(id, input: PhysicalTestInput) {
      const idx = physicalTests.findIndex((t) => t.id === id);
      if (idx === -1) throw new Error("Test non trovato");
      physicalTests[idx] = { ...physicalTests[idx], ...input, updatedAt: new Date().toISOString() };
      return physicalTests[idx];
    },
    async deletePhysicalTest(id) {
      const idx = physicalTests.findIndex((t) => t.id === id);
      if (idx !== -1) physicalTests.splice(idx, 1);
    },

    async getAppSetting(key) {
      return store.appSettings[key] ?? null;
    },
    async getAppSettings(keys) {
      return Object.fromEntries(keys.map((key) => [key, store.appSettings[key] ?? null]));
    },
    async setAppSetting(key, value) {
      store.appSettings[key] = value;
    },

    async listPushSubscriptions() {
      return [...pushSubscriptions];
    },
    async upsertPushSubscription(input) {
      const idx = pushSubscriptions.findIndex((s) => s.endpoint === input.endpoint);
      if (idx !== -1) {
        pushSubscriptions[idx] = {
          ...pushSubscriptions[idx],
          p256dh: input.p256dh,
          auth: input.auth,
          staffId: input.staffId ?? null,
          team: input.team,
        };
        return;
      }
      pushSubscriptions.push({
        id: uid(),
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        staffId: input.staffId ?? null,
        team: input.team,
        createdAt: new Date().toISOString(),
      });
    },
    async deletePushSubscriptionByEndpoint(endpoint) {
      const idx = pushSubscriptions.findIndex((s) => s.endpoint === endpoint);
      if (idx !== -1) pushSubscriptions.splice(idx, 1);
    },

    async getLiveScoreState() {
      return readLiveScore()?.state ?? null;
    },
    async getLiveScoreSnapshot() {
      return readLiveScore();
    },
    async saveLiveScoreState(state: LiveScoreState) {
      store.liveScoreState = { state, updatedAt: new Date().toISOString() };
    },
    async clearLiveScoreState() {
      store.liveScoreState = null;
    },

    async getStorageOverview() {
      const collections: Array<{ table: string; rows: unknown[] }> = [
        { table: "training_sessions", rows: trainings },
        { table: "matches", rows: matches },
        { table: "match_lineups", rows: matchLineups },
        { table: "match_scouts", rows: matchScouts },
        { table: "match_trips", rows: matchTrips },
        { table: "athlete_contacts", rows: athleteContacts },
        { table: "athlete_family_links", rows: athleteFamilyLinks },
        { table: "match_availability", rows: matchAvailability },
        { table: "match_predictions", rows: matchPredictions },
        { table: "training_plans", rows: trainingPlans },
        { table: "training_occurrence_plans", rows: trainingOccurrencePlans },
        { table: "athletes", rows: athletes },
        { table: "attendance_sessions", rows: attendanceSessions },
        { table: "physical_tests", rows: physicalTests },
        { table: "push_subscriptions", rows: pushSubscriptions },
        { table: "staff", rows: staff },
        { table: "live_score_state", rows: store.liveScoreState ? [store.liveScoreState] : [] },
      ];
      return {
        tables: collections.map(({ table, rows }) => ({
          table,
          rowCount: rows.length,
          sizeBytes: Buffer.byteLength(JSON.stringify(rows)),
        })),
        generatedAt: new Date().toISOString(),
      };
    },
  };
}

export const memoryRepo: Repo = createMemoryRepo(demoStore);
