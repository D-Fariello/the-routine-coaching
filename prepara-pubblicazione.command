#!/bin/bash
# Crea la cartella "da-pubblicare" con SOLO i file del sito, da caricare su Cloudflare Pages.
# Uso: doppio clic su questo file (oppure ./prepara-pubblicazione.command nel Terminale).
# Non pubblica niente: prepara solo la cartella.
# Restano fuori: tutto ciò che è in .gitignore + i file di lavoro qui sotto.
set -euo pipefail
cd "$(dirname "$0")"

OUT="da-pubblicare"
ESCLUDI=("README.md" ".gitignore" "prepara-pubblicazione.command" "genera-pagine.py" "anteprima.py" "wrangler.toml" "versiona.py")
ESCLUDI_CARTELLE=("sito-precedente/" ".claude/" "functions/" "database/")   # archivio, impostazioni, codice server e schema del database: non vanno tra i file pubblici

# 1) Rigenera le versioni it/ en/ es/ da index.html + i18n.js
python3 genera-pagine.py

rm -rf -- "$OUT"
mkdir "$OUT"

# 2) Copia i file del sito rispettando .gitignore (anche i file nuovi non ancora salvati in Git)
git ls-files --cached --others --exclude-standard -z . | while IFS= read -r -d '' f; do
  for e in "${ESCLUDI[@]}"; do [[ "$f" == "$e" ]] && continue 2; done
  for d in "${ESCLUDI_CARTELLE[@]}"; do [[ "$f" == "$d"* ]] && continue 2; done
  [[ -f "$f" ]] || continue
  mkdir -p "$OUT/$(dirname "$f")"
  cp -p "$f" "$OUT/$f"
done

# 3) Numeri di versione su CSS e JS: i visitatori vedono subito gli aggiornamenti (niente copie vecchie in memoria)
python3 versiona.py

echo ""
echo "Cartella pronta: $(pwd)/$OUT"
echo "Peso: $(du -sh "$OUT" | cut -f1), $(find "$OUT" -type f | wc -l | tr -d ' ') file"
