import "server-only";
import type { PermissionLogEntry } from "@/lib/auth/permissions";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { CATEGORIES, LIVE_SCORE_TTL_MS, TEAMS } from "@/lib/types";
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
  PlanBlock,
  PushSubscriptionRecord,
  SetLineup,
  StaffMember,
  TournamentGame,
  TrainingOccurrencePlan,
  TrainingPlan,
  TrainingPlanInput,
  TrainingOccurrenceOverride,
  TrainingRule,
  TrainingRuleInput,
} from "@/lib/types";
import type { MatchFilter, NewStaffInput, Repo, TeamFilter, TrainingFilter } from "@/lib/db/repo";
import { normalizeSettings } from "@/lib/scout/actions";
import type { MatchScout, SaveMatchScoutResult, ScoutData } from "@/lib/scout/types";
import { normalizeContacts } from "@/lib/trips/contacts";
import { normalizeTripData } from "@/lib/trips/rules";
import type { AthleteContacts, MatchTrip } from "@/lib/trips/types";
import {
  ABSENCE_REASONS,
  type AbsenceReason,
  type AnsweredBy,
  type AthleteFamilyLink,
  type MatchAvailability,
} from "@/lib/availability/types";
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
import { PHOTO_BUCKET, PHOTO_MAX_BYTES, PHOTO_TYPES } from "@/lib/medical/photo";
import {
  CERTIFICATE_PREFIX,
  certificateKey,
  parseCertificate,
  serializeCertificate,
  type MedicalCertificate,
} from "@/lib/medical/certificate";
import { isJerseyColumnMissing } from "@/lib/jersey";
import { escapeLikePattern } from "@/lib/auth/passwordInput";
import {
  DEFAULT_FEDERATION_SOURCES,
  type FederationDecision,
  type FederationSnapshot,
  type FederationSource,
  type Girone,
} from "@/lib/federation/types";

type TrainingRow = {
  id: string;
  title: string;
  location: string;
  repeat: TrainingRule["repeat"];
  weekdays: number[];
  start_time: string;
  end_time: string;
  start_date: string;
  end_date: string | null;
  notes: string | null;
  is_active: boolean;
  team: TrainingRule["team"];
  is_tournament: boolean;
  color: TrainingRule["color"];
  excluded_dates: string[] | null;
  /** Assente finché non si esegue la migrazione (vedi schema.sql). */
  convoked_athlete_ids?: string[] | null;
  age_group?: string | null;
  /** Assente finché non si esegue la migrazione (vedi schema.sql). */
  occurrence_overrides?: unknown;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type MatchRow = {
  id: string;
  team: Match["team"];
  category: Match["category"];
  opponent: string;
  is_home: boolean;
  location: string;
  match_date: string;
  is_friendly: boolean;
  is_tournament: boolean;
  meeting_time: string | null;
  meeting_location: string | null;
  notes: string | null;
  called_up_athlete_ids: string[] | null;
  set_scores: { us: number; them: number }[] | null;
  result_sets_won: number | null;
  result_sets_lost: number | null;
  tournament_games: TournamentGame[] | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type StaffRow = {
  id: string;
  username: string;
  password_hash: string;
  full_name: string;
  role: StaffMember["role"];
  must_change_password: boolean;
  has_seen_guide: boolean;
  allowed_pages: StaffMember["allowedPages"];
  allowed_teams: StaffMember["allowedTeams"];
  hidden_from_admins: boolean;
  created_by: string | null;
  created_at: string;
};

/** Le variazioni di singole date, ripulite: la colonna è jsonb e senza migrazione non esiste. */
function occurrenceOverridesFromRow(value: unknown): TrainingOccurrenceOverride[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const o = item as Partial<TrainingOccurrenceOverride> | null;
    if (!o || typeof o.date !== "string" || typeof o.startTime !== "string" || typeof o.endTime !== "string") {
      return [];
    }
    const base = { date: o.date, startTime: o.startTime, endTime: o.endTime, location: String(o.location ?? "") };
    return [
      Array.isArray(o.convokedAthleteIds)
        ? { ...base, convokedAthleteIds: o.convokedAthleteIds.map(String) }
        : base,
    ];
  });
}

