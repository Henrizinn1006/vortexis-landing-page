"""Guarda a versão pública anterior e prepara apenas os arquivos do PWA."""
import hashlib
import json
from pathlib import Path
import urllib.request
import zipfile

root=Path(__file__).resolve().parents[1]
release=root/'release/pwa-20261123'
release.mkdir(parents=True,exist_ok=True)
files=['sistema/index.html','sistema/.htaccess','sistema/manifest.webmanifest','sistema/sw.js','sistema/offline.html','sistema/assets/app.js','sistema/assets/pwa.js','sistema/assets/pwa.css','sistema/assets/offline.css','sistema/icons/clinic-192.png','sistema/icons/clinic-512.png','sistema/icons/apple-touch-icon.png']
previous=release/'previous'
previous.mkdir(exist_ok=True)
for path in ['sistema/index.html','sistema/assets/app.js']:
    out=previous/path
    if not out.exists():
        out.parent.mkdir(parents=True,exist_ok=True)
        with urllib.request.urlopen('https://vortexisclinic.com.br/'+path,timeout=30) as response:
            out.write_bytes(response.read())
before=(previous/'sistema/assets/app.js').read_text(encoding='utf-8')
after=(root/'public_html/sistema/assets/app.js').read_text(encoding='utf-8')
base=after.replace("import { installButton } from './pwa.js';\n",'',1).replace('${installButton()}','')
if before.replace('\r\n','\n')!=base:
    import difflib
    print('Diferenças de base detectadas; revisar antes de publicar:')
    print(''.join(difflib.unified_diff(before.splitlines(True),base.splitlines(True)))[:12000])
    raise SystemExit(2)
with zipfile.ZipFile(release/'pwa-update.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for path in files: archive.write(root/'public_html'/path,path)
(release/'manifest.json').write_text(json.dumps({p:hashlib.sha256((root/'public_html'/p).read_bytes()).hexdigest() for p in files},indent=2),encoding='utf-8')
print('Base remota preservada; pacote PWA pronto:',len(files),'arquivos.')
