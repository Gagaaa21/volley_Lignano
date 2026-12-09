"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Save, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FieldHint, Input, Label } from "@/components/ui/Field";
import { RULES, RULE_KEYS, type RuleKey, type RuleValues } from "@/lib/rules";
import { saveRulesAction, type EditorState } from "./actions";
import { StateMessage } from "./StateMessage";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <Save className="h-4 w-4" />
      {pending ? "Salvo…" : "Salva regole"}
    </Button>
  );
}

/** Le regole del sito (durate, scadenze, tempi), divise per argomento. Vuoto = il valore di serie, scritto in grigio. */
export function RulesForm({ values }: { values: RuleValues }) {
  const [state, formAction] = useActionState(saveRulesAction, {} as EditorState);
  const groups = [...new Set(RULE_KEYS.map((key) => RULES[key].group))];

  return (
    <form action={formAction} className="space-y-5">
      {groups.map((group) => (
        <Card key={group}>
          <CardHeader className="flex flex-row items-start gap-3.5">
            <span className="icon-chip shrink-0">
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <h2 className="mt-1 font-display text-base font-bold text-foreground">{group}</h2>
          </CardHeader>
          <CardBody className="space-y-4">
            {RULE_KEYS.filter((key) => RULES[key].group === group).map((key: RuleKey) => {
              const def = RULES[key];
              const id = `rule_${key}`;
              return (
                <div key={key} data-rule={key}>
                  <Label htmlFor={id}>{def.label}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id={id}
                      name={id}
                      type="number"
                      inputMode="numeric"
                      defaultValue={values[key] ?? ""}
                      placeholder={String(def.default)}
                      className="max-w-36"
                    />
                    <span className="text-sm text-muted-foreground">{def.unit}</span>
                  </div>
                  <FieldHint>
                    {def.help} Di serie: {def.default} {def.unit}.
                  </FieldHint>
                </div>
              );
            })}
          </CardBody>
        </Card>
      ))}

      <div className="sticky bottom-[calc(5.9rem+env(safe-area-inset-bottom,0px))] z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-card backdrop-blur lg:bottom-4">
        <SaveButton />
        <StateMessage state={state} />
      </div>
    </form>
  );
}
