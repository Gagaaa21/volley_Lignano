import "server-only";
import { format } from "date-fns";
import { getSiteContent } from "@/lib/siteEditor/content.server";
import { isHidden } from "@/lib/siteEditor/content";
import { holidayGreeting } from "./holidays";

/** Gli auguri di oggi per le pagine «Oggi» (sito, Minivolley, area tecnici): nessuno fuori dalle feste o se spenti dall'Editor del sito. */
export async function todaysGreeting() {
  const greeting = holidayGreeting(format(new Date(), "yyyy-MM-dd"));
  return greeting && !isHidden(await getSiteContent(), "holidays") ? greeting : null;
}
