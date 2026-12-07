"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Eye, EyeOff, Loader2, Lock, LogIn, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { EXACT_TEXT, Input, Label, FieldError } from "@/components/ui/Field";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="mt-2 w-full" disabled={pending}>
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Accesso in corso…
        </>
      ) : (
        <>
          <LogIn className="h-4 w-4" />
          Accedi
        </>
      )}
    </Button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  // Il nome utente resta scritto dopo un tentativo sbagliato (la password invece si svuota): per questo lo tiene il componente,
  // perché React azzera i campi del modulo dopo ogni invio.
  const [username, setUsername] = useState("");

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="username">Nome utente</Label>
        <div className="relative">
          <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="username"
            name="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            {...EXACT_TEXT}
            required
            className="h-11 pl-9"
          />
        </div>
      </div>
      <div>
        <Label htmlFor="password">Password</Label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            {...EXACT_TEXT}
            required
            className="h-11 pl-9 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Nascondi password" : "Mostra password"}
            className="hit-area absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {state.error && (
        <div className="rounded-xl bg-destructive/8 px-3.5 py-2.5" data-login-error>
          <FieldError>{state.error}</FieldError>
          {state.wrongCredentials && (
            <p className="mt-1.5 text-xs leading-relaxed text-foreground/70" data-login-hint>
              Maiuscole e minuscole contano. Se la password è stata cambiata, il telefono può proporre da solo quella vecchia:
              cancellala e scrivi quella nuova (con l&apos;occhio vedi cosa stai scrivendo).
            </p>
          )}
        </div>
      )}
      <SubmitButton />
    </form>
  );
}
