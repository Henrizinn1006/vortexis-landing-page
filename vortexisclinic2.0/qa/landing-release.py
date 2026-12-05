"""Pacote incremental, backup público anterior e inventário de pendências."""
from pathlib import Path
import hashlib,json,re,urllib.request,zipfile
root=Path(__file__).resolve().parents[1]
release=root/'release/landing-20261125';release.mkdir(parents=True,exist_ok=True)
public=['index.html','assets/css/sales.css','assets/css/contact-widget.css','assets/js/main.js','assets/js/config.js','assets/js/components/contact.js','assets/js/tracking-config.js','sistema-para-terapeutas/index.html','politica-de-privacidade/index.html','termos-de-uso/index.html']
public+=['assets/images/'+name+'.jpg' for name in ['agenda','clientes','financeiro','relatorios','mobile','acesso','compartilhamento']]
previous=['index.html','assets/js/main.js','assets/js/config.js','assets/js/components/contact.js','sistema-para-terapeutas/index.html']
for name in previous:
    p=release/'previous/public_html'/name;p.parent.mkdir(parents=True,exist_ok=True)
    if not p.exists():
        with urllib.request.urlopen('https://vortexisclinic.com.br/'+name,timeout=30) as response:p.write_bytes(response.read())
manifest={name:hashlib.sha256((root/'public_html'/name).read_bytes()).hexdigest() for name in public}
(release/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
with zipfile.ZipFile(release/'landing-update.zip','w',zipfile.ZIP_DEFLATED) as package:
    for name in public:package.write(root/'public_html'/name,'public_html/'+name)
    package.write(root/'server/contact-service.php','server/contact-service.php')
report='''# Landing comercial — 25/11/2026

## Alterações

- Página comercial com as 12 seções do briefing, mantendo a paleta, tipografia e logos originais.
- Contato: (11) 97229-1006 / WhatsApp 5511972291006 e vortexistec@gmail.com.
- Demonstração grátis e solicitação de 7 dias de teste pelo WhatsApp. A ativação automática do período de teste no sistema não foi alterada nesta entrega.
- Prints reais da interface com dados exclusivamente fictícios: agenda, clientes, financeiro, relatórios, celular e login. Nenhum paciente real foi fotografado.
- Formulário com nome, WhatsApp, profissão e mensagem; validação no cliente/servidor, CSRF e anti-spam oculto. Quando SMTP está indisponível, prepara uma mensagem e exige que o visitante conclua o envio no WhatsApp. Nunca apresenta a confirmação de recebimento antes de uma entrega aceita pelo servidor de e-mail.
- Política de Privacidade e Termos de Uso como conteúdo base para revisão; WhatsApp flutuante nas quatro páginas públicas.
- SEO, Open Graph com imagem própria da página, favicon, títulos, textos alternativos e imagens posteriores com lazy loading.
- IDs do Google Analytics e Meta Pixel reservados em assets/js/tracking-config.js; coleta desativada. A ativação exige IDs reais, configuração de consentimento e atualização restrita da CSP para os serviços escolhidos.
- O conteúdo publicado no administrador continua podendo substituir os campos que já eram gerenciados. As novas seções estão nos arquivos da landing.

## Verificações

- 12 testes de validação/interface do contato e 14 testes com PHP + SMTP TLS local aprovados. Nenhuma mensagem real foi enviada.
- check.mjs e check-sales.mjs aprovados: links, âncoras, ARIA, imagens, contatos e integridade das logos originais.
- Larguras 320, 390, 430, 768 e 1280 px: documento sem transbordamento horizontal; imagens presentes. Menu móvel e formulário com continuação no WhatsApp conferidos visualmente em 390 px.
- A estrutura do sistema clínico, banco, cobrança e PWA não é alterada pelo pacote da landing.

## Pendências operacionais

- Configurar SMTP privado para envio direto ao e-mail. Enquanto isso, o contato funciona por links e formulário com continuação no WhatsApp. O endereço comercial não é uma credencial de SMTP.
- Definir como ativar e encerrar os 7 dias de teste no sistema; o anúncio e a solicitação estão preparados, mas não há ativação automática nova.
- Lembretes automáticos e controle de saídas/despesas não foram encontrados na versão existente, portanto não são anunciados como recursos disponíveis.
- Depoimentos, condições comerciais e informações legais abaixo aguardam confirmação. Não foram inventados.

## Campos [PREENCHER]
'''
for name in ['index.html','politica-de-privacidade/index.html','termos-de-uso/index.html','assets/js/tracking-config.js']:
    fills=re.findall(r'\[PREENCHER:[^\]]+\]',(root/'public_html'/name).read_text(encoding='utf-8'))
    if fills:
        report+='\n### '+name+'\n\n'+'\n'.join('- '+v for v in dict.fromkeys(fills))+'\n'
report+='\nReferência para a revisão de cookies: [guia da ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_orientativo_cookies_e_protecao_de_dados_pessoais). As páginas são uma base a completar, não uma certificação de conformidade.\n'
(root/'docs/LANDING-20261125.md').write_text(report,encoding='utf-8')
print(f'Pacote pronto: {len(public)} arquivos públicos + serviço de contato privado. Nenhuma configuração ou credencial incluída.')
