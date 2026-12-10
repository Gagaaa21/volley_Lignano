"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Megaphone, Save, Type } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { FieldHint, Input, Label, Select, Textarea, Toggle } from "@/components/ui/Field";
import { SiteBannerView } from "@/components/layout/SiteBanner";
import { BANNER_TONES, BANNER_TONE_LABELS, type BannerTone, type SiteContent } from "@/lib/siteEditor/content";
import { saveTextsAction, type EditorState } from "./actions";
import { StateMessage } from "./StateMessage";

interface TextField {
  key: string;
  label: string;
  default: string;
  long: boolean;
  site: "nuovo" | "classico";
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <Save className="h-4 w-4" />
      {pending ? "Salvo…" : "Salva testi e avviso"}
    </Button>
  );
}

/** Testi del sito pubblico e avviso in alto: un campo vuoto rimette il testo di serie (scritto in grigio come suggerimento). */
export function TextsForm({ content, fields }: { content: SiteContent; fields: TextField[] }) {
  const [state, formAction] = useActionState(saveTextsAction, {} as EditorState);
  const [banner, setBanner] = useState(content.banner);

  return (
    <form action={formAction} className="space-y-5">
      <Card>
        <CardHeader className="flex flex-row items-start gap-3.5">
          <span className="icon-chip shrink-0">
            <Megaphone className="h-4 w-4" />
          </span>
          <div>
            <h2 className="font-display text-base font-bold text-foreground">Avviso in cima al sito</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Una striscia colorata in cima alle pagine pubbliche U14/U15: rinvii, palestra chiusa, iscrizioni aperte…
            </p>
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          <Toggle
            name="bannerEnabled"
            label="Avviso acceso"
            description="Spento, l'avviso resta salvato ma non si vede."
            checked={banner.enabled}
            onChange={(event) => setBanner({ ...banner, enabled: event.target.checked })}
          />
          <div>
            <Label htmlFor="bannerText">Testo dell&apos;avviso</Label>
            <Textarea
              id="bannerText"
              name="bannerText"
              maxLength={300}
              value={banner.text}
              onChange={(event) => setBanner({ ...banner, text: event.target.value })}
              placeholder="Es. Sabato la palestra è chiusa: allenamento spostato a domenica alle 10."
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="bannerTone">Colore</Label>
              <Select
                id="bannerTone"
                name="bannerTone"
                value={banner.tone}
                onChange={(event) => setBanner({ ...banner, tone: event.target.value as BannerTone })}
              >
                {BANNER_TONES.map((tone) => (
                  <option key={tone} value={tone}>
                    {BANNER_TONE_LABELS[tone]}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="bannerUntil">Si vede fino al (compreso)</Label>
              <Input
                id="bannerUntil"
                name="bannerUntil"
                type="date"
                value={banner.until}
                onChange={(event) => setBanner({ ...banner, until: event.target.value })}
              />
              <FieldHint>Vuoto: finché non lo spegni.</FieldHint>
            </div>
            <div>
              <Label htmlFor="bannerLinkLabel">Testo del collegamento (facoltativo)</Label>
              <Input
                id="bannerLinkLabel"
                name="bannerLinkLabel"
                maxLength={60}
                value={banner.linkLabel}
                onChange={(event) => setBanner({ ...banner, linkLabel: event.target.value })}
                placeholder="Es. Leggi di più"
              />
            </div>
            <div>
              <Label htmlFor="bannerLinkHref">Indirizzo del collegamento</Label>
              <Input
                id="bannerLinkHref"
                name="bannerLinkHref"
                value={banner.linkHref}
                onChange={(event) => setBanner({ ...banner, linkHref: event.target.value })}
                placeholder="https://… oppure /diretta"
              />
            </div>
          </div>
          {banner.text.trim() && (
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-foreground/80">Anteprima</p>
              <div className="overflow-hidden rounded-xl border border-border">
                <SiteBannerView banner={banner} />
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      <TextsCard
        title="Testi del sito pubblico"
        description="Lascia un campo vuoto per tenere il testo di serie (quello scritto in grigio)."
        fields={fields.filter((field) => field.site === "nuovo")}
        content={content}
      />
      <TextsCard
        title="Testi della versione classica"
        description="Si vedono solo nella versione di prima del sito (oggi non è quella pubblicata)."
        fields={fields.filter((field) => field.site === "classico")}
        content={content}
      />

      <div className="sticky bottom-[calc(5.9rem+env(safe-area-inset-bottom,0px))] z-10 lg:bottom-4 flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-card backdrop-blur">
        <SaveButton />
        <StateMessage state={state} />
      </div>
    </form>
  );
}

function TextsCard({ title, description, fields, content }: { title: string; description: string; fields: TextField[]; content: SiteContent }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start gap-3.5">
        <span className="icon-chip shrink-0">
          <Type className="h-4 w-4" />
        </span>
        <div>
          <h2 className="font-display text-base font-bold text-foreground">{title}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </CardHeader>
      <CardBody className="space-y-4">
        {fields.map((field) => {
          const id = `text_${field.key}`;
          const value = content.texts[field.key as keyof SiteContent["texts"]] ?? "";
          return (
            <div key={field.key}>
              <Label htmlFor={id}>{field.label}</Label>
              {field.long ? (
                <Textarea id={id} name={id} maxLength={400} defaultValue={value} placeholder={field.default} className="min-h-20" />
              ) : (
                <Input id={id} name={id} maxLength={400} defaultValue={value} placeholder={field.default} />
              )}
            </div>
          );
        })}
      </CardBody>
    </Card>
  );
}
