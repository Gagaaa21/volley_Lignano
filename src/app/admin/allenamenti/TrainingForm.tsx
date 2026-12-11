"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea, FieldError, FieldHint, FormActions, FormSection, RadioSegment, Toggle } from "@/components/ui/Field";
import { QuickChips } from "@/components/forms/QuickChips";
import { WeekdayPicker } from "@/components/forms/WeekdayPicker";
import { cn } from "@/lib/cn";
import { trainingDotClass, TRAINING_COLOR_LABELS } from "@/lib/category";
import { ConvokedPicker } from "@/components/forms/ConvokedPicker";
import { saveTrainingAction, type TrainingFormState } from "./actions";
import { DEFAULT_TRAINING_COLOR, TRAINING_COLORS, type Category, type TrainingAgeGroup, type TrainingColor, type TrainingRepeat, type TrainingRule, type TrainingTeam } from "@/lib/types";
import { clockTimePlusMinutes, minutesBetween, quickDates } from "@/lib/quickDates";
import { todayIso } from "@/lib/today";

const initialState: TrainingFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending}>
      <Save className="h-4 w-4" />
      {pending ? "Salvataggio…" : "Salva allenamento"}
    </Button>
  );
}

/** Orari di inizio e durate più comuni, da proporre con un tocco. */
const START_TIMES = ["17:00", "17:30", "18:00", "18:30", "19:00"];
const DURATIONS = [
  { key: "60", label: "1 ora" },
  { key: "90", label: "1 ora e mezza" },
  { key: "120", label: "2 ore" },
];

