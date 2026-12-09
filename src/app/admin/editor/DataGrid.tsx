"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { History, KeyRound, Lock, Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/cn";
import type { ColumnMeta, FieldInput, TableMeta } from "@/lib/siteEditor/values";
import { deleteRowAction, loadRowAction, saveRowAction, type EditorState } from "./actions";
import { StateMessage } from "./StateMessage";

type RowKey = Record<string, string | number>;
type Field = FieldInput & { skip?: boolean };

/** Una tabella come un foglio: le righe in anteprima, un tocco apre la riga intera da modificare. */
export function DataGrid({
  table,
  rows,
  total,
}: {
  table: TableMeta;
  rows: { key: RowKey; cells: Record<string, string> }[];
  total: number | null;
}) {
  const [open, setOpen] = useState<{ key: RowKey | null; fields: Record<string, Field> } | null>(null);
  const [message, setMessage] = useState<EditorState>({});
  const [loading, startLoading] = useTransition();

  /** Apre una riga: la si rilegge intera dal server (in tabella c'è solo l'anteprima). */
  const openRow = (key: RowKey) =>
    startLoading(async () => {
      const result = await loadRowAction(table.name, key);
      if (result.error || !result.fields) setMessage({ error: result.error ?? "Riga non trovata." });
      else {
        setMessage({});
        setOpen({ key, fields: result.fields });
      }
    });

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto font-mono text-base font-bold text-foreground">
          {table.name}
          <span className="ml-2 font-sans text-sm font-normal text-muted-foreground">{total ?? rows.length} righe</span>
        </h2>
        {table.readOnly ? (
          <Badge>
            <Lock className="h-3 w-3" /> Solo lettura
          </Badge>
        ) : (
          <Button type="button" size="sm" onClick={() => setOpen({ key: null, fields: emptyFields(table) })}>
            <Plus className="h-4 w-4" /> Aggiungi riga
          </Button>
        )}
        <Link
          prefetch={false}
          href={`/admin/editor?scheda=storico&tabella=${table.name}`}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          <History className="h-4 w-4" /> Storico
        </Link>
      </div>
      {loading && <p className="text-sm text-muted-foreground">Apro la riga…</p>}
      <StateMessage state={message} />

      <Card className="mt-2 overflow-x-auto">
        <table className="w-full min-w-max text-left text-[13px]">
          <thead className="border-b border-border bg-muted/60 text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              {table.columns.map((column) => (
                <th key={column.name} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                  {column.pk && <KeyRound className="mr-1 inline h-3 w-3" aria-label="chiave" />}
                  {column.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={JSON.stringify(row.key)}
                onClick={() => openRow(row.key)}
                className="cursor-pointer border-b border-border/60 last:border-0 hover:bg-primary-soft/60"
              >
                {table.columns.map((column, index) => (
                  <td key={column.name} className="max-w-[16rem] truncate whitespace-nowrap px-3 py-2 text-foreground/85">
                    {index === 0 ? (
                      <button
                        type="button"
                        className="font-semibold text-primary hover:underline"
                        onClick={(event) => {
                          event.stopPropagation();
                          openRow(row.key);
                        }}
                      >
                        {row.cells[column.name]}
                      </button>
                    ) : (
                      row.cells[column.name]
                    )}
                  </td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={table.columns.length} className="px-3 py-8 text-center text-muted-foreground">
                  Nessuna riga.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      {open && (
        <RowEditor
          table={table}
          rowKey={open.key}
          initial={open.fields}
          onClose={(done) => {
            setOpen(null);
            if (done) setMessage(done);
          }}
        />
      )}
    </>
  );
}

function emptyFields(table: TableMeta): Record<string, Field> {
  return Object.fromEntries(table.columns.map((column) => [column.name, { value: "", isNull: false, skip: column.optional }]));
}

/** La riga intera, campo per campo. Per una riga nuova, i campi «di serie» li riempie il database (id, date…). */
function RowEditor({
  table,
  rowKey,
  initial,
  onClose,
}: {
  table: TableMeta;
  rowKey: RowKey | null;
  initial: Record<string, Field>;
  onClose: (done?: EditorState) => void;
}) {
  const router = useRouter();
  const isNew = rowKey === null;
  const [fields, setFields] = useState<Record<string, Field>>(initial);
  const [state, setState] = useState<EditorState>({});
  const [pending, startTransition] = useTransition();
  const readOnly = table.readOnly;

  const set = (name: string, patch: Partial<Field>) => setFields((current) => ({ ...current, [name]: { ...current[name], ...patch } }));

  const save = () =>
    startTransition(async () => {
      const result = await saveRowAction(table.name, rowKey, fields);
      if (result.error) {
        setState(result);
        return;
      }
      router.refresh();
      onClose(result);
    });

  const remove = () => {
    if (!rowKey || !window.confirm("Eliminare questa riga? Si potrà rimettere dallo Storico.")) return;
    startTransition(async () => {
      const result = await deleteRowAction(table.name, rowKey);
      if (result.error) {
        setState(result);
        return;
      }
      router.refresh();
      onClose(result);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={isNew ? "Nuova riga" : "Modifica riga"}>
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-card shadow-xl sm:rounded-2xl">
        <div className="flex items-center gap-3 border-b border-border px-5 py-3.5">
          <h2 className="mr-auto font-display text-base font-bold text-foreground">
            {isNew ? "Nuova riga" : readOnly ? "Riga" : "Modifica riga"} · <span className="font-mono">{table.name}</span>
          </h2>
          <button type="button" onClick={() => onClose()} className={buttonVariants({ variant: "quiet", size: "icon-sm" })} aria-label="Chiudi">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {table.columns.map((column) => (
            <ColumnField key={column.name} column={column} field={fields[column.name]} isNew={isNew} readOnly={readOnly} onChange={(patch) => set(column.name, patch)} />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-border px-5 py-3">
          {!readOnly && (
            <Button type="button" onClick={save} disabled={pending}>
              <Save className="h-4 w-4" />
              {pending ? "Salvo…" : isNew ? "Aggiungi" : "Salva"}
            </Button>
          )}
          {!readOnly && !isNew && (
            <Button type="button" variant="danger-ghost" onClick={remove} disabled={pending}>
              <Trash2 className="h-4 w-4" /> Elimina
            </Button>
          )}
          <StateMessage state={state} />
        </div>
      </div>
    </div>
  );
}

function ColumnField({
  column,
  field,
  isNew,
  readOnly,
  onChange,
}: {
  column: ColumnMeta;
  field: Field;
  isNew: boolean;
  readOnly: boolean;
  onChange: (patch: Partial<Field>) => void;
}) {
  const id = `col_${column.name}`;
  const disabled = readOnly || field.isNull || field.skip;
  const control = "w-full rounded-xl border border-input bg-surface px-3 py-2 text-sm text-foreground focus:border-primary focus:outline-none disabled:opacity-50";
  // Deciso una volta sola all'apertura: il campo non cambia forma mentre si scrive.
  const [long] = useState(() => column.kind === "json" || column.kind === "array" || field.value.length > 80 || field.value.includes("\n"));

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="font-mono text-[13px] font-semibold text-foreground">
          {column.name}
        </label>
        {column.pk && <Badge tone="primary">chiave</Badge>}
        {column.dbType && <span className="text-xs text-muted-foreground">{column.dbType}</span>}
        <span className="ml-auto flex gap-3 text-xs text-muted-foreground">
          {isNew && column.optional && (
            <label className="inline-flex items-center gap-1">
              <input type="checkbox" checked={Boolean(field.skip)} onChange={(event) => onChange({ skip: event.target.checked })} disabled={readOnly} />
              di serie
            </label>
          )}
          {column.nullable && !field.skip && (
            <label className="inline-flex items-center gap-1">
              <input type="checkbox" checked={field.isNull} onChange={(event) => onChange({ isNull: event.target.checked })} disabled={readOnly} />
              vuoto
            </label>
          )}
        </span>
      </div>
      {column.kind === "boolean" ? (
        <select id={id} className={control} value={field.value} disabled={disabled} onChange={(event) => onChange({ value: event.target.value })}>
          <option value="">—</option>
          <option value="true">Sì (true)</option>
          <option value="false">No (false)</option>
        </select>
      ) : long ? (
        <textarea
          id={id}
          className={cn(control, "min-h-28 resize-y", (column.kind === "json" || column.kind === "array") && "font-mono text-xs")}
          value={field.value}
          disabled={disabled}
          spellCheck={false}
          onChange={(event) => onChange({ value: event.target.value })}
        />
      ) : (
        <input
          id={id}
          className={control}
          value={field.value}
          disabled={disabled}
          type={column.kind === "date" ? "date" : "text"}
          inputMode={column.kind === "integer" || column.kind === "number" ? "decimal" : undefined}
          spellCheck={false}
          onChange={(event) => onChange({ value: event.target.value })}
        />
      )}
    </div>
  );
}
