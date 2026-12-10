"use client";

import { applyRules, type RuleValues } from "@/lib/rules";

/**
 * Porta nel browser le regole scelte nell'Editor del sito (per i calcoli fatti sul telefono, come la scadenza mostrata mentre si
 * scrive il giorno della visita). Si imposta mentre si disegna, prima delle pagine che seguono.
 */
export function RulesSync({ rules }: { rules: RuleValues }) {
  applyRules(rules);
  return null;
}