export function TrainingForm({
  training,
  team = "u14u15",
  allowTournament = false,
  defaultIsTournament = false,
  athletes = [],
}: {
  /** Atlete attive della squadra, per scegliere chi è convocato. */
  athletes?: { id: string; fullName: string; category?: Category | null; u1213?: boolean }[];
  training?: TrainingRule;
  team?: TrainingTeam;
  allowTournament?: boolean;
  defaultIsTournament?: boolean;
}) {
  const [state, formAction] = useActionState(saveTrainingAction, initialState);
  const values = state.values;
  const [repeat, setRepeat] = useState<TrainingRepeat>(
    (values?.repeat as TrainingRepeat | undefined) ??
      training?.repeat ??
      (defaultIsTournament ? "once" : "weekly"),
  );
  const teamOfRule = training?.team ?? team;
  // La categoria si sceglie solo nel calendario U14/U15 (U14/15 = squadra grande, U12/13 = gruppo piccolo con convocate).
  const [ageGroup, setAgeGroup] = useState<TrainingAgeGroup>(
    teamOfRule === "minivolley"
      ? "u14u15"
      : values?.ageGroup === "u1213" || (!values && training?.ageGroup === "u1213")
        ? "u1213"
        : "u14u15",
  );
  const convocable = athletes.filter((a) => a.u1213);
  const [color, setColor] = useState<TrainingColor>(
    (values?.color as TrainingColor | undefined) ?? training?.color ?? DEFAULT_TRAINING_COLOR,
  );
  const todayStr = todayIso();
  // Orari e data sono campi veri (si possono scrivere a mano); le scelte rapide li cambiano. Dopo un errore tornano com'erano.
  const [startTime, setStartTime] = useState(values?.startTime || training?.startTime || "18:30");
  const [endTime, setEndTime] = useState(values?.endTime || training?.endTime || "20:30");
  const [startDate, setStartDate] = useState(values?.startDate || training?.startDate || todayStr);
  const duration = minutesBetween(startTime, endTime);
  // Cambiando l'inizio la fine si sposta con lui (la durata resta): chi ha scelto «1 ora e mezza» non deve rifare il conto.
  const pickStart = (time: string) => {
    const length = duration ?? 120;
    setStartTime(time);
    const end = clockTimePlusMinutes(time, length);
    if (end) setEndTime(end);
  };

  return (
    <form action={formAction} noValidate>
      {training && <input type="hidden" name="id" value={training.id} />}
      <input type="hidden" name="team" value={teamOfRule} />
      {teamOfRule === "minivolley" && <input type="hidden" name="ageGroup" value="u14u15" />}

      {teamOfRule === "u14u15" && (
        <FormSection title="Categoria" description="Per chi è questo allenamento.">
          <RadioSegment
            name="ageGroup"
            value={ageGroup}
            onChange={setAgeGroup}
            options={[
              { value: "u14u15", label: "U14/15" },
              { value: "u1213", label: "U12/13" },
            ]}
          />
          <FieldHint>
            {ageGroup === "u1213"
              ? "Gruppo piccolo: scegli sotto chi è convocata, nelle presenze compariranno solo loro."
              : "Tutta la squadra U14/U15: non serve convocare nessuno."}
          </FieldHint>
        </FormSection>
      )}

      <FormSection title="Informazioni" description="Come compare nel calendario pubblico.">
        <div>
          <Label htmlFor="title">Titolo</Label>
          <Input id="title" name="title" defaultValue={values?.title ?? training?.title ?? "Allenamento"} required />
        </div>

        <div>
          <Label htmlFor="location">Luogo</Label>
          <Input
            id="location"
            name="location"
            defaultValue={values?.location ?? training?.location}
            placeholder="Es. Palestra Comunale, Lignano Sabbiadoro"
            required
          />
        </div>

        <div>
          <Label>Colore</Label>
          <div className="flex flex-wrap gap-2">
            {TRAINING_COLORS.map((c) => (
              <label
                key={c}
                className="relative cursor-pointer rounded-full p-0.5 ring-offset-2 ring-offset-card transition-shadow has-[:checked]:ring-2 has-[:checked]:ring-foreground/70 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
              >
                <input
                  type="radio"
                  name="color"
                  value={c}
                  checked={color === c}
                  onChange={() => setColor(c)}
                  aria-label={TRAINING_COLOR_LABELS[c]}
                  className="sr-only"
                />
                <span
                  className={cn("flex h-8 w-8 items-center justify-center rounded-full", trainingDotClass(c))}
                  title={TRAINING_COLOR_LABELS[c]}
                >
                  {color === c && <Check className="h-4 w-4 text-white" />}
                </span>
              </label>
            ))}
          </div>
          <FieldHint>Per distinguere questo allenamento dagli altri sul calendario.</FieldHint>
        </div>
      </FormSection>

      <FormSection title="Quando" description="Ogni settimana nei giorni scelti, oppure una volta sola.">
        <div>
          <Label>Ripetizione</Label>
          <RadioSegment
            name="repeat"
            value={repeat}
            onChange={setRepeat}
            options={[
              { value: "weekly", label: "Settimanale" },
              { value: "once", label: "Singolo giorno" },
            ]}
          />
        </div>

        {repeat === "weekly" ? (
          <div>
            <Label>Giorni della settimana</Label>
            <WeekdayPicker selected={values?.weekdays ?? training?.weekdays} />
          </div>
        ) : null}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="startTime">Ora inizio</Label>
            <Input
              id="startTime"
              name="startTime"
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="endTime">Ora fine</Label>
            <Input
              id="endTime"
              name="endTime"
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
        </div>
        <div>
          <QuickChips
            name="startTime"
            label="Inizio"
            chips={START_TIMES.map((time) => ({ key: time, label: time }))}
            selectedKey={startTime}
            onPick={pickStart}
          />
          <QuickChips
            name="duration"
            label="Durata"
            chips={DURATIONS}
            selectedKey={duration === null ? null : String(duration)}
            onPick={(minutes) => {
              const end = clockTimePlusMinutes(startTime, Number(minutes));
              if (end) setEndTime(end);
            }}
          />
        </div>

        {repeat === "once" ? (
          <div>
            <Label htmlFor="startDate">Data</Label>
            <Input
              id="startDate"
              name="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
            />
            <QuickChips
              name="startDate"
              label="Giorno"
              chips={quickDates(todayStr).map(({ label, date }) => ({ key: date, label }))}
              selectedKey={startDate}
              onPick={setStartDate}
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="startDate">Valido dal</Label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="endDate">Fino al (opzionale)</Label>
              <Input id="endDate" name="endDate" type="date" defaultValue={values?.endDate ?? training?.endDate ?? ""} />
            </div>
          </div>
        )}
        {repeat === "weekly" && <FieldHint>Lascia vuota la data di fine per un allenamento senza scadenza.</FieldHint>}
      </FormSection>

      {teamOfRule === "u14u15" && ageGroup === "u1213" && (
        <FormSection
          title="Chi è convocato"
          description="Scegli le atlete (o un'intera categoria con un tocco): nelle presenze compariranno solo loro. Senza nessuna spunta non è convocata nessuna."
        >
          {convocable.length > 0 ? (
            <ConvokedPicker
              athletes={convocable}
              initial={values?.convokedAthleteIds ?? training?.convokedAthleteIds ?? []}
            />
          ) : (
            <FieldHint>
              Nessuna atleta segnata U12/13: si segna dalla scheda dell&apos;atleta del Minivolley (opzione «U12/13»).
            </FieldHint>
          )}
        </FormSection>
      )}

      <FormSection title="Altro">
        <div>
          <Label htmlFor="notes">Note (opzionale)</Label>
          <Textarea
            id="notes"
            name="notes"
            defaultValue={values?.notes ?? training?.notes ?? ""}
            placeholder="Es. Portare ginocchiere, lavoro su battuta e ricezione…"
          />
        </div>

        <div className="space-y-2">
          {allowTournament && (
            <Toggle
              name="isTournament"
              label="Torneo"
              description="Giornata multi-club, senza un avversario singolo."
              defaultChecked={values?.isTournament ?? training?.isTournament ?? defaultIsTournament}
              onChange={(e) => {
                if (e.target.checked) setRepeat("once");
              }}
            />
          )}
          <Toggle
            name="isActive"
            label="Allenamento attivo"
            description="Visibile nel calendario pubblico."
            defaultChecked={values?.isActive ?? training?.isActive ?? true}
          />
          <Toggle name="notify" label="Invia notifica push" description="A chi segue il calendario." defaultChecked={values?.notify ?? true} />
        </div>
      </FormSection>

      {state.error && (
        <div className="mb-4 rounded-xl bg-destructive/8 px-3.5 py-2.5">
          <FieldError>{state.error}</FieldError>
        </div>
      )}

      <FormActions>
        <SubmitButton />
      </FormActions>
    </form>
  );
}
