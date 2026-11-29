#!/usr/bin/env python3
"""Aggiunge un numero di versione (?v=...) a style.css, main.js, content.js e i18n.js nella cartella da-pubblicare.

Il numero cambia solo quando cambia il file: così i browser scaricano subito la versione nuova
invece di usare quella vecchia che hanno in memoria (Cloudflare la conserva fino a 4 ore).
Lo lancia prepara-pubblicazione.command. Modifica solo da-pubblicare, mai i file su cui si lavora.
"""
import hashlib
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent / "da-pubblicare"


def version(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


def main():
    if not OUT.is_dir():
        sys.exit("Cartella da-pubblicare mancante: lanciare prima prepara-pubblicazione.command")

    # 1) main.js importa content.js e i18n.js: prima versiono loro, poi main.js (che così cambia anch'esso)
    main_js = OUT / "main.js"
    s = main_js.read_text(encoding="utf-8")
    for name in ("content.js", "i18n.js"):
        v = version(OUT / name)
        s, n = re.subn(rf'from "\./{re.escape(name)}(\?v=\w+)?"', f'from "./{name}?v={v}"', s)
        assert n == 1, f"import di {name} non trovato in main.js"
    main_js.write_text(s, encoding="utf-8")

    # 2) tutte le pagine: style.css e main.js con il numero di versione
    files = {"style.css": version(OUT / "style.css"), "main.js": version(main_js)}
    pages = 0
    for page in OUT.rglob("*.html"):
        h = page.read_text(encoding="utf-8")
        new = h
        for name, v in files.items():
            new = re.sub(rf'((?:href|src)="(?:\.\./|/)?{re.escape(name)})(\?v=\w+)?"', rf'\1?v={v}"', new)
        if new != h:
            page.write_text(new, encoding="utf-8")
            pages += 1
    print(f"✓ versioni aggiornate (style.css {files['style.css']}, main.js {files['main.js']}) in {pages} pagine")


if __name__ == "__main__":
    main()
