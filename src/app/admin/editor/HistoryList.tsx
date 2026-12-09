"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { previewValue } from "@/lib/siteEditor/values";
import type { LogEntry } from "@/lib/siteEditor/db.server";
import { undoAction, type EditorState } from "./actions";
import { StateMessage } from "./StateMessage";

const ACTIONS: Record<LogEntry["action"], { label: string; tone: BadgeTone; icon: typeof Plus }> = {
  insert: { label: "Aggiunta", tone: "success", icon: Plus },
  update: { label: "Modifica", tone: "primary", icon: Pencil },
  delete: { label: "Eliminata", tone: "danger", icon: Trash2 },
  undo: { label: "Annullamento", tone: "neutral", icon: Undo2 },
};

function when(iso: string): string {
  return new Date(iso).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function describeKey(key: Record<string, unknown>): string {
  return Object.values(key).map((value) => previewValue(value, 40)).join(" · ");
}

/** Lo storico delle modifiche fatte dall'editor, dalla più recente: cosa, quando, chi, e il tasto per annullare. */
export function HistoryList({ entries }: { entries: LogEntry[] }) {
  if (entries.length === 0) {
    return (
      <Card className="px-5 py-10 text-center text-sm text-muted-foreground">
        Ancora nessuna modifica dall&apos;editor. Qui comparirà ogni cambio, con il tasto per annullarlo.
      </Card>
    );
  }
  return (
    <Card className="divide-y divide-border">
      {entries.map((entry) => (
        <HistoryRow key={entry.id} entry={entry} />
      ))}
    </Card>
  );
}

function HistoryRow({ entry }: { entry: LogEntry }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<EditorState & { conflict?: boolean }>({});
  const [pending, startTransition] = useTransition();
  const meta = ACTIONS[entry.action];
  const Icon = meta.icon;
  const columns = entry.action === "update" || entry.action === "undo" ? entry.changed : Object.keys(entry.before ?? entry.after ?? {});

  const undo = (force: boolean) => {
    const question = force
      ? "La riga è cambiata ancora dopo questa modifica. Annullare lo stesso (si perde anche il cambio successivo)?"
      : "Annullare questa modifica?";
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const result = await undoAction(entry.id, force);
      setState(result);
      if (!result.error) router.refresh();
    });
  };

  return (
    <div className="px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <Badge tone={meta.tone}>
          <Icon className="h-3 w-3" /> {meta.label}
        </Badge>
        <span className="font-mono text-[13px] font-semibold text-foreground">{entry.table}</span>
        <span className="min-w-0 truncate text-[13px] text-muted-foreground">{describeKey(entry.key)}</span>
        <span className="ml-auto text-xs text-muted-foreground">
          {when(entry.at)}
          {entry.actorLabel ? ` · ${entry.actorLabel}` : ""}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setOpen(!open)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
          {open ? "Nascondi" : `Dettagli${columns.length ? ` (${columns.length} ${columns.length === 1 ? "campo" : "campi"})` : ""}`}
        </button>
        {entry.undoneAt ? (
          <Badge>Annullata il {when(entry.undoneAt)}</Badge>
        ) : (
          entry.action !== "undo" && (
            <Button type="button" variant="outline" size="xs" onClick={() => undo(false)} disabled={pending}>
              <Undo2 className="h-3.5 w-3.5" /> {pending ? "Annullo…" : "Annulla"}
            </Button>
          )
        )}
        {state.conflict && (
          <Button type="button" variant="danger-ghost" size="xs" onClick={() => undo(true)} disabled={pending}>
            Annulla lo stesso
          </Button>
        )}
        <StateMessage state={state} />
      </div>
      {open && (
        <div className="mt-2 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60 text-muted-foreground">
              <tr>
                <th className="px-3 py-1.5 font-semibold">Campo</th>
                <th className="px-3 py-1.5 font-semibold">Prima</th>
                <th className="px-3 py-1.5 font-semibold">Dopo</th>
              </tr>
            </thead>
            <tbody>
              {columns.map((column) => (
                <tr key={column} className="border-t border-border/60 align-top">
                  <td className="px-3 py-1.5 font-mono font-semibold">{column}</td>
                  <td className="max-w-[18rem] break-words px-3 py-1.5 text-destructive/90">{entry.before ? previewValue(entry.before[column], 300) : "—"}</td>
                  <td className="max-w-[18rem] break-words px-3 py-1.5 text-success">{entry.after ? previewValue(entry.after[column], 300) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
