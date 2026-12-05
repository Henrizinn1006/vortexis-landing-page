from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib,io,json,urllib.request
from PIL import Image,ImageChops,ImageStat
root=Path(__file__).resolve().parents[1];release=root/'release/landing-20261125'
manifest=json.loads((release/'manifest.json').read_text(encoding='utf-8'))
def check(item):
    name,expected=item
    with urllib.request.urlopen('https://vortexisclinic.com.br/'+name,timeout=30) as response:
        data=response.read();mime=response.headers.get_content_type();status=response.status
    result={'path':name,'status':status,'matches':hashlib.sha256(data).hexdigest()==expected,'content_type':mime}
    result['verified']=result['matches']
    # The hosting image optimizer recompresses JPEGs. Compare decoded pixels
    # and dimensions; keep exact SHA-256 verification for all source files.
    if name.endswith('.jpg') and not result['matches']:
        local=Image.open(root/'public_html'/name).convert('RGB')
        remote=Image.open(io.BytesIO(data)).convert('RGB')
        result['same_dimensions']=local.size==remote.size
        if result['same_dimensions']:
            difference=sum(ImageStat.Stat(ImageChops.difference(local,remote)).mean)/3
            result['mean_pixel_difference']=difference
            result['verified']=mime=='image/jpeg' and difference<1.0
    return result
with ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,manifest.items()))
(release/'production-verification.json').write_text(json.dumps(results,indent=2),encoding='utf-8')
for r in results:print(('OK' if r['verified'] else 'DIVERGENTE')+' '+r['path'])
assert all(r['verified'] and r['status']==200 for r in results),'Publicação incompleta'
print(f'Publicação verificada: {len(results)} recursos; código idêntico e imagens verificadas após recompressão da hospedagem.')
