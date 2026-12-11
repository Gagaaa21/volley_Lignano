"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Check, Save, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/Field";
import { categoryLabel } from "@/lib/category";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";
import { saveAttendanceAction, type AttendanceFormState } from "./actions";
import type { Athlete, AttendanceStatus } from "@/lib/types";

const initialState: AttendanceFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="shrink-0">
      <Save className="h-4 w-4" />
      {pending ? "Salvataggio…" : "Salva presenze"}
    </Button>
  );
}

function SegmentButton({
  active,
  onClick,
  children,
  tone = "success",
  label,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  tone?: "success" | "danger" | "warning";
  /** Il nome per chi non vede le scritte: sul telefono il pulsante ha solo l'icona. */
  label?: string;
}) {
  const activeClass =
    tone === "danger"
      ? "bg-destructive text-destructive-foreground shadow-xs"
      : tone === "warning"
        ? "bg-warning text-warning-foreground shadow-xs"
        : "bg-success text-success-foreground shadow-xs";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={label}
      className={cn(
        "inline-flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors",
        active ? activeClass : "text-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

export function AttendanceForm({
  athletes,
  initialRecords,
  sessionId,
  trainingRuleId,
  sessionDate,
  title,
  location,
}: {
  athletes: Athlete[];
  initialRecords: Record<string, AttendanceStatus>;
  sessionId?: string;
  trainingRuleId: string | null;
  sessionDate: string;
  title: string;
  location: string;
}) {
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>(() => {
    const init: Record<string, AttendanceStatus> = {};
    for (const athlete of athletes) {
      init[athlete.id] = initialRecords[athlete.id] ?? "present";
    }
    return init;
  });
  const [state, formAction] = useActionState(saveAttendanceAction, initialState);

  const setStatus = (athleteId: string, status: AttendanceStatus) => {
    setStatuses((prev) => ({ ...prev, [athleteId]: status }));
  };

  const presentCount = Object.values(statuses).filter((s) => s === "present").length;

  const absentCount = athletes.length - presentCount;

  return (
    <form action={formAction} noValidate>
      {sessionId && <input type="hidden" name="sessionId" value={sessionId} />}
      {trainingRuleId && <input type="hidden" name="trainingRuleId" value={trainingRuleId} />}
      <input type="hidden" name="sessionDate" value={sessionDate} />
      <input type="hidden" name="title" value={title} />
      <input type="hidden" name="location" value={location} />
      <input type="hidden" name="athleteIds" value={athletes.map((a) => a.id).join(",")} />

      <p className="mb-3 text-sm text-muted-foreground">
        Tutte partono <span className="font-semibold text-success">presenti</span>: segna solo le assenze.
      </p>

      <div className="space-y-2" data-att-list>
        {athletes.map((athlete) => {
          const status = statuses[athlete.id];
          const isPresent = status === "present";
          return (
            <div
              key={athlete.id}
              data-att-row={isPresent ? "present" : status}
              className={cn(
                "@container min-w-0 rounded-xl border px-3 py-2.5 transition-colors sm:px-4",
                isPresent ? "border-border bg-card" : "border-destructive/25 bg-destructive/[0.035]",
              )}
            >
              <input type="hidden" name={`status_${athlete.id}`} value={status} />
              <div className="flex items-center justify-between gap-3" data-att-main>
                <div className="flex min-w-0 items-center gap-3" data-att-who>
                  <Avatar
                    name={athlete.fullName}
                    size="sm"
                    tone={athlete.category === "U14" ? "u14" : athlete.category === "U15" ? "u15" : "neutral"}
                  />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{athlete.fullName}</p>
                    <p className="text-xs text-muted-foreground">{categoryLabel(athlete.category)}</p>
                  </div>
                </div>
                {/* Nome a sinistra e scelta a destra, nella stessa riga: sul telefono i pulsanti hanno solo l'icona (✓ presente, ✕ assente). */}
                <div data-att-choice className="flex shrink-0 gap-1 rounded-full bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04]">
                  <SegmentButton active={isPresent} label="Presente" onClick={() => setStatus(athlete.id, "present")}>
                    <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span className="hidden sm:inline">Presente</span>
                  </SegmentButton>
                  <SegmentButton active={!isPresent} tone="danger" label="Assente" onClick={() => setStatus(athlete.id, "unexcused")}>
                    <X className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                    <span className="hidden sm:inline">Assente</span>
                  </SegmentButton>
                </div>
              </div>

              {!isPresent && (
                <div className="mt-2.5 flex gap-1 rounded-full bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04]">
                  <SegmentButton
                    active={status === "excused"}
                    tone="warning"
                    onClick={() => setStatus(athlete.id, "excused")}
                  >
                    {/* Sul telefono basta «Giustificata»: si è già scelto «Assente», e le due scritte intere non ci stanno. */}
                    <span className="sm:@md:hidden">Giustificata</span>
                    <span className="hidden sm:@md:inline">Assenza giustificata</span>
                  </SegmentButton>
                  <SegmentButton
                    active={status === "unexcused"}
                    tone="danger"
                    onClick={() => setStatus(athlete.id, "unexcused")}
                  >
                    <span className="sm:@md:hidden">Non giustificata</span>
                    <span className="hidden sm:@md:inline">Assenza non giustificata</span>
                  </SegmentButton>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {state.error && (
        <div className="mt-4 rounded-xl bg-destructive/8 px-3.5 py-2.5">
          <FieldError>{state.error}</FieldError>
        </div>
      )}

      <div data-att-bar className="sticky bottom-0 z-10 -mx-5 mt-5 flex items-center justify-between gap-4 rounded-b-2xl border-t border-border bg-card/95 px-5 py-3.5 backdrop-blur sm:-mx-6 sm:px-6">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">
            <span className="font-display text-lg font-bold text-foreground">{presentCount}</span> presenti su{" "}
            {athletes.length}
          </p>
          {absentCount > 0 && (
            <p className="text-xs font-semibold text-destructive">
              {absentCount} assent{absentCount === 1 ? "e" : "i"}
            </p>
          )}
        </div>
        <SubmitButton />
      </div>
    </form>
  );
}
