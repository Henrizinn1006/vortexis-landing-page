"""Confere recursos públicos publicados, sem login nem dados clínicos."""
import concurrent.futures
import hashlib
import io
import json
import struct
import sys
from pathlib import Path
from PIL import Image
import urllib.error
import urllib.request

root = Path(__file__).resolve().parents[1]
release = root / 'release' / (sys.argv[1] if len(sys.argv) > 1 else 'mobile-20261124')
manifest = json.loads((release / 'manifest.json').read_text(encoding='utf-8'))
origin = 'https://vortexisclinic.com.br/'

def check(item):
    path, expected = item
    if path.endswith('.htaccess'):
        try:
            urllib.request.urlopen(origin + path, timeout=30)
        except urllib.error.HTTPError as error:
            assert error.code in (403, 404), (path, error.code)
            return {'path': path, 'status': error.code, 'private': True}
        raise AssertionError('.htaccess exposto')
    with urllib.request.urlopen(origin + path, timeout=30) as response:
        content = response.read()
        assert response.status == 200
        matches = hashlib.sha256(content).hexdigest() == expected
        mime = response.headers.get_content_type()
        cache = response.headers.get('Cache-Control', '')
        pixels_equal = None
        if path.endswith('.webmanifest'):
            assert mime == 'application/manifest+json', mime
        if path.endswith('sw.js'):
            assert mime in ('text/javascript', 'application/javascript', 'application/x-javascript'), mime
            assert 'no-cache' in cache, cache
        if path.endswith('.png'):
            assert mime == 'image/png', mime
            out = release / 'observed' / path
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_bytes(content)
            png_size = struct.unpack('>II', content[16:24])
            local_size = struct.unpack('>II', (root / 'public_html' / path).read_bytes()[16:24])
            assert png_size == local_size, (path, png_size, local_size)
            # A camada de entrega pode recomprimir PNG sem alterar a imagem.
            pixels_equal = Image.open(io.BytesIO(content)).convert('RGBA').tobytes() == Image.open(root / 'public_html' / path).convert('RGBA').tobytes()
            assert pixels_equal, path
        return {'path': path, 'status': response.status, 'sha256_matches': matches, 'pixels_equal': pixels_equal, 'bytes': len(content), 'content_type': mime, 'cache_control': cache}

with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(check, manifest.items()))
(release / 'production-verification.json').write_text(json.dumps(results, indent=2), encoding='utf-8')
passed = all(result.get('sha256_matches') or result.get('pixels_equal') or result.get('private') for result in results)
print(json.dumps({'verified': len(results), 'result': 'PASS' if passed else 'FAIL'}, indent=2))
raise SystemExit(0 if passed else 1)
