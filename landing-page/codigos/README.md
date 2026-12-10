# Vortexis — site em movimento

A página principal continua em `../index.html`. Os códigos do novo visual estão nesta pasta:

- `site.css`: identidade visual, layout responsivo, estados de interação e animações.
- `site.js`: navegação, abas de soluções, filtros do portfólio, prévias de projetos, circuitos do contato e controles compartilhados de movimento.
- `vortex.js`: vórtice da abertura, com braços espirais, partículas convergindo para um núcleo escuro, brilho em camadas e profundidade controlada pelo ponteiro.
- `brand-core.js`: composição da marca na seção A Vortexis, com logo original, núcleo de vidro, órbitas em perspectiva e partículas de luz. Respeita os mesmos controles de movimento da página.

Não há instalação de dependências nem etapa de build. Abra `index.html` ou, a partir de `landing-page`, execute `python server.py --no-browser` para servir o site localmente. Os antigos `style.css` e `main.js` foram preservados e não são carregados pela nova página.

## Conteúdo e contato

Textos, projetos, imagens e botões ficam no HTML. As descrições das prévias ampliadas ficam em `projectData`, no JavaScript. O WhatsApp e o e-mail atuais foram mantidos; escolher uma solução apenas preenche o assunto da conversa, sem enviar mensagens automaticamente.

## Movimento e acessibilidade

- Vórtice próprio com três braços espirais, núcleo luminoso, até 2.000 partículas em movimento para o centro e profundidade que reage ao ponteiro. O brilho usa uma camada de luz em resolução reduzida; no celular, são menos partículas e filamentos.
- Circuitos luminosos no contato: pulsos azuis, cianos e roxos percorrem uma grade de pontos, como no visual original. A animação respeita a pausa, o movimento reduzido e a visibilidade da seção.
- Revelações na rolagem, faixa contínua, ilustrações animadas, luz nos cartões, reflexos de vidro e botões magnéticos.
- Controle para pausar animações, guardado apenas durante a sessão. A preferência de movimento reduzido do dispositivo tem prioridade.
- Canvas limitado a 30 quadros por segundo, resolução e geometria menores no celular. O loop para quando sai da tela ou quando a aba fica oculta.
- Abas com setas, Home e End; diálogo com fechamento por Escape e retorno do foco; menu mobile com estado acessível.
- Navegação, textos e contatos permanecem disponíveis sem JavaScript. O vórtice tem a marca estática como alternativa.

As únicas dependências remotas de apresentação são as fontes do Google Fonts; há fontes de sistema como alternativa. Logos e imagens do portfólio são locais.
