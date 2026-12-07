import { ClipboardCheck } from "lucide-react";
import { getPublicAttendanceTally, type PublicAttendanceTallyRow } from "@/lib/publicCalendarData";
import { groupLabel } from "@/lib/category";
import { MINIVOLLEY_GROUPS, type MinivolleyGroup } from "@/lib/types";
import { PublicChrome } from "../../Chrome";
import { LargeTitle } from "../../LargeTitle";

export const maxDuration = 60;

function Group({ group, rows, max }: { group: MinivolleyGroup | null; rows: PublicAttendanceTallyRow[]; max: number }) {
  if (rows.length === 0) return null;
  return (
    <section className="lgc-card lgp-group lg-rise" aria-label={groupLabel(group)}>
      <div className="lgc-head">
        <h2>{groupLabel(group)}</h2>
        <span className="lgp-count">{rows.length} {rows.length === 1 ? "iscritto" : "iscritti"}</span>
      </div>
      <ul className="lgp-list">
        {rows.map((row, i) => (
          <li key={`${row.fullName}-${i}`} className="lgp-row">
            <span className="lgp-medal" aria-hidden>{(row.fullName.trim()[0] ?? "?").toUpperCase()}</span>
            <span className="lgp-body">
              <b>{row.fullName}</b>
              <i className="lg-meter" aria-hidden><i style={{ width: `${max > 0 ? Math.max(4, Math.round((row.count / max) * 100)) : 0}%` }} /></i>
            </span>
            <span className="lgp-n"><strong>{row.count}</strong> {row.count === 1 ? "presenza" : "presenze"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Presenze del Minivolley (pubbliche come oggi): stesso conteggio, nuovo aspetto. Solo lettura. */
export default async function PresenzeMinivolley() {
  const rows = await getPublicAttendanceTally("minivolley");
  const max = rows.reduce((m, r) => Math.max(m, r.count), 0);
  return (
    <div className="lg-mini">
      <PublicChrome mini />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <LargeTitle title="Presenze" eyebrow="Minivolley" />
        <p style={{ padding: "0 4px", color: "var(--lg-ink-2)" }}>Quante volte ogni bambina e bambino è stato presente agli allenamenti, aggiornato a ogni registrazione dello staff.</p>
        {rows.length === 0 ? (
          <div className="lg-state">
            <span className="lg-lead lg-lead--icon lg-bg-gray"><ClipboardCheck size={24} aria-hidden /></span>
            <h2>Nessuna presenza registrata per ora</h2>
            <p>Appena lo staff registra il primo allenamento, qui compare il conteggio.</p>
          </div>
        ) : (
          <>
            {MINIVOLLEY_GROUPS.map((g) => <Group key={g} group={g} rows={rows.filter((r) => r.group === g)} max={max} />)}
            <Group group={null} rows={rows.filter((r) => r.group === null)} max={max} />
          </>
        )}
      </main>
    </div>
  );
}
