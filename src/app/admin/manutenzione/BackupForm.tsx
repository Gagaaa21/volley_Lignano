"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/Field";
import { MIN_BACKUP_PASSPHRASE } from "@/lib/backup/format";

/**
 * Il modulo del backup: la password che protegge il file (scritta due volte) e «Scarica». Il modulo si invia normalmente, senza
 * JavaScript per il file: il browser riceve l'allegato e lo salva. La password non passa mai dall'indirizzo.
 */
export function BackupForm({ disabled }: { disabled: boolean }) {
  const [passphrase, setPassphrase] = useState("");
  const [again, setAgain] = useState("");
  const tooShort = passphrase.length > 0 && passphrase.length < MIN_BACKUP_PASSPHRASE;
  const mismatch = again.length > 0 && again !== passphrase;
  const ready = passphrase.length >= MIN_BACKUP_PASSPHRASE && again === passphrase;

  return (
    <form method="post" action="/api/admin/backup" className="space-y-3" data-backup-form>
      <div>
        <Label htmlFor="backup-passphrase">Password per proteggere il file</Label>
        <Input
          id="backup-passphrase"
          name="passphrase"
          type="password"
          autoComplete="new-password"
          minLength={MIN_BACKUP_PASSPHRASE}
          required
          value={passphrase}
          onChange={(event) => setPassphrase(event.target.value)}
          data-backup-passphrase
        />
        <p className={tooShort ? "mt-1 text-xs font-medium text-destructive" : "mt-1 text-xs text-muted-foreground"}>
          Almeno {MIN_BACKUP_PASSPHRASE} caratteri. Scrivila in un posto sicuro, <b>diverso dalla chiavetta</b>: senza non si può aprire il file e non c&apos;è modo di recuperarla.
        </p>
      </div>
      <div>
        <Label htmlFor="backup-passphrase-again">Riscrivila</Label>
        <Input
          id="backup-passphrase-again"
          type="password"
          autoComplete="new-password"
          value={again}
          onChange={(event) => setAgain(event.target.value)}
          data-backup-passphrase-again
        />
        {mismatch && <p className="mt-1 text-xs font-medium text-destructive">Le due password non sono uguali.</p>}
      </div>
      <Button type="submit" disabled={disabled || !ready} data-backup-download>
        <Download className="h-4 w-4" />
        Scarica il backup
      </Button>
      {disabled && <p className="text-xs text-muted-foreground">In modalità demo non c&apos;è niente da salvare: il backup funziona sul sito vero.</p>}
    </form>
  );
}
