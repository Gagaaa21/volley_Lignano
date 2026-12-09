"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { EyeOff, Palette, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Field";
import type { SiteContent } from "@/lib/siteEditor/content";
import { saveLookAction, type EditorState } from "./actions";
import { StateMessage } from "./StateMessage";

const CLUB_BLUE = "#1c5bae";
const SUGGESTED = [CLUB_BLUE, "#0f766e", "#6d28d9", "#b91c1c", "#c2410c", "#111827"];

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <Save className="h-4 w-4" />
      {pending ? "Salvo…" : "Salva aspetto"}
    </Button>
  );
}

/** Colore principale del sito pubblico e parti da nascondere. */
export function LookForm({ content, parts }: { content: SiteContent; parts: { key: string; label: string }[] }) {
  const [state, formAction] = useActionState(saveLookAction, {} as EditorState);
  const [useColor, setUseColor] = useState(Boolean(content.look.primaryColor));
  const [color, setColor] = useState(content.look.primaryColor || CLUB_BLUE);
  const shades = [7, 30, 72, 100].map((pct) => `color-mix(in oklab, ${color} ${pct}%, white)`).concat(
    [82, 54].map((pct) => `color-mix(in oklab, ${color} ${pct}%, black)`),
  );

  return (
    <form action={formAction} className="space-y-5">
      <Card>
        <CardHeader className="flex flex-row items-start gap-3.5">
          <span className="icon-chip shrink-0">
            <Palette className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-foreground">Colore principale</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Pulsanti, collegamenti e dettagli colorati delle pagine pubbliche U14/U15. Spento, resta il blu del club.
            </p>
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          <Toggle name="useColor" label="Usa un colore diverso" checked={useColor} onChange={(event) => setUseColor(event.target.checked)} />
          <div className={useColor ? "space-y-3" : "pointer-events-none space-y-3 opacity-40"}>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="color"
                name="primaryColor"
                value={color}
                onChange={(event) => setColor(event.target.value)}
                aria-label="Colore principale"
                className="h-11 w-16 cursor-pointer rounded-lg border border-border bg-surface"
              />
              <span className="font-mono text-sm text-muted-foreground">{color}</span>
              <div className="flex gap-1.5">
                {SUGGESTED.map((suggested) => (
                  <button
                    key={suggested}
                    type="button"
                    onClick={() => setColor(suggested)}
                    aria-label={`Usa ${suggested}`}
                    className="h-7 w-7 rounded-full border-2 border-white shadow ring-1 ring-border"
                    style={{ background: suggested }}
                  />
                ))}
              </div>
            </div>
            <div className="flex overflow-hidden rounded-xl border border-border" aria-hidden>
              {shades.map((shade, index) => (
                <span key={index} className="h-9 flex-1" style={{ background: shade }} />
              ))}
            </div>
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-start gap-3.5">
          <span className="icon-chip shrink-0">
            <EyeOff className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-foreground">Parti da nascondere</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">Acceso = nascosto dal sito pubblico. I dati restano, si rimettono quando vuoi.</p>
          </div>
        </CardHeader>
        <CardBody className="grid gap-2 sm:grid-cols-2">
          {parts.map((part) => (
            <Toggle
              key={part.key}
              name={`hide_${part.key}`}
              label={part.label}
              defaultChecked={content.look.hidden.includes(part.key as SiteContent["look"]["hidden"][number])}
            />
          ))}
        </CardBody>
      </Card>

      <div className="sticky bottom-[calc(5.9rem+env(safe-area-inset-bottom,0px))] z-10 lg:bottom-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-card backdrop-blur">
        <SaveButton />
        <StateMessage state={state} />
      </div>
    </form>
  );
}
