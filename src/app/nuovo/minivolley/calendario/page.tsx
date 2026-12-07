import { CalendarView } from "../../CalendarView";

export const maxDuration = 60;

export default async function CalendarioMinivolley({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return <CalendarView params={await searchParams} team="minivolley" />;
}
