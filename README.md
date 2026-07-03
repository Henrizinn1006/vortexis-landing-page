# Vortexis Landing Page

Repositório local para a landing page do projeto Vortexis.

Conteúdo:
- `landing-page/index.html`
- `landing-page/main.js`
- `landing-page/style.css`
- `landing-page/server.py` — servidor local para desenvolvimento
- `landing-page/build.py` — gera a pasta `dist/` para publicação
- `landing-page/.htaccess` — cabeçalhos de cache (copiado para `dist/` no build)

Este repositório foi inicializado com commits em português.

## Publicando uma nova versão

Nunca publique os arquivos de `landing-page/` diretamente no servidor.
Sempre gere o build antes:

```bash
cd landing-page
python build.py
```

Isso cria `landing-page/dist/`, com `style.css` e `main.js` renomeados
incluindo um hash do conteúdo (ex: `style.9f3a1c2b4d.css`) e o
`index.html` já apontando para os nomes novos. O nome muda sozinho
sempre que o conteúdo muda — não é preciso editar nenhum número de
versão manualmente.

Envie **todo o conteúdo** de `dist/` para o servidor (via FTP/cPanel),
substituindo os arquivos publicados anteriormente, incluindo o
`.htaccess`. Combinado com os cabeçalhos de cache do `.htaccess`, todo
usuário passa a receber a versão nova automaticamente no próximo
carregamento da página — sem precisar limpar cache, usar aba anônima
ou dar Ctrl+F5.
