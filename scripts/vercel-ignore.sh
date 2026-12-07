#!/usr/bin/env bash
# «Ignored Build Step» di Vercel (vercel.json → ignoreCommand): esce con 0 se la pubblicazione si può saltare, con 1 se va fatta.
#
# Il piano gratuito ha 10 GB di «Function Storage» in tutto e ogni pubblicazione conserva le sue funzioni (circa 0,28 GB).
# Una modifica che riguarda solo le prove (e2e, unit), la documentazione o gli script non cambia il sito: pubblicarla
# riempirebbe lo spazio per niente. Nel dubbio si pubblica: ogni caso incerto esce con 1.
#
# VERCEL_GIT_PREVIOUS_SHA è l'ultimo commit pubblicato con successo su questo ramo; manca alla prima pubblicazione.

# Progetto di Vercel dedicato a un solo ramo (es. «volley-lignano-2» per il sito 2.0): con VL_ONLY_BRANCH impostata, gli altri rami
# non si pubblicano mai. Il progetto di produzione non la imposta, quindi per lui questa regola non esiste.
if [ -n "${VL_ONLY_BRANCH:-}" ] && [ "${VERCEL_GIT_COMMIT_REF:-}" != "$VL_ONLY_BRANCH" ]; then
  echo "Questo progetto pubblica solo il ramo $VL_ONLY_BRANCH: si salta."
  exit 0
fi

# Il sito 2.0 (ramo claude/volley-2-0) è pubblicato solo dal suo progetto dedicato. Il progetto di produzione, che non imposta VL_ONLY_BRANCH,
# non costruisce più quel ramo: resta com'era, senza anteprime di lavori in corso.
if [ -z "${VL_ONLY_BRANCH:-}" ] && [ "${VERCEL_GIT_COMMIT_REF:-}" = "claude/volley-2-0" ]; then
  echo "Il ramo claude/volley-2-0 ha un suo progetto Vercel: qui si salta."
  exit 0
fi

previous="${VERCEL_GIT_PREVIOUS_SHA:-}"

if [ -z "$previous" ] || ! git cat-file -e "$previous^{commit}" 2>/dev/null; then
  echo "Nessun commit precedente raggiungibile: si pubblica."
  exit 1
fi

# Tutto ciò che non finisce nel sito pubblicato. Il resto (src, public, package*.json, next.config.ts, vercel.json…) conta.
if git diff --quiet "$previous" HEAD -- . \
  ':(exclude)e2e' \
  ':(exclude)unit' \
  ':(exclude)scripts' \
  ':(exclude)supabase' \
  ':(exclude)docs' \
  ':(exclude)README.md' \
  ':(exclude)CLAUDE.md' \
  ':(exclude)AGENTS.md' \
  ':(exclude).claude' \
  ':(exclude)playwright.config.ts' \
  ':(exclude)playwright.unit.config.ts'; then
  echo "Dall'ultima pubblicazione cambiano solo prove, documentazione o script: si salta."
  exit 0
fi

echo "Cambia qualcosa che finisce nel sito: si pubblica."
exit 1
