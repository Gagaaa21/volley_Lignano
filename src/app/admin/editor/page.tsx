import type { Metadata } from "next";
import Link from "next/link";
import { Database, History, MousePointerClick, Palette, PenLine, Search, Shield, SlidersHorizontal, TriangleAlert } from "lucide-react";
import { requireDev } from "@/lib/auth/guard";
import { getRepo, isDemoMode } from "@/lib/db";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { SegmentedLinks } from "@/components/ui/Segmented";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/cn";
import { HIDEABLE_PARTS, SITE_CONTENT_KEY, TEXT_FIELDS, parseSiteContent } from "@/lib/siteEditor/content";
import { listLog, listTables, readRows, type LogEntry } from "@/lib/siteEditor/db.server";
import { TextsForm } from "./TextsForm";
import { LookForm } from "./LookForm";
import { DataGrid } from "./DataGrid";
import { HistoryList } from "./HistoryList";
import { RulesForm } from "./RulesForm";
import { VisualEditor } from "./VisualEditor";
import { RULES_SETTING_KEY, parseRules } from "@/lib/rules";

export const metadata: Metadata = { title: "Editor del sito" };

const TABS = [
  { id: "sito", label: "Sul sito", icon: MousePointerClick },
  { id: "testi", label: "Testi e avvisi", icon: PenLine },
  { id: "aspetto", label: "Aspetto", icon: Palette },
  { id: "regole", label: "Regole", icon: SlidersHorizontal },
  { id: "dati", label: "Dati", icon: Database },
  { id: "storico", label: "Storico", icon: History },
] as const;
type Tab = (typeof TABS)[number]["id"];

function href(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && value !== "") search.set(key, String(value));
  const query = search.toString();
  return query ? `/admin/editor?${query}` : "/admin/editor";
}

export default async function EditorPage({ searchParams }: PageProps<"/admin/editor">) {
  const session = await requireDev();
  const params = await searchParams;
  const one = (name: string) => (typeof params[name] === "string" ? (params[name] as string) : "");
  const tab: Tab = (TABS.find((item) => item.id === one("scheda"))?.id ?? "sito") as Tab;
  const demo = isDemoMode();

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        back={{ href: "/admin/centro-controllo", label: "Centro di controllo" }}
        eyebrow={
          <>
            <Shield className="h-3 w-3" />
            Solo Developer
          </>
        }
        title="Editor del sito"
        description="Cambia il sito da qui, senza scrivere codice: tocca i testi direttamente sul sito, scegli avvisi, colori, regole e dati. Ogni modifica finisce nello Storico e si annulla con un tasto."
      />

      <SegmentedLinks
        ariaLabel="Schede dell'editor"
        className="mb-6"
        items={TABS.map(({ id, label, icon: Icon }) => ({
          href: href({ scheda: id }),
          active: id === tab,
          label: (
            <span className="inline-flex items-center gap-1.5">
              <Icon className="h-4 w-4" />
              {label}
            </span>
          ),
        }))}
      />

      {session.testMode && (
        <Notice>
          Sei in modalità prova, ma l&apos;editor lavora sempre sui <strong>dati veri</strong> del sito.
        </Notice>
      )}

      {tab === "sito" && <VisualTab />}
      {tab === "testi" && <TextsTab />}
      {tab === "regole" && <RulesTab />}
      {tab === "aspetto" && <LookTab />}
      {tab === "dati" &&
        (demo ? (
          <Notice>La scheda Dati serve il database vero (Supabase): in questa versione di prova non c&apos;è.</Notice>
        ) : (
          <DataTab table={one("tabella")} q={one("q")} page={Number(one("pagina")) || 1} />
        ))}
      {tab === "storico" &&
        (demo ? (
          <Notice>Lo Storico serve il database vero (Supabase): in questa versione di prova non c&apos;è.</Notice>
        ) : (
          <HistoryTab table={one("tabella")} page={Number(one("pagina")) || 1} />
        ))}
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-warning-soft px-4 py-3 text-sm text-warning">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
      <p>{children}</p>
    </div>
  );
}

async function readContent() {
  return parseSiteContent(await (await getRepo()).getAppSetting(SITE_CONTENT_KEY).catch(() => null));
}

async function VisualTab() {
  const content = await readContent();
  return <VisualEditor hidden={content.look.hidden} bannerOn={content.banner.enabled && Boolean(content.banner.text)} bannerText={content.banner.text} />;
}

async function RulesTab() {
  const raw = await (await getRepo()).getAppSetting(RULES_SETTING_KEY).catch(() => null);
  return <RulesForm values={parseRules(raw)} />;
}

