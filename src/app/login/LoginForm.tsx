"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowRight, Eye, EyeOff, Loader2 } from "lucide-react";
import { EXACT_TEXT } from "@/components/ui/Field";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="lgb-go" disabled={pending}>
      {pending ? (
        <>
          Accesso in corso…
          <i>
            <Loader2 size={18} className="animate-spin" aria-hidden />
          </i>
        </>
      ) : (
        <>
          Accedi
          <i>
            <ArrowRight size={18} strokeWidth={3} aria-hidden />
          </i>
        </>
      )}
    </button>
  );
}

export function LoginForm() {
  const [state, formAction] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  // Il nome utente resta scritto dopo un tentativo sbagliato (la password invece si svuota): per questo lo tiene il componente,
  // perché React azzera i campi del modulo dopo ogni invio.
  const [username, setUsername] = useState("");

  return (
    <form action={formAction} className="lgb-form" noValidate>
      <label className="lgb-field" htmlFor="username">
        <span className="lgb-label">Nome utente</span>
        <input
          id="username"
          name="username"
          className="lgb-input"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          {...EXACT_TEXT}
          required
        />
      </label>
      <label className="lgb-field" htmlFor="password">
        <span className="lgb-label">Password</span>
        <span className="lgb-row">
          <input
            id="password"
            name="password"
            className="lgb-input"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            {...EXACT_TEXT}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Nascondi password" : "Mostra password"}
            className="lgb-eye"
          >
            {showPassword ? <EyeOff size={22} aria-hidden /> : <Eye size={22} aria-hidden />}
          </button>
        </span>
      </label>
      {state.error && (
        <div className="lgb-error" data-login-error role="alert">
          <p>{state.error}</p>
          {state.wrongCredentials && (
            <p className="lgb-hint" data-login-hint>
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
