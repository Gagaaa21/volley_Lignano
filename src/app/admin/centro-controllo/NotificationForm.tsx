"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label, Textarea, FieldError, FieldHint } from "@/components/ui/Field";
import { sendManualNotificationAction, type ManualNotificationState } from "./actions";

const initialState: ManualNotificationState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <Send className="h-4 w-4" />
      {pending ? "Invio…" : "Invia notifica"}
    </Button>
  );
}

export function NotificationForm({
  u14u15Subscribers,
  minivolleySubscribers,
  adminSubscribers,
}: {
  u14u15Subscribers: number;
  minivolleySubscribers: number;
  adminSubscribers: number;
}) {
  const [state, formAction] = useActionState(sendManualNotificationAction, initialState);

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div>
        <Label htmlFor="title">Titolo</Label>
        <Input id="title" name="title" placeholder="Es. Convocazioni disponibili" required />
      </div>

      <div>
        <Label htmlFor="body">Testo</Label>
        <Textarea
          id="body"
          name="body"
          placeholder="Es. Le convocazioni per la partita del 27 sono disponibili."
          required
        />
      </div>

      <div>
        <Label>Destinatari</Label>
        <div className="flex flex-wrap gap-1 rounded-full bg-muted/80 p-1 shadow-[inset_0_1px_3px_rgba(15,35,70,0.14)] ring-1 ring-black/[0.04]">
          <label className="relative flex-1 cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground has-[:checked]:bg-surface has-[:checked]:text-foreground has-[:checked]:shadow-[0_1px_2px_rgba(15,30,50,0.1),0_0_0_1px_rgba(15,30,50,0.04)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40">
            <input type="radio" name="audience" value="all-u14u15" className="sr-only" />
            Tutti U14/U15 ({u14u15Subscribers})
          </label>
          <label className="relative flex-1 cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground has-[:checked]:bg-surface has-[:checked]:text-foreground has-[:checked]:shadow-[0_1px_2px_rgba(15,30,50,0.1),0_0_0_1px_rgba(15,30,50,0.04)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40">
            <input type="radio" name="audience" value="all-minivolley" className="sr-only" />
            Tutti Minivolley ({minivolleySubscribers})
          </label>
          <label className="relative flex-1 cursor-pointer whitespace-nowrap rounded-lg px-3 py-2 text-center text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground has-[:checked]:bg-surface has-[:checked]:text-foreground has-[:checked]:shadow-[0_1px_2px_rgba(15,30,50,0.1),0_0_0_1px_rgba(15,30,50,0.04)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/40">
            <input type="radio" name="audience" value="admins" className="sr-only" />
            Solo Admin ({adminSubscribers})
          </label>
        </div>
        <FieldHint>
          Tutti U14/U15 o Tutti Minivolley: genitori e atlete iscritti alle notifiche di quella squadra. Solo Admin:
          tutti gli account Admin registrati, a prescindere dalla squadra.
        </FieldHint>
      </div>

      {state.error && (
        <div className="rounded-xl bg-destructive/8 px-3.5 py-2.5">
          <FieldError>{state.error}</FieldError>
        </div>
      )}
      {state.success && (
        <div className="space-y-1 text-sm">
          <p className="font-medium text-primary">
            Notifica inviata a {state.sentTo} dispositiv{state.sentTo === 1 ? "o" : "i"}.
          </p>
          {state.removed ? (
            <p className="text-muted-foreground">
              {state.removed} dispositiv{state.removed === 1 ? "o" : "i"} non {state.removed === 1 ? "era" : "erano"}{" "}
              più raggiungibil{state.removed === 1 ? "e" : "i"} (notifiche disattivate o app disinstallata) e{" "}
              {state.removed === 1 ? "è stato tolto" : "sono stati tolti"} dall&apos;elenco.
            </p>
          ) : null}
          {state.failed ? (
            <p className="font-medium text-warning">
              {state.failed} dispositiv{state.failed === 1 ? "o" : "i"} non {state.failed === 1 ? "ha" : "hanno"}{" "}
              ricevuto la notifica per un errore temporaneo: riprova tra poco.
            </p>
          ) : null}
        </div>
      )}

      <SubmitButton />
    </form>
  );
}
