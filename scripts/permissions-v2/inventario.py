#!/usr/bin/env python3
"""Inventario in SOLA LETTURA dei punti di accesso del sito (pagine riservate, API, azioni del server) e della guardia che li protegge oggi.
Serve come elenco di partenza per la verifica degli accessi (documento tecnico §12): una prova futura confronterà questo elenco con il codice,
così un punto nuovo non può restare senza controllo. Non modifica nulla. Uso: python3 scripts/permissions-v2/inventario.py > inventario.md"""
import re, os, sys
ROOT = "src/app"
G = re.compile(r'(requireStaffPage\("(\w+)"\)|requireDev\(\)|requireStaff\(\)|requireTeam\(|canUseTeam\(|withScoutStore|requireScoutAccess|requireTripAccess|getSession\(\)|verifyKey|key)')
def guards(text):
    out = []
    for m in re.finditer(r'requireStaffPage\(\s*"(\w+)"\s*\)', text): out.append(f'pagina «{m.group(1)}»')
    if "requireDev(" in text: out.append("solo Developer")
    if re.search(r'requireStaff\(\)', text): out.append("account staff")
    if "requireTeam(" in text or "canUseTeam(" in text: out.append("controllo squadra")
    if re.search(r'allowedPages', text): out.append("controllo proprio con allowedPages")
    if re.search(r'role !== "dev"', text) and "allowedPages" not in text: out.append("solo Developer")
    if re.search(r'requireScout(Access|Permission)|withScoutStore', text): out.append("accesso Scout")
    if re.search(r'trips/access|requireTripAccess|tripAccess', text): out.append("accesso Trasferte")
    return sorted(set(out))
def read(p):
    try: return open(p, encoding="utf-8").read()
    except Exception: return ""
def ancestor_guard(path):
    d = os.path.dirname(path)
    while d.startswith(ROOT + "/admin") or d == ROOT + "/admin":
        g = guards(read(os.path.join(d, "layout.tsx")))
        if g: return g, os.path.relpath(os.path.join(d, "layout.tsx"), ROOT)
        if d == ROOT + "/admin": break
        d = os.path.dirname(d)
    return [], ""
print("# Inventario dei punti di accesso (generato in sola lettura)\n")
pages = sorted(os.path.join(dp, f) for dp, _, fs in os.walk(ROOT + "/admin") for f in fs if f == "page.tsx")
print(f"## Pagine dell'area riservata ({len(pages)})\n\n| Pagina | Guardia propria | Guardia del layout |\n|---|---|---|")
for p in pages:
    own = guards(read(p)); lay, lf = ancestor_guard(p)
    print(f"| `/{os.path.relpath(os.path.dirname(p), ROOT)}` | {', '.join(own) or '—'} | {', '.join(lay) + ' (' + lf + ')' if lay else '—'} |")
apis = sorted(os.path.join(dp, f) for dp, _, fs in os.walk(ROOT + "/api") for f in fs if f == "route.ts")
print(f"\n## API ({len(apis)})\n\n| Route | Guardia |\n|---|---|")
for p in apis:
    t = read(p); g = guards(t)
    if not g and re.search(r'x-vercel-cron|CRON_SECRET|authorization', t, re.I): g = ["segreto del servizio"]
    if g == [] and "getSession" in t: g = ["sessione (da verificare)"]
    print(f"| `/{os.path.relpath(os.path.dirname(p), ROOT)}` | {', '.join(g) or '**nessuna (pubblica o da verificare)**'} |")
acts = sorted(os.path.join(dp, f) for dp, _, fs in os.walk(ROOT) for f in fs if f in ("actions.ts", "official-actions.ts", "pulsantiera-actions.ts") or f.endswith("actions.ts"))
print(f"\n## Azioni del server (file con azioni: {len(acts)})\n\n| File | Azioni esportate | Guardie nel file |\n|---|:-:|---|")
total = 0
for p in acts:
    t = read(p)
    n = len(re.findall(r'export async function \w+', t)); total += n
    print(f"| `{os.path.relpath(p, ROOT)}` | {n} | {', '.join(guards(t)) or '—'} |")
print(f"\nTotale azioni esportate: **{total}**.")
