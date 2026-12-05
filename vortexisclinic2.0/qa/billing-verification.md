# Verificação de assinaturas — 13/11/2026

- Aplicadas no banco local as migrations 003 (cobranças, pagamentos e tokens) e 004 (precisão de eventos). Nenhuma tabela clínica foi substituída.
- 7 testes de integração de cobrança aprovados em banco separado: bloqueio e permissões, tokens, expiração, limite de usos, notificações repetidas, validação de vendedor/valor/ambiente, estorno, recorrência, HMAC e checkout com transporte sintético.
- 30 testes existentes da API clínica aprovados: isolamento, agenda, financeiro, prontuário, documentos, CSRF, relatórios e autenticação.
- 29 testes existentes de interface aprovados.
- 5 testes novos de interface aprovados: preços, seleção de planos e métodos, preparação sem credenciais, erro no token preservando conteúdo, permissões e variantes dos tokens.
- Sintaxe dos arquivos PHP de aplicação/API/utilitários validada; JavaScript de cobrança validado.
- Conferido no navegador local: menu Minha assinatura, R$ 45 mensal, R$ 400 anual, seleção anual no cartão atualizando as condições, pagamento desativado e campo de resgate disponível.
- Pré-verificação de cobrança retorna falha esperada enquanto pagamentos e bloqueio estão desativados. Não houve chamada autenticada, cobrança, transferência ou assinatura real no Mercado Pago.

Limite: respostas do Mercado Pago foram simuladas nos testes do checkout e de eventos; é necessária homologação com credenciais, conta vendedora, HTTPS público, webhook e meios de pagamento habilitados antes da ativação comercial. O cron de conciliação foi implementado, mas seu agendamento pertence à hospedagem de produção.
