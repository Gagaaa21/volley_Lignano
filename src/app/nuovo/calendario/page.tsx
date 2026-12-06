import { format, parseISO } from "date-fns";
import { it } from "date-fns/locale";
import { PublicChrome } from "../Chrome";
import { loadUpcoming, parseCat } from "../data";
import { EventRow, Segmented } from "../Parts";

export const maxDuration = 60;

export default async function Calendario({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const cat = parseCat((await searchParams).cat);
  const events = await loadUpcoming(cat);
  const days = [...new Set(events.map((e) => e.date))];
  return (
    <>
      <PublicChrome />
      <main className="lg-col lg-page lg-stack" style={{ paddingTop: 12 }}>
        <div className="lg-title">
          <small>Prossimi 30 giorni</small>
          <h1>Calendario</h1>
        </div>
        <Segmented base="/nuovo/calendario" cat={cat} />
        {days.length === 0 ? (
          <div className="lg-list">
            <p className="lg-empty">Nessun impegno in programma.</p>
          </div>
        ) : (
          days.map((day) => (
            <section key={day} className="lg-sec">
              <div className="lg-sec-head">
                <h2>{format(parseISO(day), "EEEE d MMMM", { locale: it })}</h2>
              </div>
              <ul className="lg-list">
                {events
                  .filter((e) => e.date === day)
                  .map((e) => (
                    <EventRow key={e.id + e.date} e={e} />
                  ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  );
}