function trainingFromRow(row: TrainingRow): TrainingRule {
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    repeat: row.repeat,
    weekdays: row.weekdays,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
    startDate: row.start_date,
    endDate: row.end_date,
    notes: row.notes,
    isActive: row.is_active,
    team: row.team,
    isTournament: row.is_tournament,
    color: row.color,
    excludedDates: row.excluded_dates ?? [],
    ageGroup: row.age_group === "u1213" ? "u1213" : "u14u15",
    convokedAthleteIds: row.convoked_athlete_ids ?? [],
    occurrenceOverrides: occurrenceOverridesFromRow(row.occurrence_overrides),
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function trainingToRow(input: TrainingRuleInput) {
  return {
    title: input.title,
    location: input.location,
    repeat: input.repeat,
    weekdays: input.weekdays,
    start_time: input.startTime,
    end_time: input.endTime,
    start_date: input.startDate,
    end_date: input.endDate,
    notes: input.notes,
    is_active: input.isActive,
    team: input.team,
    is_tournament: input.isTournament,
    color: input.color,
    excluded_dates: input.excludedDates,
    age_group: input.ageGroup,
    convoked_athlete_ids: input.convokedAthleteIds,
  };
}

function matchFromRow(row: MatchRow): Match {
  return {
    id: row.id,
    team: row.team,
    category: row.category,
    opponent: row.opponent,
    isHome: row.is_home,
    location: row.location,
    matchDate: row.match_date,
    isFriendly: row.is_friendly,
    isTournament: row.is_tournament,
    meetingTime: row.meeting_time ? row.meeting_time.slice(0, 5) : null,
    meetingLocation: row.meeting_location,
    notes: row.notes,
    calledUpAthleteIds: row.called_up_athlete_ids ?? [],
    setScores: row.set_scores,
    resultSetsWon: row.result_sets_won,
    resultSetsLost: row.result_sets_lost,
    tournamentGames: row.tournament_games,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function matchToRow(input: MatchInput) {
  return {
    team: input.team,
    category: input.category,
    opponent: input.opponent,
    is_home: input.isHome,
    location: input.location,
    match_date: input.matchDate,
    is_friendly: input.isFriendly,
    is_tournament: input.isTournament,
    meeting_time: input.meetingTime,
    meeting_location: input.meetingLocation,
    notes: input.notes,
    called_up_athlete_ids: input.calledUpAthleteIds,
    set_scores: input.setScores,
    result_sets_won: input.resultSetsWon,
    result_sets_lost: input.resultSetsLost,
    tournament_games: input.tournamentGames,
  };
}

type FederationSourceRow = {
  category: FederationSource["category"];
  url: string | null;
  team_aliases: string[] | null;
  enabled: boolean;
  updated_at: string;
};
function federationSourceFromRow(row: FederationSourceRow): FederationSource {
  return {
    category: row.category,
    url: row.url,
    teamAliases: row.team_aliases ?? [],
    enabled: row.enabled,
    updatedAt: row.updated_at,
  };
}

type FederationSnapshotRow = {
  category: FederationSnapshot["category"];
  girone: Girone | null;
  fetched_at: string | null;
  last_error: string | null;
  last_error_at: string | null;
};
function federationSnapshotFromRow(row: FederationSnapshotRow): FederationSnapshot {
  return {
    category: row.category,
    girone: row.girone,
    fetchedAt: row.fetched_at,
    lastError: row.last_error,
    lastErrorAt: row.last_error_at,
  };
}

type FederationDecisionRow = {
  category: FederationDecision["category"];
  external_id: string;
  decision: FederationDecision["decision"];
  match_id: string | null;
  decided_by: string | null;
  decided_at: string;
};
function federationDecisionFromRow(row: FederationDecisionRow): FederationDecision {
  return {
    category: row.category,
    externalId: row.external_id,
    decision: row.decision,
    matchId: row.match_id,
    decidedBy: row.decided_by,
    decidedAt: row.decided_at,
  };
}

type MatchLineupRow = {
  match_id: string;
  sets: SetLineup[] | null;
  updated_by: string | null;
  updated_at: string;
};

function matchLineupFromRow(row: MatchLineupRow): MatchLineup {
  return {
    matchId: row.match_id,
    sets: row.sets ?? [],
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

type MatchScoutRow = {
  match_id: string;
  data: ScoutData;
  version: number;
  updated_by: string | null;
  updated_at: string;
};

function matchScoutFromRow(row: MatchScoutRow): MatchScout {
  return {
    ...row.data,
    // Uno scout salvato prima del punteggio live o dei livelli non ha `publicLive` né `level`: valgono «spento» e «base».
    settings: normalizeSettings(row.data.settings),
    matchId: row.match_id,
    version: row.version,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

type MatchTripRow = {
  match_id: string;
  data: unknown;
  version: number;
  updated_by: string | null;
  updated_at: string;
};

function matchTripFromRow(row: MatchTripRow): MatchTrip {
  return {
    // Un documento rovinato o vecchio non rompe la pagina: si rilegge scartando le parti che non tornano.
    ...normalizeTripData(row.data),
    matchId: row.match_id,
    version: row.version,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

type AthleteContactsRow = {
  athlete_id: string;
  contacts: unknown;
  updated_by: string | null;
  updated_at: string;
};

function athleteContactsFromRow(row: AthleteContactsRow): AthleteContacts {
  return {
    athleteId: row.athlete_id,
    contacts: normalizeContacts(row.contacts),
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

type AthleteFamilyLinkRow = {
  athlete_id: string;
  token: string;
  created_at: string;
  rotated_at: string | null;
};

function athleteFamilyLinkFromRow(row: AthleteFamilyLinkRow): AthleteFamilyLink {
  return { athleteId: row.athlete_id, token: row.token, createdAt: row.created_at, rotatedAt: row.rotated_at };
}

type MatchAvailabilityRow = {
  match_id: string;
  athlete_id: string;
  status: string;
  reason: string | null;
  note: string | null;
  answered_by: string;
  updated_by: string | null;
  updated_at: string;
};

function matchAvailabilityFromRow(row: MatchAvailabilityRow): MatchAvailability {
  return {
    matchId: row.match_id,
    athleteId: row.athlete_id,
    // Il database ammette solo queste due risposte; qualunque altra cosa valga come assenza è meglio che non mostrarla.
    status: row.status === "present" ? "present" : "absent",
    // Un motivo che non è tra quelli previsti vale «nessun motivo»; chi non è «staff» è il genitore.
    reason: (ABSENCE_REASONS as readonly string[]).includes(row.reason ?? "") ? (row.reason as AbsenceReason) : null,
    note: row.note,
    answeredBy: (row.answered_by === "staff" ? "staff" : "parent") satisfies AnsweredBy,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

type MatchPredictionRow = {
  id: string;
  match_id: string;
  staff_id: string;
  set_scores: { us: number; them: number }[] | null;
  tournament_games: TournamentGame[] | null;
  created_at: string;
  updated_at: string;
};

function matchPredictionFromRow(row: MatchPredictionRow): MatchPrediction {
  return {
    id: row.id,
    matchId: row.match_id,
    staffId: row.staff_id,
    setScores: row.set_scores,
    tournamentGames: row.tournament_games,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function staffFromRow(row: StaffRow): StaffMember {
  return {
    id: row.id,
    username: row.username,
    passwordHash: row.password_hash,
    fullName: row.full_name,
    role: row.role,
    mustChangePassword: row.must_change_password,
    hasSeenGuide: row.has_seen_guide,
    allowedPages: row.allowed_pages,
    // Fallback per chi non ha ancora eseguito la migrazione che aggiunge la
    // colonna allowed_teams: senza, Supabase la restituisce undefined e il
    // Centro di controllo va in errore (.includes su undefined).
    allowedTeams: row.allowed_teams ?? TEAMS,
    // Stesso fallback: senza la migrazione che aggiunge hidden_from_admins,
    // Supabase la restituisce undefined — di default un account non è nascosto.
    hiddenFromAdmins: row.hidden_from_admins ?? false,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

type TrainingPlanRow = {
  id: string;
  title: string;
  notes: string | null;
  blocks: PlanBlock[];
  team: TrainingPlan["team"];
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

function trainingPlanFromRow(row: TrainingPlanRow): TrainingPlan {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    blocks: row.blocks ?? [],
    team: row.team,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function trainingPlanToRow(input: TrainingPlanInput) {
  return {
    title: input.title,
    notes: input.notes,
    blocks: input.blocks,
    team: input.team,
  };
}

type TrainingOccurrencePlanRow = {
  id: string;
  training_rule_id: string;
  occurrence_date: string;
  plan_id: string;
  is_public: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

function occurrencePlanFromRow(row: TrainingOccurrencePlanRow): TrainingOccurrencePlan {
  return {
    id: row.id,
    trainingRuleId: row.training_rule_id,
    occurrenceDate: row.occurrence_date,
    planId: row.plan_id,
    isPublic: row.is_public,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

type AthleteRow = {
  id: string;
  full_name: string;
  team: Athlete["team"];
  category: Athlete["category"];
  athlete_group: Athlete["group"];
  u12_13?: boolean | null;
  /** Assente finché la colonna non è stata creata su Supabase. */
  jersey_number?: number | null;
  is_active: boolean;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

type AttendanceSessionRow = {
  id: string;
  training_rule_id: string | null;
  team: AttendanceSession["team"];
  session_date: string;
  title: string;
  location: string;
  records: Record<string, AttendanceSession["records"][string]>;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

function athleteFromRow(row: AthleteRow): Athlete {
  return {
    id: row.id,
    fullName: row.full_name,
    team: row.team,
    category: row.category,
    group: row.athlete_group,
    u1213: row.u12_13 ?? false,
    jerseyNumber: row.jersey_number ?? null,
    isActive: row.is_active,
    notes: row.notes,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** `withJersey` false: si scrive senza il numero di maglia (colonna non ancora creata, vedi isJerseyColumnMissing). */
function athleteToRow(input: AthleteInput, withJersey = true) {
  return {
    full_name: input.fullName,
    team: input.team,
    category: input.category,
    athlete_group: input.group,
    u12_13: input.team === "minivolley" ? input.u1213 : false,
    ...(withJersey ? { jersey_number: input.jerseyNumber } : {}),
    is_active: input.isActive,
    notes: input.notes,
  };
}

type PhysicalTestRow = {
  id: string;
  athlete_id: string;
  team: PhysicalTest["team"];
  test_name: string;
  value: string;
  test_date: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

function physicalTestFromRow(row: PhysicalTestRow): PhysicalTest {
  return {
    id: row.id,
    athleteId: row.athlete_id,
    team: row.team,
    testName: row.test_name,
    value: row.value,
    date: row.test_date,
    notes: row.notes,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function physicalTestToRow(input: PhysicalTestInput) {
  return {
    athlete_id: input.athleteId,
    team: input.team,
    test_name: input.testName,
    value: input.value,
    test_date: input.date,
    notes: input.notes,
  };
}

function attendanceSessionFromRow(row: AttendanceSessionRow): AttendanceSession {
  return {
    id: row.id,
    trainingRuleId: row.training_rule_id,
    team: row.team,
    sessionDate: row.session_date,
    title: row.title,
    location: row.location,
    records: row.records ?? {},
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function attendanceSessionToRow(input: AttendanceSessionInput) {
  return {
    training_rule_id: input.trainingRuleId,
    team: input.team,
    session_date: input.sessionDate,
    title: input.title,
    location: input.location,
    records: input.records,
  };
}

type PushSubscriptionRow = {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  staff_id: string | null;
  team: PushSubscriptionRecord["team"];
  created_at: string;
};

function pushSubscriptionFromRow(row: PushSubscriptionRow): PushSubscriptionRecord {
  return {
    id: row.id,
    endpoint: row.endpoint,
    p256dh: row.p256dh,
    auth: row.auth,
    staffId: row.staff_id,
    team: row.team,
    createdAt: row.created_at,
  };
}

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data == null) throw new Error("Nessun dato restituito da Supabase");
  return result.data;
}

async function readMatchScout(matchId: string): Promise<MatchScout | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("match_scouts").select("*").eq("match_id", matchId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? matchScoutFromRow(data as MatchScoutRow) : null;
}

async function readFamilyLink(athleteId: string): Promise<AthleteFamilyLink | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("athlete_family_links").select("*").eq("athlete_id", athleteId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? athleteFamilyLinkFromRow(data as AthleteFamilyLinkRow) : null;
}

async function readMatchTrip(matchId: string): Promise<MatchTrip | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db.from("match_trips").select("*").eq("match_id", matchId).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? matchTripFromRow(data as MatchTripRow) : null;
}

// Tabellone live (allenamento): un'unica riga fissa, come test_mode_store.
const LIVE_SCORE_ROW_ID = "current";

/** Tabellone live salvato con l'istante del salvataggio, o null se manca o è
 * più vecchio di LIVE_SCORE_TTL_MS. */
async function readLiveScoreSnapshot(): Promise<{ state: LiveScoreState; updatedAt: string } | null> {
  const db = getSupabaseAdmin();
  const { data, error } = await db
    .from("live_score_state")
    .select("data, updated_at")
    .eq("id", LIVE_SCORE_ROW_ID)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const age = Date.now() - new Date(data.updated_at as string).getTime();
  if (age > LIVE_SCORE_TTL_MS) {
    // Oltre le 3 ore non va solo ignorato: la riga va cancellata subito,
    // altrimenti resterebbe a occupare spazio su Supabase finché
    // qualcuno non riapre lo strumento (vedi LIVE_SCORE_TTL_MS).
    await db.from("live_score_state").delete().eq("id", LIVE_SCORE_ROW_ID);
    return null;
  }
  return { state: data.data as LiveScoreState, updatedAt: data.updated_at as string };
}

export const supabaseRepo: Repo = {
  async listTrainings(filter?: TrainingFilter) {
    const db = getSupabaseAdmin();
    let query = db.from("training_sessions").select("*").order("start_time", { ascending: true });
    if (filter?.team) query = query.eq("team", filter.team);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as TrainingRow[]).map(trainingFromRow);
  },
  async getTraining(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("training_sessions").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? trainingFromRow(data as TrainingRow) : null;
  },
  async createTraining(input, createdBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("training_sessions")
      .insert({ ...trainingToRow(input), created_by: createdBy })
      .select("*")
      .single();
    return trainingFromRow(unwrap(result) as TrainingRow);
  },
  async updateTraining(id, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("training_sessions")
      .update({ ...trainingToRow(input), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    return trainingFromRow(unwrap(result) as TrainingRow);
  },
  async setTrainingOccurrenceOverrides(id, overrides) {
    const db = getSupabaseAdmin();
    // Solo questa colonna: il resto della regola (e i salvataggi del form
    // principale, che non la toccano mai) restano indipendenti.
    const result = await db
      .from("training_sessions")
      .update({ occurrence_overrides: overrides, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    return trainingFromRow(unwrap(result) as TrainingRow);
  },
  async deleteTraining(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("training_sessions").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listMatches(filter?: MatchFilter) {
    const db = getSupabaseAdmin();
    let query = db.from("matches").select("*").order("match_date", { ascending: true });
    if (filter?.category) query = query.eq("category", filter.category);
    if (filter?.from) query = query.gte("match_date", `${filter.from}T00:00:00`);
    if (filter?.to) query = query.lte("match_date", `${filter.to}T23:59:59`);
    if (filter?.team) query = query.eq("team", filter.team);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as MatchRow[]).map(matchFromRow);
  },
  async getMatch(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("matches").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? matchFromRow(data as MatchRow) : null;
  },
  async createMatch(input, createdBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("matches")
      .insert({ ...matchToRow(input), created_by: createdBy })
      .select("*")
      .single();
    return matchFromRow(unwrap(result) as MatchRow);
  },
  async updateMatch(id, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("matches")
      .update({ ...matchToRow(input), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    return matchFromRow(unwrap(result) as MatchRow);
  },
  async deleteMatch(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("matches").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listFederationSources() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("federation_sources").select("*");
    if (error) throw new Error(error.message);
    const saved = (data as FederationSourceRow[]).map(federationSourceFromRow);
    return CATEGORIES.map(
      (category) =>
        saved.find((src) => src.category === category) ?? { ...DEFAULT_FEDERATION_SOURCES[category], updatedAt: null },
    );
  },
  async saveFederationSource(category, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("federation_sources")
      .upsert(
        {
          category,
          url: input.url,
          team_aliases: input.teamAliases,
          enabled: input.enabled,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "category" },
      )
      .select()
      .single();
    return federationSourceFromRow(unwrap(result) as FederationSourceRow);
  },
  async listFederationSnapshots() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("federation_snapshots").select("*");
    if (error) throw new Error(error.message);
    return (data as FederationSnapshotRow[]).map(federationSnapshotFromRow);
  },
  async saveFederationSnapshot(snapshot) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("federation_snapshots").upsert(
      {
        category: snapshot.category,
        girone: snapshot.girone,
        fetched_at: snapshot.fetchedAt,
        last_error: snapshot.lastError,
        last_error_at: snapshot.lastErrorAt,
      },
      { onConflict: "category" },
    );
    if (error) throw new Error(error.message);
  },
  async listFederationDecisions() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("federation_decisions").select("*");
    if (error) throw new Error(error.message);
    return (data as FederationDecisionRow[]).map(federationDecisionFromRow);
  },
  async setFederationDecision(input) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("federation_decisions").upsert(
      {
        category: input.category,
        external_id: input.externalId,
        decision: input.decision,
        match_id: input.matchId,
        decided_by: input.decidedBy,
        decided_at: new Date().toISOString(),
      },
      { onConflict: "category,external_id" },
    );
    if (error) throw new Error(error.message);
  },
  async clearFederationDecision(category, externalId) {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("federation_decisions")
      .delete()
      .eq("category", category)
      .eq("external_id", externalId);
    if (error) throw new Error(error.message);
  },
  async listMatchLineups() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("match_lineups").select("*");
    if (error) throw new Error(error.message);
    return (data as MatchLineupRow[]).map(matchLineupFromRow);
  },
  async getMatchLineup(matchId) {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("match_lineups")
      .select("*")
      .eq("match_id", matchId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? matchLineupFromRow(data as MatchLineupRow) : null;
  },
  async saveMatchLineup(matchId, input: MatchLineupInput, updatedBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("match_lineups")
      .upsert(
        { match_id: matchId, sets: input.sets, updated_by: updatedBy, updated_at: new Date().toISOString() },
        { onConflict: "match_id" },
      )
      .select("*")
      .single();
    return matchLineupFromRow(unwrap(result) as MatchLineupRow);
  },

  async listMatchScouts() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("match_scouts").select("*");
    if (error) throw new Error(error.message);
    return (data as MatchScoutRow[]).map(matchScoutFromRow);
  },
  async getMatchScout(matchId) {
    return readMatchScout(matchId);
  },
  async saveMatchScout(matchId, input, updatedBy, baseVersion) {
    const db = getSupabaseAdmin();
    const now = new Date().toISOString();
    const insertFirst = async (): Promise<SaveMatchScoutResult> => {
      const { data, error } = await db
        .from("match_scouts")
        .insert({ match_id: matchId, data: input, version: 1, updated_by: updatedBy, updated_at: now })
        .select("*")
        .single();
      if (!error) return { ok: true, scout: matchScoutFromRow(data as MatchScoutRow) };
      // 23505 = esiste già: qualcun altro ha creato lo scout prima di noi.
      if (error.code === "23505") return { ok: false, current: await readMatchScout(matchId) };
      throw new Error(error.message);
    };
    if (baseVersion === null) return insertFirst();

    // Aggiorna solo se la versione è ancora quella su cui si basava chi salva.
    const { data, error } = await db
      .from("match_scouts")
      .update({ data: input, version: baseVersion + 1, updated_by: updatedBy, updated_at: now })
      .eq("match_id", matchId)
      .eq("version", baseVersion)
      .select("*");
    if (error) throw new Error(error.message);
    if (data && data.length > 0) return { ok: true, scout: matchScoutFromRow(data[0] as MatchScoutRow) };
    const current = await readMatchScout(matchId);
    // Cancellato nel frattempo: si ricrea con quello che c'è sul dispositivo.
    return current ? { ok: false, current } : insertFirst();
  },
  async deleteMatchScout(matchId) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("match_scouts").delete().eq("match_id", matchId);
    if (error) throw new Error(error.message);
  },
  async listMatchTrips() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("match_trips").select("*");
    if (error) throw new Error(error.message);
    return (data as MatchTripRow[]).map(matchTripFromRow);
  },
  async getMatchTrip(matchId) {
    return readMatchTrip(matchId);
  },
  async saveMatchTrip(matchId, input, updatedBy, baseVersion) {
    const db = getSupabaseAdmin();
    const now = new Date().toISOString();
    if (baseVersion === null) {
      const { data, error } = await db
        .from("match_trips")
        .insert({ match_id: matchId, data: input, version: 1, updated_by: updatedBy, updated_at: now })
        .select("*")
        .single();
      if (!error) return { ok: true, trip: matchTripFromRow(data as MatchTripRow) };
      // 23505 = esiste già: qualcun altro ha creato la trasferta prima di noi.
      if (error.code === "23505") return { ok: false, current: await readMatchTrip(matchId) };
      throw new Error(error.message);
    }

    // Aggiorna solo se la versione è ancora quella su cui si basava chi salva.
    const { data, error } = await db
      .from("match_trips")
      .update({ data: input, version: baseVersion + 1, updated_by: updatedBy, updated_at: now })
      .eq("match_id", matchId)
      .eq("version", baseVersion)
      .select("*");
    if (error) throw new Error(error.message);
    if (data && data.length > 0) return { ok: true, trip: matchTripFromRow(data[0] as MatchTripRow) };
    return { ok: false, current: await readMatchTrip(matchId) };
  },
  async deleteMatchTrip(matchId) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("match_trips").delete().eq("match_id", matchId);
    if (error) throw new Error(error.message);
  },
  async listAthleteContacts() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("athlete_contacts").select("*");
    if (error) throw new Error(error.message);
    return (data as AthleteContactsRow[]).map(athleteContactsFromRow);
  },
  async saveAthleteContacts(athleteId, contacts, updatedBy) {
    const db = getSupabaseAdmin();
    // Nessun numero: la riga non serve più.
    if (contacts.length === 0) {
      const { error } = await db.from("athlete_contacts").delete().eq("athlete_id", athleteId);
      if (error) throw new Error(error.message);
      return null;
    }
    const result = await db
      .from("athlete_contacts")
      .upsert(
        { athlete_id: athleteId, contacts, updated_by: updatedBy, updated_at: new Date().toISOString() },
        { onConflict: "athlete_id" },
      )
      .select("*")
      .single();
    return athleteContactsFromRow(unwrap(result) as AthleteContactsRow);
  },

  async listAthleteFamilyLinks() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("athlete_family_links").select("*");
    if (error) throw new Error(error.message);
    return (data as AthleteFamilyLinkRow[]).map(athleteFamilyLinkFromRow);
  },
  async findAthleteByFamilyToken(token) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("athlete_family_links").select("athlete_id").eq("token", token).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    return supabaseRepo.getAthlete((data as { athlete_id: string }).athlete_id);
  },
  async ensureAthleteFamilyLink(athleteId, token) {
    const db = getSupabaseAdmin();
    const existing = await readFamilyLink(athleteId);
    if (existing) return existing;
    const { data, error } = await db.from("athlete_family_links").insert({ athlete_id: athleteId, token }).select("*").single();
    if (!error) return athleteFamilyLinkFromRow(data as AthleteFamilyLinkRow);
    // 23505 = esiste già: un altro dispositivo l'ha creato un attimo prima.
    if (error.code === "23505") {
      const again = await readFamilyLink(athleteId);
      if (again) return again;
    }
    throw new Error(error.message);
  },
  async rotateAthleteFamilyLink(athleteId, token) {
    const db = getSupabaseAdmin();
    const existing = await readFamilyLink(athleteId);
    if (!existing) return supabaseRepo.ensureAthleteFamilyLink(athleteId, token);
    const result = await db
      .from("athlete_family_links")
      .update({ token, rotated_at: new Date().toISOString() })
      .eq("athlete_id", athleteId)
      .select("*")
      .single();
    return athleteFamilyLinkFromRow(unwrap(result) as AthleteFamilyLinkRow);
  },
  async listMatchAvailability(filter) {
    if (filter?.matchIds && filter.matchIds.length === 0) return [];
    const db = getSupabaseAdmin();
    let query = db.from("match_availability").select("*");
    if (filter?.matchIds) query = query.in("match_id", filter.matchIds);
    if (filter?.athleteId) query = query.eq("athlete_id", filter.athleteId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as MatchAvailabilityRow[]).map(matchAvailabilityFromRow);
  },
  async setMatchAvailability(input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("match_availability")
      .upsert(
        {
          match_id: input.matchId,
          athlete_id: input.athleteId,
          status: input.status,
          reason: input.reason,
          note: input.note,
          answered_by: input.answeredBy,
          updated_by: input.updatedBy,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "match_id,athlete_id" },
      )
      .select("*")
      .single();
    return matchAvailabilityFromRow(unwrap(result) as MatchAvailabilityRow);
  },
  async clearMatchAvailability(matchId, athleteId) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("match_availability").delete().eq("match_id", matchId).eq("athlete_id", athleteId);
    if (error) throw new Error(error.message);
  },

  async getPublicLiveScout() {
    const db = getSupabaseAdmin();
    const since = new Date(Date.now() - LIVE_SCORE_TTL_MS).toISOString();
    // Si scarica la riga intera solo se il punteggio live è acceso: di norma nessuna riga, una durante una partita.
    const { data, error } = await db
      .from("match_scouts")
      .select("*")
      .eq("data->settings->>publicLive", "true")
      .gte("updated_at", since)
      .order("updated_at", { ascending: false })
      .limit(1);
    if (error) throw new Error(error.message);
    const row = (data as MatchScoutRow[] | null)?.[0];
    if (!row) return null;
    const scout = matchScoutFromRow(row);
    const match = await supabaseRepo.getMatch(scout.matchId);
    return match ? { scout, match } : null;
  },

  async listPredictions(filter?: { matchId?: string }) {
    const db = getSupabaseAdmin();
    let query = db.from("match_predictions").select("*");
    if (filter?.matchId) query = query.eq("match_id", filter.matchId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as MatchPredictionRow[]).map(matchPredictionFromRow);
  },
  async getPrediction(matchId, staffId) {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("match_predictions")
      .select("*")
      .eq("match_id", matchId)
      .eq("staff_id", staffId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? matchPredictionFromRow(data as MatchPredictionRow) : null;
  },
  async upsertPrediction(matchId, staffId, input: MatchPredictionInput) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("match_predictions")
      .upsert(
        {
          match_id: matchId,
          staff_id: staffId,
          set_scores: input.setScores,
          tournament_games: input.tournamentGames,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "match_id,staff_id" },
      )
      .select("*")
      .single();
    return matchPredictionFromRow(unwrap(result) as MatchPredictionRow);
  },

  async listAllStaffGrants() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("staff_permissions").select("staff_id, resource, action, scope");
    if (error) throw new Error(error.message);
    const out: Record<string, string[]> = {};
    for (const row of (data ?? []) as { staff_id: string; resource: string; action: string; scope: string }[]) {
      (out[row.staff_id] ??= []).push(`${row.resource}:${row.action}:${row.scope}`);
    }
    return out;
  },
  async getStaffGrants(staffId) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("staff_permissions").select("resource, action, scope").eq("staff_id", staffId);
    if (error) throw new Error(error.message);
    return ((data ?? []) as { resource: string; action: string; scope: string }[]).map((row) => `${row.resource}:${row.action}:${row.scope}`);
  },
  async replaceStaffGrants(input) {
    const db = getSupabaseAdmin();
    const before = (await supabaseRepo.getStaffGrants(input.staffId)).sort();
    const after = [...new Set(input.grants)].sort();
    const beforeSet = new Set(before);
    const afterSet = new Set(after);
    // Prima si aggiunge, poi si toglie: se qualcosa si interrompe a metà, la persona non resta mai con meno del necessario di quanto
    // previsto per errore (e il registro, scritto per ultimo, non descrive una modifica non avvenuta).
    const toAdd = after.filter((g) => !beforeSet.has(g)).map((g) => {
      const [resource, action, scope] = g.split(":");
      return { staff_id: input.staffId, resource, action, scope, created_by: input.actorId };
    });
    if (toAdd.length > 0) {
      const { error } = await db.from("staff_permissions").insert(toAdd);
      if (error) throw new Error(error.message);
    }
    for (const g of before.filter((x) => !afterSet.has(x))) {
      const [resource, action, scope] = g.split(":");
      const { error } = await db.from("staff_permissions").delete().eq("staff_id", input.staffId).eq("resource", resource).eq("action", action).eq("scope", scope);
      if (error) throw new Error(error.message);
    }
    const { error: logError } = await db.from("permission_audit_log").insert({
      actor_id: input.actorId,
      actor_label: input.actorLabel,
      subject_staff_id: input.staffId,
      subject_label: input.subjectLabel,
      kind: input.kind,
      copied_from: input.copiedFrom ?? null,
      before_snapshot: { grants: before },
      after_snapshot: { grants: after },
    });
    if (logError) throw new Error(logError.message);
  },
  async listPermissionLog(staffId, limit) {
    const db = getSupabaseAdmin();
    let query = db.from("permission_audit_log").select("*").order("id", { ascending: false }).limit(limit);
    if (staffId !== null) query = query.eq("subject_staff_id", staffId);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[]).map((row): PermissionLogEntry => ({
      id: Number(row.id),
      at: String(row.at),
      actorId: (row.actor_id as string | null) ?? null,
      actorLabel: (row.actor_label as string | null) ?? null,
      subjectStaffId: (row.subject_staff_id as string | null) ?? null,
      subjectLabel: (row.subject_label as string | null) ?? null,
      kind: String(row.kind),
      copiedFrom: (row.copied_from as string | null) ?? null,
      before: ((row.before_snapshot as { grants?: string[] } | null)?.grants ?? null),
      after: ((row.after_snapshot as { grants?: string[] } | null)?.grants ?? null),
    }));
  },

  async listStaff() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("staff").select("*").order("username", { ascending: true });
    if (error) throw new Error(error.message);
    return (data as StaffRow[]).map(staffFromRow);
  },
  async getStaffById(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("staff").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? staffFromRow(data as StaffRow) : null;
  },
  async getStaffByUsername(username) {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("staff")
      .select("*")
      // ILIKE: lo stesso nome utente con maiuscole o minuscole diverse (sul telefono la prima lettera si alza da sola). I
      // caratteri jolly vanno protetti: «m_rossi» deve trovare solo m_rossi, non anche mxrossi.
      .ilike("username", escapeLikePattern(username))
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? staffFromRow(data as StaffRow) : null;
  },
  async createStaff(input: NewStaffInput) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("staff")
      .insert({
        username: input.username,
        password_hash: input.passwordHash,
        full_name: input.fullName,
        role: input.role,
        must_change_password: input.mustChangePassword,
        allowed_pages: input.allowedPages,
        allowed_teams: input.allowedTeams,
        created_by: input.createdBy,
      })
      .select("*")
      .single();
    return staffFromRow(unwrap(result) as StaffRow);
  },
  async updateStaffProfile(id, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("staff")
      .update({ username: input.username, full_name: input.fullName, hidden_from_admins: input.hiddenFromAdmins })
      .eq("id", id)
      .select("*")
      .single();
    return staffFromRow(unwrap(result) as StaffRow);
  },
  async setStaffPassword(id, passwordHash, mustChangePassword) {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("staff")
      .update({ password_hash: passwordHash, must_change_password: mustChangePassword })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },
  async updateStaffPermissions(id, input) {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("staff")
      .update({ allowed_pages: input.allowedPages, allowed_teams: input.allowedTeams })
      .eq("id", id);
    if (error) throw new Error(error.message);
  },
  async markGuideSeen(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("staff").update({ has_seen_guide: true }).eq("id", id);
    if (error) throw new Error(error.message);
  },
  async deleteStaff(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("staff").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listTrainingPlans(filter?: TeamFilter) {
    const db = getSupabaseAdmin();
    let query = db.from("training_plans").select("*").order("created_at", { ascending: false });
    if (filter?.team) query = query.eq("team", filter.team);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as TrainingPlanRow[]).map(trainingPlanFromRow);
  },
  async getTrainingPlan(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("training_plans").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? trainingPlanFromRow(data as TrainingPlanRow) : null;
  },
  async createTrainingPlan(input, createdBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("training_plans")
      .insert({ ...trainingPlanToRow(input), created_by: createdBy })
      .select("*")
      .single();
    return trainingPlanFromRow(unwrap(result) as TrainingPlanRow);
  },
  async updateTrainingPlan(id, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("training_plans")
      .update({ ...trainingPlanToRow(input), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    return trainingPlanFromRow(unwrap(result) as TrainingPlanRow);
  },
  async deleteTrainingPlan(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("training_plans").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listTrainingOccurrencePlans() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("training_occurrence_plans").select("*");
    if (error) throw new Error(error.message);
    return (data as TrainingOccurrencePlanRow[]).map(occurrencePlanFromRow);
  },
  async getTrainingOccurrencePlan(trainingRuleId, occurrenceDate) {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("training_occurrence_plans")
      .select("*")
      .eq("training_rule_id", trainingRuleId)
      .eq("occurrence_date", occurrenceDate)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? occurrencePlanFromRow(data as TrainingOccurrencePlanRow) : null;
  },
  async setTrainingOccurrencePlan(trainingRuleId, occurrenceDate, planId, isPublic, createdBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("training_occurrence_plans")
      .upsert(
        {
          training_rule_id: trainingRuleId,
          occurrence_date: occurrenceDate,
          plan_id: planId,
          is_public: isPublic,
          created_by: createdBy,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "training_rule_id,occurrence_date" },
      )
      .select("*")
      .single();
    return occurrencePlanFromRow(unwrap(result) as TrainingOccurrencePlanRow);
  },
  async removeTrainingOccurrencePlan(trainingRuleId, occurrenceDate) {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("training_occurrence_plans")
      .delete()
      .eq("training_rule_id", trainingRuleId)
      .eq("occurrence_date", occurrenceDate);
    if (error) throw new Error(error.message);
  },

  async listAthletes(filter?: TeamFilter) {
    const db = getSupabaseAdmin();
    let query = db.from("athletes").select("*").order("full_name", { ascending: true });
    if (filter?.team) query = query.eq("team", filter.team);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as AthleteRow[]).map(athleteFromRow);
  },
  async getAthlete(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("athletes").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? athleteFromRow(data as AthleteRow) : null;
  },
  async createAthlete(input, createdBy) {
    const db = getSupabaseAdmin();
    const insert = (withJersey: boolean) =>
      db
        .from("athletes")
        .insert({ ...athleteToRow(input, withJersey), created_by: createdBy })
        .select("*")
        .single();
    let result = await insert(true);
    // Colonna del numero di maglia non ancora creata: si salva comunque, senza numero.
    if (result.error && isJerseyColumnMissing(result.error.message)) result = await insert(false);
    return athleteFromRow(unwrap(result) as AthleteRow);
  },
  async createAthletesBulk(inputs, createdBy) {
    if (inputs.length === 0) return [];
    const db = getSupabaseAdmin();
    const insert = (withJersey: boolean) =>
      db
        .from("athletes")
        .insert(inputs.map((input) => ({ ...athleteToRow(input, withJersey), created_by: createdBy })))
        .select("*");
    let result = await insert(true);
    if (result.error && isJerseyColumnMissing(result.error.message)) result = await insert(false);
    if (result.error) throw new Error(result.error.message);
    return (result.data as AthleteRow[]).map(athleteFromRow);
  },
  async updateAthlete(id, input) {
    const db = getSupabaseAdmin();
    const update = (withJersey: boolean) =>
      db
        .from("athletes")
        .update({ ...athleteToRow(input, withJersey), updated_at: new Date().toISOString() })
        .eq("id", id)
        .select("*")
        .single();
    let result = await update(true);
    if (result.error && isJerseyColumnMissing(result.error.message)) result = await update(false);
    return athleteFromRow(unwrap(result) as AthleteRow);
  },
  async deleteAthlete(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("athletes").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listAttendanceSessions(filter?: TeamFilter) {
    const db = getSupabaseAdmin();
    let query = db.from("attendance_sessions").select("*").order("session_date", { ascending: false });
    if (filter?.team) query = query.eq("team", filter.team);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as AttendanceSessionRow[]).map(attendanceSessionFromRow);
  },
  async getAttendanceSession(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("attendance_sessions")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? attendanceSessionFromRow(data as AttendanceSessionRow) : null;
  },
  async getAttendanceSessionByOccurrence(trainingRuleId, sessionDate) {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("attendance_sessions")
      .select("*")
      .eq("training_rule_id", trainingRuleId)
      .eq("session_date", sessionDate)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? attendanceSessionFromRow(data as AttendanceSessionRow) : null;
  },
  async createAttendanceSession(input, createdBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("attendance_sessions")
      .insert({ ...attendanceSessionToRow(input), created_by: createdBy })
      .select("*")
      .single();
    return attendanceSessionFromRow(unwrap(result) as AttendanceSessionRow);
  },
  async updateAttendanceSession(id, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("attendance_sessions")
      .update({ ...attendanceSessionToRow(input), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    return attendanceSessionFromRow(unwrap(result) as AttendanceSessionRow);
  },
  async deleteAttendanceSession(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("attendance_sessions").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async listPhysicalTests(filter?: TeamFilter) {
    const db = getSupabaseAdmin();
    let query = db.from("physical_tests").select("*").order("test_date", { ascending: false });
    if (filter?.team) query = query.eq("team", filter.team);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as PhysicalTestRow[]).map(physicalTestFromRow);
  },
  async getPhysicalTest(id) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("physical_tests").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? physicalTestFromRow(data as PhysicalTestRow) : null;
  },
  async createPhysicalTest(input, createdBy) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("physical_tests")
      .insert({ ...physicalTestToRow(input), created_by: createdBy })
      .select("*")
      .single();
    return physicalTestFromRow(unwrap(result) as PhysicalTestRow);
  },
  async updatePhysicalTest(id, input) {
    const db = getSupabaseAdmin();
    const result = await db
      .from("physical_tests")
      .update({ ...physicalTestToRow(input), updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    return physicalTestFromRow(unwrap(result) as PhysicalTestRow);
  },
  async deletePhysicalTest(id) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("physical_tests").delete().eq("id", id);
    if (error) throw new Error(error.message);
  },

  async getAppSetting(key) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("app_settings").select("value").eq("key", key).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as { value: string } | null)?.value ?? null;
  },
  async getAppSettings(keys) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("app_settings").select("key, value").in("key", keys);
    if (error) throw new Error(error.message);
    const found = new Map(((data ?? []) as { key: string; value: string }[]).map((row) => [row.key, row.value]));
    return Object.fromEntries(keys.map((key) => [key, found.get(key) ?? null]));
  },
  async setAppSetting(key, value) {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("app_settings")
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
  },

  // Regole delle segnalazioni dei genitori e scelte a mano per partita: tra le impostazioni del sito, una chiave per ognuna.
  async getReportingRules() {
    return parseReportingRules(await supabaseRepo.getAppSetting(REPORTING_RULES_KEY));
  },
  async saveReportingRules(rules) {
    await supabaseRepo.setAppSetting(REPORTING_RULES_KEY, serializeReportingRules(rules));
  },
  async listMatchReporting(matchIds) {
    if (matchIds && matchIds.length === 0) return [];
    const db = getSupabaseAdmin();
    const query = db.from("app_settings").select("key, value");
    // Nel LIKE il «_» del prefisso vale «un carattere qualsiasi»: innocuo, ogni chiave trovata si rilegge e si controlla comunque.
    const { data, error } = await (matchIds ? query.in("key", matchIds.map(matchReportingKey)) : query.like("key", `${MATCH_REPORTING_PREFIX}%`));
    if (error) throw new Error(error.message);
    return (data as { key: string; value: string }[])
      .map((row) => parseMatchReporting(row.key.slice(MATCH_REPORTING_PREFIX.length), row.value))
      .filter((setting): setting is MatchReporting => setting !== null);
  },
  async saveMatchReporting(setting) {
    await supabaseRepo.setAppSetting(matchReportingKey(setting.matchId), serializeMatchReporting(setting));
  },
  async clearMatchReporting(matchId) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("app_settings").delete().eq("key", matchReportingKey(matchId));
    if (error) throw new Error(error.message);
  },

  // Certificati medici: tra le impostazioni del sito, una chiave per atleta.
  async listMedicalCertificates() {
    const db = getSupabaseAdmin();
    // Nel LIKE il «_» del prefisso vale «un carattere qualsiasi»: innocuo, ogni chiave trovata si rilegge e si controlla comunque.
    const { data, error } = await db.from("app_settings").select("key, value").like("key", `${CERTIFICATE_PREFIX}%`);
    if (error) throw new Error(error.message);
    return (data as { key: string; value: string }[])
      .map((row) => parseCertificate(row.key.slice(CERTIFICATE_PREFIX.length), row.value))
      .filter((certificate): certificate is MedicalCertificate => certificate !== null);
  },
  async getMedicalCertificate(athleteId) {
    return parseCertificate(athleteId, await supabaseRepo.getAppSetting(certificateKey(athleteId)));
  },
  async saveMedicalCertificate(certificate) {
    await supabaseRepo.setAppSetting(certificateKey(certificate.athleteId), serializeCertificate(certificate));
  },
  async clearMedicalCertificate(athleteId) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("app_settings").delete().eq("key", certificateKey(athleteId));
    if (error) throw new Error(error.message);
  },

  // Foto dei certificati: un contenitore privato dello Storage (mai pubblico: si leggono solo da qui, con la chiave di servizio),
  // un file per atleta. Il contenitore lo crea il sito alla prima foto, così non serve niente da fare su Supabase.
  async saveCertificatePhoto(athleteId, data, contentType) {
    const db = getSupabaseAdmin();
    const upload = () => db.storage.from(PHOTO_BUCKET).upload(athleteId, data, { contentType, upsert: true, cacheControl: "0" });
    let { error } = await upload();
    if (error && /bucket not found/i.test(error.message)) {
      const created = await db.storage.createBucket(PHOTO_BUCKET, {
        public: false,
        fileSizeLimit: PHOTO_MAX_BYTES,
        allowedMimeTypes: [...PHOTO_TYPES],
      });
      if (created.error && !/already exists/i.test(created.error.message)) throw new Error(created.error.message);
      ({ error } = await upload());
    }
    if (error) throw new Error(error.message);
  },
  async getCertificatePhoto(athleteId) {
    const db = getSupabaseAdmin();
    const { data, error } = await db.storage.from(PHOTO_BUCKET).download(athleteId);
    if (error) {
      // Né il contenitore né il file: nessuna foto.
      if (/not found/i.test(error.message) || (error as { status?: number }).status === 404) return null;
      throw new Error(error.message);
    }
    return { contentType: data.type || "image/jpeg", data: new Uint8Array(await data.arrayBuffer()) };
  },
  async deleteCertificatePhoto(athleteId) {
    const db = getSupabaseAdmin();
    const { error } = await db.storage.from(PHOTO_BUCKET).remove([athleteId]);
    if (error && !/not found/i.test(error.message)) throw new Error(error.message);
  },

  async listPushSubscriptions() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("push_subscriptions").select("*");
    if (error) throw new Error(error.message);
    return (data as PushSubscriptionRow[]).map(pushSubscriptionFromRow);
  },
  async upsertPushSubscription(input) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("push_subscriptions").upsert(
      {
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        team: input.team,
        ...(input.staffId !== undefined ? { staff_id: input.staffId } : {}),
      },
      { onConflict: "endpoint" },
    );
    if (error) throw new Error(error.message);
  },
  async deletePushSubscriptionByEndpoint(endpoint) {
    const db = getSupabaseAdmin();
    const { error } = await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
    if (error) throw new Error(error.message);
  },

  async getLiveScoreState() {
    return (await readLiveScoreSnapshot())?.state ?? null;
  },
  async getLiveScoreSnapshot() {
    return readLiveScoreSnapshot();
  },
  async saveLiveScoreState(state: LiveScoreState) {
    const db = getSupabaseAdmin();
    const { error } = await db
      .from("live_score_state")
      .upsert({ id: LIVE_SCORE_ROW_ID, data: state, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
  },
  async clearLiveScoreState() {
    const db = getSupabaseAdmin();
    const { error } = await db.from("live_score_state").delete().eq("id", LIVE_SCORE_ROW_ID);
    if (error) throw new Error(error.message);
  },

  async getStorageOverview() {
    const db = getSupabaseAdmin();
    const { data, error } = await db.rpc("table_sizes");
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as { table_name: string; row_estimate: number; total_bytes: number }[];
    return {
      tables: rows.map((row) => ({
        table: row.table_name,
        rowCount: row.row_estimate,
        sizeBytes: row.total_bytes,
      })),
      generatedAt: new Date().toISOString(),
    };
  },
};