async function TextsTab() {
  const content = await readContent();
  const fields = Object.entries(TEXT_FIELDS).map(([key, field]) => ({ key, ...field }));
  return <TextsForm content={content} fields={fields} />;
}

async function LookTab() {
  const content = await readContent();
  return <LookForm content={content} parts={Object.entries(HIDEABLE_PARTS).map(([key, label]) => ({ key, label }))} />;
}

async function DataTab({ table: tableName, q, page }: { table: string; q: string; page: number }) {
  const tables = await listTables().catch(() => []);
  const table = tables.find((item) => item.name === tableName) ?? null;
  const rows = table ? await readRows(table, { page, q }).catch((error: Error) => error) : null;

  return (
    <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <Card className="self-start">
        <CardHeader className="pb-2">
          <h2 className="font-display text-sm font-bold text-foreground">Tabelle</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{tables.length} nel database</p>
        </CardHeader>
        <nav aria-label="Tabelle" className="max-h-[28rem] overflow-y-auto px-2 pb-3 lg:max-h-[70vh]">
          {tables.map((item) => (
            <Link
              prefetch={false}
              key={item.name}
              href={href({ scheda: "dati", tabella: item.name })}
              aria-current={item.name === tableName ? "page" : undefined}
              className={cn(
                "flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-sm",
                item.name === tableName ? "bg-primary-soft font-semibold text-primary" : "text-foreground/80 hover:bg-muted",
              )}
            >
              <span className="truncate font-mono text-[13px]">{item.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{item.rowCount ?? ""}</span>
            </Link>
          ))}
          {tables.length === 0 && <p className="px-3 text-sm text-muted-foreground">Non riesco a leggere l&apos;elenco delle tabelle.</p>}
        </nav>
      </Card>

      <div className="min-w-0">
        {!table ? (
          <Card>
            <CardBody className="pt-5 text-sm text-muted-foreground">
              Scegli una tabella a sinistra. Puoi cercare, modificare, aggiungere ed eliminare righe; le colonne segrete (password) non
              si vedono e non si toccano da qui.
            </CardBody>
          </Card>
        ) : rows instanceof Error ? (
          <Notice>Non riesco a leggere la tabella: {rows.message}</Notice>
        ) : (
          <>
            <form action="/admin/editor" className="mb-3 flex gap-2">
              <input type="hidden" name="scheda" value="dati" />
              <input type="hidden" name="tabella" value={table.name} />
              <label className="relative flex-1">
                <span className="sr-only">Cerca</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  name="q"
                  defaultValue={q}
                  placeholder="Cerca nel testo…"
                  className="h-10 w-full rounded-full border border-input bg-surface pl-9 pr-4 text-sm focus:border-primary focus:outline-none"
                />
              </label>
              <button type="submit" className={buttonVariants({ variant: "outline", size: "md" })}>
                Cerca
              </button>
            </form>
            <DataGrid key={`${table.name}:${page}:${q}`} table={table} rows={rows?.rows ?? []} total={rows?.total ?? null} />
            {rows && rows.pages > 1 && (
              <Pager
                page={rows.page}
                pages={rows.pages}
                hrefFor={(target) => href({ scheda: "dati", tabella: table.name, q, pagina: target })}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

async function HistoryTab({ table, page }: { table: string; page: number }) {
  const log = await listLog({ page, table }).catch(() => null);
  if (!log) return <Notice>Lo Storico non è ancora pronto: manca la tabella site_editor_log su Supabase.</Notice>;
  const entries: LogEntry[] = log.entries;
  return (
    <>
      {table && (
        <p className="mb-3 text-sm text-muted-foreground">
          Solo la tabella <span className="font-mono">{table}</span> ·{" "}
          <Link prefetch={false} href={href({ scheda: "storico" })} className="font-semibold text-primary hover:underline">
            mostra tutto
          </Link>
        </p>
      )}
      <HistoryList entries={entries} />
      {log.pages > 1 && <Pager page={page} pages={log.pages} hrefFor={(target) => href({ scheda: "storico", tabella: table, pagina: target })} />}
    </>
  );
}

function Pager({ page, pages, hrefFor }: { page: number; pages: number; hrefFor: (page: number) => string }) {
  return (
    <nav aria-label="Pagine" className="mt-4 flex items-center justify-center gap-2 text-sm">
      {page > 1 && (
        <Link prefetch={false} href={hrefFor(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
          ← Indietro
        </Link>
      )}
      <span className="text-muted-foreground">
        Pagina {page} di {pages}
      </span>
      {page < pages && (
        <Link prefetch={false} href={hrefFor(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>
          Avanti →
        </Link>
      )}
    </nav>
  );
}
