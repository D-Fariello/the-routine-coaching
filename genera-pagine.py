#!/usr/bin/env python3
"""Aggiorna i testi francesi di index.html da i18n.js e genera it/, en/, es/ (index.html).

Unico posto per i testi: i18n.js. index.html contiene la struttura della pagina;
i suoi testi francesi vengono riscritti da qui (servono a Google e alle anteprime dei link).

Si lancia da solo con prepara-pubblicazione.command. A mano:  python3 genera-pagine.py
Non modificare a mano le pagine generate: vengono riscritte ogni volta.
Se in i18n.js manca un testo in una lingua, resta quello francese (e lo script lo segnala).
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SITE_URL = "https://theroutineofficial.com"   # dominio: cambiarlo anche in index.html, robots.txt, sitemap.xml
LANGS = {"it": "it_IT", "en": "en_GB", "es": "es_ES"}
IN_LANGUAGE = {"it": "it-IT", "en": "en-GB", "es": "es-ES"}


def load_i18n():
    """Legge i18n.js (chiavi semplici, stringhe tra virgolette doppie) come JSON."""
    src = (ROOT / "i18n.js").read_text(encoding="utf-8")
    body = src.split("export const i18n =", 1)[1].strip().rstrip(";")
    # stringhe lasciate intatte; commenti tolti; chiavi senza virgolette → "chiavi"
    token = re.compile(r'("(?:[^"\\]|\\.)*")|(//[^\n]*)|([A-Za-z_$][\w$]*)(?=\s*:)')
    body = token.sub(lambda m: m.group(1) or ("" if m.group(2) else f'"{m.group(3)}"'), body)
    body = re.sub(r',(\s*[}\]])', r'\1', body)                                   # virgole finali
    return json.loads(body)


def flat(d, prefix=""):
    out = {}
    for k, v in d.items():
        if isinstance(v, dict):
            out.update(flat(v, f"{prefix}{k}."))
        else:
            out[f"{prefix}{k}"] = v
    return out


def apply_texts(s, T):
    """Inserisce i testi di una lingua negli elementi data-i18n / data-i18n-html / data-i18n-attr e nel <head>."""
    # 1) Testi: data-i18n (testo), data-i18n-html (HTML), data-i18n-attr (attributi)
    s = re.sub(r'(<(\w+)[^>]*?data-i18n="([\w.]+)"[^>]*>)(.*?)(</\2>)',
               lambda m: m.group(1) + html.escape(T(m.group(3)), quote=False) + m.group(5), s, flags=re.S)
    s = re.sub(r'(<(\w+)[^>]*?data-i18n-html="([\w.]+)"[^>]*>)(.*?)(</\2>)',
               lambda m: m.group(1) + T(m.group(3)) + m.group(5), s, flags=re.S)

    def attrs(m):
        tag = m.group(0)
        for pair in m.group(1).split(";"):
            attr, key = [x.strip() for x in pair.split(":")]
            val = html.escape(T(key), quote=True)
            if re.search(rf'\s{attr}="[^"]*"', tag):
                tag = re.sub(rf'(\s{attr}=)"[^"]*"', lambda mm: f'{mm.group(1)}"{val}"', tag, count=1)
            else:
                tag = tag.replace(" data-i18n-attr=", f' {attr}="{val}" data-i18n-attr=', 1)
        return tag
    s = re.sub(r'<[^>]*?data-i18n-attr="([^"]+)"[^>]*>', attrs, s)
    title, desc = html.escape(T("meta.title"), quote=True), html.escape(T("meta.description"), quote=True)
    s = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">', s, count=1)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{title}">', s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{desc}">', s, count=1)
    s = re.sub(r'<meta property="og:image:alt" content="[^"]*">', f'<meta property="og:image:alt" content="{title}">', s, count=1)
    return s


def build(lang, fr, tr, page):
    missing = sorted(k for k in fr if k not in tr and not k.startswith("tbd."))
    T = lambda k: tr.get(k, fr.get(k, k))
    s = apply_texts(page, T)

    # 2) <head>: lingua, immagine di condivisione, canonical
    s = s.replace('<html lang="fr">', f'<html lang="{lang}">', 1)
    s = s.replace(f'{SITE_URL}/img/og-image.jpg', f'{SITE_URL}/img/og-image-{lang}.jpg')
    s = s.replace('<meta property="og:locale" content="fr_FR">', f'<meta property="og:locale" content="{LANGS[lang]}">')
    s = s.replace(f'<link rel="canonical" href="{SITE_URL}/">', f'<link rel="canonical" href="{SITE_URL}/{lang}/">')
    s = s.replace(f'<meta property="og:url" content="{SITE_URL}/">', f'<meta property="og:url" content="{SITE_URL}/{lang}/">')
    s = s.replace('"inLanguage": "fr-FR"', f'"inLanguage": "{IN_LANGUAGE[lang]}"')

    # 3) Lingue: pagina corrente evidenziata
    s = s.replace(' lang="fr" aria-current="true">', ' lang="fr">')
    a = s.index('<a class="lang__btn" data-lang="%s"' % lang)
    flag = re.search(r'<svg class="flag".*?</svg>', s[a:], flags=re.S).group(0).replace('flag-uk-m', 'flag-uk-c')
    s = re.sub(r'(<span class="lang__flag">).*?(</span>)', lambda m: m.group(1) + flag + m.group(2), s, count=1, flags=re.S)
    s = s.replace(f'data-lang="{lang}" href="{lang}/"', f'data-lang="{lang}" href="./"')
    s = re.sub(rf'(data-lang="{lang}"[^>]*?)>', r'\1 aria-current="true">', s, count=1)
    s = s.replace('data-lang="fr" href="./"', 'data-lang="fr" href="../"')
    for other in LANGS:
        if other != lang:
            s = s.replace(f'data-lang="{other}" href="{other}/"', f'data-lang="{other}" href="../{other}/"')

    # 4) Percorsi relativi → ../ (tranne ancore, link assoluti e link già sistemati)
    keep = ("#", "http", "/", "data:", "mailto:", "./", "../", "mentions-legales.html", "confidentialite.html")   # pagine legali tradotte in ogni cartella
    s = re.sub(r'\b(src|href|poster)="([^"]+)"',
               lambda m: m.group(0) if m.group(2).startswith(keep) else f'{m.group(1)}="../{m.group(2)}"', s)

    s = s.replace("<!doctype html>", "<!doctype html>\n<!-- FILE GENERATO da genera-pagine.py: modificare index.html / i18n.js, non questo file -->", 1)
    out = ROOT / lang / "index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(s, encoding="utf-8")
    note = f"  ({len(missing)} testi ancora in francese)" if missing else ""
    print(f"✓ {out.relative_to(ROOT)} generato{note}")


def main():
    data = load_i18n()
    fr = flat(data["fr"])
    # 0) Pagina francese: testi riscritti da i18n.js (un solo posto da modificare)
    index = ROOT / "index.html"
    old = index.read_text(encoding="utf-8")
    page = apply_texts(old, lambda k: fr.get(k, k))
    if page != old:
        index.write_text(page, encoding="utf-8")
        print("✓ index.html: testi francesi aggiornati da i18n.js")
    dashes = [k for k, v in fr.items() if "–" in v or "—" in v]
    for lang in LANGS:
        tr = flat(data.get(lang, {}))
        dashes += [f"{lang}.{k}" for k, v in tr.items() if "–" in v or "—" in v]
        build(lang, fr, tr, page)
    if dashes:
        print("⚠ Trattini lunghi nei testi:", ", ".join(dashes))


if __name__ == "__main__":
    main()
