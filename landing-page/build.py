#!/usr/bin/env python3
"""
╔══════════════════════════════════════════════════════╗
║   VORTEXIS — Build (cache busting automático)        ║
╚══════════════════════════════════════════════════════╝

Gera a pasta `dist/`, pronta para publicar, com:

  - style.css e main.js renomeados incluindo um hash do próprio
    conteúdo (ex: style.9f3a1c2b4d.css). O nome muda sozinho
    sempre que o conteúdo muda — nunca é preciso editar nenhum
    número de versão manualmente.
  - index.html com as referências a esses arquivos já atualizadas
    para os nomes com hash.
  - .htaccess copiado (define os cabeçalhos de cache corretos
    para cada tipo de arquivo).
  - Demais arquivos (imagens, favicon, PDF etc.) copiados como estão.

Uso:
    python build.py

Depois, publique TODO o conteúdo da pasta dist/ no servidor,
substituindo o conteúdo publicado anteriormente.
"""

import hashlib
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"

HASH_LEN = 10
HASHED_ASSETS = ("style.css", "main.js")
IGNORE = {"dist", "build.py", "server.py", ".git", ".gitignore", "__pycache__"}


def content_hash(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()[:HASH_LEN]


def hashed_name(path: Path) -> str:
    return f"{path.stem}.{content_hash(path)}{path.suffix}"


def main():
    if not (ROOT / "index.html").exists():
        raise SystemExit("index.html não encontrado — rode este script dentro de landing-page/.")

    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()

    # Copia tudo (imagens, favicon, .htaccess, pdf, etc.)
    for item in ROOT.iterdir():
        if item.name in IGNORE:
            continue
        if item.is_dir():
            shutil.copytree(item, DIST / item.name)
        else:
            shutil.copy2(item, DIST / item.name)

    # Renomeia CSS/JS com hash de conteúdo
    renamed = {}
    for asset in HASHED_ASSETS:
        src = ROOT / asset
        if not src.exists():
            continue
        new_name = hashed_name(src)
        shutil.copy2(src, DIST / new_name)
        (DIST / asset).unlink()
        renamed[asset] = new_name

    # Atualiza as referências dentro do index.html publicado
    html_path = DIST / "index.html"
    html = html_path.read_text(encoding="utf-8")
    for old, new in renamed.items():
        html, n = re.subn(rf'(["\']){re.escape(old)}(["\'])', rf"\g<1>{new}\g<2>", html)
        if n == 0:
            print(f"  aviso: nenhuma referência a '{old}' encontrada no index.html")
    html_path.write_text(html, encoding="utf-8")

    print(f"Build concluído em: {DIST}")
    for old, new in renamed.items():
        print(f"  {old}  ->  {new}")
    print("\nPróximo passo: publique TODO o conteúdo de dist/ no servidor,")
    print("substituindo os arquivos existentes (inclusive o .htaccess).")


if __name__ == "__main__":
    main()
