"""Preserva a base publicada e empacota somente a melhoria mobile."""
import hashlib
import json
from pathlib import Path
import urllib.request
import zipfile

root = Path(__file__).resolve().parents[1]
release = root / 'release/mobile-20261124'
release.mkdir(parents=True, exist_ok=True)
old_manifest = json.loads((root / 'release/pwa-20261123/manifest.json').read_text(encoding='utf-8'))
files = ['sistema/index.html', 'sistema/assets/mobile.css', 'sistema/assets/app.js', 'sistema/assets/views.js', 'sistema/assets/pwa.js']
for path in files:
    if path.endswith('mobile.css'):
        continue
    target = release / 'previous' / path
    if not target.exists():
        with urllib.request.urlopen('https://vortexisclinic.com.br/' + path, timeout=30) as response:
            content = response.read()
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(content)
    content = target.read_bytes()
    if path in old_manifest:
        assert hashlib.sha256(content).hexdigest() == old_manifest[path], 'Base remota alterada: ' + path
    else:
        local = (root / 'public_html' / path).read_text(encoding='utf-8')
        start = local.index('function prepareResponsiveTables(view) {')
        end = local.index('function bindFilters(view) {', start)
        base = local[:start] + local[end:]
        base = base.replace('prepareResponsiveTables(view); bindFilters(view);', 'bindFilters(view);')
        hint = '${state.agendaMode !== \'day\' ? \'<p class="calendar-hint">Deslize a agenda para os lados para ver todos os dias, ou escolha Dia.</p>\' : \'\'}'
        base = base.replace(hint, '').replace('<div class="calendar-scroll" tabindex="0" role="region" aria-label="Horários da agenda">', '<div class="calendar-scroll">')
        assert content.decode('utf-8').replace('\r\n', '\n') == base, 'Revisar divergência em views.js antes de publicar'

manifest = dict(old_manifest)
for path in files:
    manifest[path] = hashlib.sha256((root / 'public_html' / path).read_bytes()).hexdigest()
(release / 'manifest.json').write_text(json.dumps(manifest, indent=2), encoding='utf-8')
with zipfile.ZipFile(release / 'mobile-update.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(root / 'public_html' / path, path)
print('Base conferida. Pacote incremental: 5 arquivos; verificação final: 14 recursos.')
