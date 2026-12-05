// Prévia local estática; apenas sessão anônima fictícia, sem conexão ao banco.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../public_html/',import.meta.url));
const fixtures = process.argv.includes('--fixtures') ? JSON.parse(await readFile(new URL('./dom-fixtures.json', import.meta.url), 'utf8')) : null;
if (fixtures) { fixtures['auth/me'].csrf='preview-only'; fixtures['auth/me'].name='Terapeuta · demonstração'; fixtures['auth/me'].tenant.name='Consultório de demonstração'; }
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1:8871');
  res.setHeader('Cache-Control','no-store');
  if(url.pathname==='/responsive.html'||url.pathname==='/landing-preview.html'){
    res.setHeader('Content-Type','text/html; charset=utf-8');
    const width = [320,390,430,768,1280].includes(Number(url.searchParams.get('width'))) ? Number(url.searchParams.get('width')) : 390;
    return res.end(`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Prévia mobile — Vortexis Clinic</title><style>body{font:14px system-ui;background:#edf2f4;color:#173b63;margin:16px}h1{font-size:20px}iframe{display:block;width:${width}px;height:720px;border:1px solid #bccdd6;border-radius:12px;background:#fff}nav{display:flex;gap:16px;margin-bottom:16px}</style><h1>Vortexis Clinic · prévia ${width} px</h1><p>Somente dados fictícios. Sem conexão ao banco de produção.</p><nav>${[320,390,430,768,1280].map(w=>`<a href="?width=${w}">${w} px</a>`).join('')}</nav><iframe title="Vortexis Clinic mobile" src="${url.pathname==='/landing-preview.html'?'/':'/sistema/'}"></iframe></html>`);
  }
  if(url.pathname==='/api/clinic.php'){
    res.setHeader('Content-Type','application/json');
    if(url.searchParams.get('r')==='auth/session')return res.end(JSON.stringify({ok:true,data:{csrf:'preview-only',registration_enabled:true,environment:process.argv.includes('--showcase')?'showcase':'development'}}));
    if (fixtures && req.method === 'GET') {
      const route = url.searchParams.get('r');
      const data = fixtures[route] || (route === 'notes' ? {items:[]} : null);
      if(data) return res.end(JSON.stringify({ok:true,data}));
    }
    res.statusCode=401;return res.end(JSON.stringify({ok:false,error:{code:'unauthenticated',message:'Prévia local sem login.'}}));
  }
  if(url.pathname==='/api/contact.php') { res.setHeader('Content-Type','application/json');res.statusCode=req.method==='GET'?200:503;return res.end(JSON.stringify({available:false,csrf:'preview-only',ok:false})); }
  if(url.pathname==='/api/site.php') { res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({ok:true,data:{pages:{home:null,therapists:null},systems:[]}})); }
  try{
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if((file!==path.resolve(root)&&!file.startsWith(root))||path.extname(file)==='.php'||url.pathname.split('/').some(part=>part.startsWith('.')))throw new Error('not-public');
    if((await stat(file)).isDirectory())file=path.join(file,'index.html');
    res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
  }catch{res.statusCode=404;res.end('Not found');}
}).listen(8871,'127.0.0.1',()=>console.log('Prévia local: http://127.0.0.1:8871/sistema/'));
