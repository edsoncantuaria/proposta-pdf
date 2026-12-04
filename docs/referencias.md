# Referências e lacunas de produto (atualizado para v0.3.0, 2026-12-03)

Regra do padrão: inspiração é estrutura e princípio. Nenhum layout, texto ou identidade foi copiado.

## Limites da pesquisa (leia antes)

- **Mobbin, Refero, Page Flows e Land-book** respondem com a página pública, mas o conteúdo de telas e fluxos fica atrás de login (Land-book devolveu 403 por `curl`). **Não vi telas completas desses acervos.** Não entram como evidência visual verificada.
- A base real desta pesquisa são **páginas oficiais dos fornecedores** e **comparativos públicos** (G2, Capterra e reviews técnicos) de 9 produtos: **PandaDoc, Proposify, Qwilr, Bonsai, HoneyBook, Better Proposals, DocuSign, Notion e Pitch**. Texto de fornecedor é marketing: serve como mapa de recursos esperados pelo mercado, não como prova de qualidade.
- **PandaDoc**: o site oficial aplica checkpoint de navegador; os dados vêm das páginas indexadas do próprio PandaDoc e de comparativos (G2/Capterra).
- Preços mudam com frequência; **não** cito valores.

## Matriz: recurso × produto × Brio (estado atual, pós-v0.2.0)

Legenda: **Sim** = nativo; **Parcial** = existe parte do fluxo; **Não** = ausente; **Fora** = fora de escopo deliberado.

| Recurso | PandaDoc | Proposify | Qwilr | Bonsai | HoneyBook | Better Proposals | DocuSign | Notion | Pitch | **Brio hoje** |
|---|---|---|---|---|---|---|---|---|---|---|
| Proposta como link web + PDF | Sim | Sim | Sim (web) | Sim | Sim (Smart File) | Sim | Não (só PDF) | Sim (web) | Sim (deck) | **Sim** (PDF fiel + link público) |
| Versões imutáveis após envio | Parcial | Parcial | Não (edita ao vivo) | Não | Parcial | Parcial | Sim (envelope) | Não | Não | **Sim** (v+1 trava anterior) |
| Catálogo + modelos reutilizáveis | Sim | Sim | Sim | Sim | Sim | Sim | Parcial | Sim | Sim | **Sim** (editáveis + CSV) |
| Itens opcionais interativos (cliente marca e recalcula) | Sim | Sim | Sim | Não | Sim | Sim | Não | Parcial (toggles) | Não | **Parcial** (exibe opcionais, mas cliente não marca nem recalcula) |
| Assinatura eletrônica + trilha de auditoria | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Não | Não | **Sim** (Lei 14.063/2020, Ed25519, `/verificar`, TOTP, anexo ICP-Brasil) |
| Envio da proposta / lembrete por e-mail pelo app | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Não | Parcial | **Não** (SMTP existe só para código de assinatura e reset de senha) |
| Notificação quando cliente abre, comenta ou assina | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Parcial | Sim | **Não** (registra evento no banco, mas não avisa o emissor por e-mail nem no app) |
| Comentários e negociação (cliente ↔ emissor) | Sim | Parcial (interno) | Chat externo | Não | Sim (portal) | Chat externo | Não | Sim (inline) | Sim | **Parcial** (cliente comenta, mas emissor não responde nem resolve na proposta) |
| Follow-up / lembrete acionável | Sim (auto) | Manual | Parcial | Parcial | Sim (auto) | Sim (Nudge) | Sim (auto) | Não | Não | **Parcial** (lista "Pede atenção" + texto WhatsApp; sem envio por e-mail nem registro de lembrete) |
| Pagamento / cobrança por boleto ligada às parcelas | Sim (gateway) | Sim (Stripe) | Sim (Stripe) | Sim | Sim | Sim (Stripe) | Parcial | Não | Não | **Não** (só campo de texto livre; sem boletos por parcela nem conferência) |
| Comparação visual entre versões (v1 vs v2) | Parcial | Não | Não | Não | Não | Não | Não | Sim (histórico) | Não | **Não** (lista versões, mas não mostra o que mudou de preço/itens/prazo) |
| Busca global e atalhos de teclado (`Ctrl+K`) | Parcial | Não | Não | Não | Não | Não | Não | Sim | Sim | **Não** (só busca local dentro de cada listagem) |
| Painel do dia ("Hoje") com atividade e onboarding | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Sim | **Parcial** (muito espaço vazio no desktop; sem feed de atividade nem checklist de primeiros passos) |
| Relatório / funil de conversão | Sim | Sim | Sim | Sim | Sim | Sim | Parcial | Não | Sim | **Sim** (ganho/aberto/perdido, funil, por mês/cliente, CSV) |
| Tema escuro completo + troca rápida | Não | Não | Não | Não | Não | Não | Não | Sim | Sim | **Parcial** (existe CSS dark, mas sem alternador rápido na navegação) |
| Exportar/importar dados, backup e apagar conta | Parcial | Parcial | Não | Parcial | Parcial | Não | Parcial | Sim | Não | **Sim** (JSON, CSV, backup SQLite, apagar conta) |
| Rascunho assistido por IA (opcional) | Sim | Não | Sim | Não | Sim | Não | Não | Sim | Sim | **Sim** (opcional via OpenRouter) |
| Desempenho mobile (Editor Lighthouse >= 95) | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | **Não** (Editor = 80; TBT 670 ms por montar PDF na thread principal ao abrir) |

## Lacunas reais para quem usa o Brio toda semana

Avaliadas pelo critério **impacto no uso semanal × esforço**, ignorando recursos de ERP ou equipe grande (fora de escopo do modo solo):

1. **O emissor fica no escuro sobre o que o cliente faz (Notificações + Envio por e-mail):** hoje o Brio grava "vista", "comentou" e "assinou" no SQLite, mas **não avisa o Edson** nem permite enviar o link/lembrete por e-mail diretamente do app. No PandaDoc, Qwilr, Better Proposals, Proposify e Pitch, o alerta imediato de abertura/aceite é o gatilho que faz o freelancer responder na hora certa e fechar o projeto.
2. **Editor trava ao abrir (Lighthouse 80, TBT 670 ms):** montar `@react-pdf/renderer` + `pdfjs-dist` automaticamente 450 ms após abrir o editor bloqueia a thread principal em mobile e atrasa a digitação. Mover a montagem/prévia para sob demanda (com prévia leve instantânea ou carregamento acionado/ocioso em worker) é obrigatório para uso confortável e para bater Lighthouse >= 95 em todas as telas.
3. **Tela "Hoje" vazia no desktop e sem guia de primeiro uso:** no desktop sobram áreas vazias; faltam o feed de atividade recente (quem abriu, comentou, assinou), o resumo de status do funil clicável, atalhos rápidos e um checklist de primeiros passos (dados do emissor, 1º cliente, 1ª proposta enviada) que some ao concluir.
4. **Opcionais da proposta são estáticos:** o modelo de dados já suporta `optional: true`, mas o cliente não pode marcar os adicionais que quer incluir vendo o total e as parcelas recalcularem na hora (padrão Qwilr, PandaDoc, HoneyBook e Better Proposals).
5. **Cobrança por boleto com conferência de pagamento (decisão do Edson):** depois da proposta aceita, cada parcela precisa virar uma cobrança real (status aberto, pago, vencido, cancelado) com dois modos: **manual** (colar linha digitável de 47/48 dígitos com validação dos dígitos verificadores, extração de valor, vencimento e banco, anexo do PDF e baixa manual — deixando claro que não existe API pública para saber se um boleto de terceiros foi pago) e **automático** (interface `BoletoProvider`, driver inicial Asaas com sandbox, webhook autenticado/idempotente e botão "Conferir agora"; Efí e Inter documentados como próximos drivers). Pix e cartão seguem fora de escopo.
6. **Negociação e versões incompletas:** o cliente comenta na proposta, mas o emissor não consegue responder no próprio Brio nem ver rapidamente o que mudou entre a v1 e a v2 (diff de valor, itens e prazo).
7. **Navegação lenta para uso recorrente:** sem busca global (`Ctrl+K` / `Cmd+K`), sem atalhos de teclado (`N` nova proposta, `?` ajuda) e sem troca rápida de tema claro/escuro na barra lateral.
8. **Landing e acabamento visual abaixo do `agendaf.com.br`:** a revisão da v0.1.0 deu 8,3 em acabamento visual — o hero é plano e contido, a landing ainda não tem prints atualizados da v0.2/v0.3 nem composição desktop + celular com o mesmo impacto visual do AestheticFlow.
9. **Prontidão de produção (Docker + `deploy/` + `docs/runbook.md` + `/health`):** falta a pasta `deploy/` conforme `padrao-deploy-edsondev.md` (`mem_limit: 192m`, `cpus: 0.25`, `pids_limit: 100`, `read_only` + `tmpfs`, `cap_drop: [ALL]`, `no-new-privileges`, `healthcheck /health`), o runbook de operação (local, SMTP, backup/restore) e a medição real da imagem Docker sob teto de 192 MB.
10. **Higiene técnica e documentação defasada:** `docs/relatorio.md` e `docs/revisao.md` ainda descrevem a v0.1.0 (54 testes); `docs/decisoes.md` precisa registrar a decisão do Edson sobre TOTP e anexo ICP-Brasil/gov.br; há 8 warnings de ESLint e warning de `metadataBase`.

## Plano priorizado — Top 10 para a v0.3.0

| # | Melhoria | Impacto no uso real | Esforço |
|---|---|---|---|
| **1** | **Notificações reais + envio de proposta e lembrete por e-mail** (aviso por e-mail e sino/feed no app quando cliente abre, comenta, assina ou recusa; botão "Enviar por e-mail" na proposta e no lembrete de "Hoje", usando driver SMTP/log já existente) | Altíssimo — fecha o ciclo de acompanhamento sem depender de conferir o app no escuro | Médio |
| **2** | **Cobrança por boleto com conferência de pagamento** (parcelas da proposta aceita viram cobranças com status aberto/pago/vencido/cancelado; modo manual com linha digitável 47/48 dígitos + extração de valor/vencimento/banco + PDF + baixa manual; modo automático via `BoletoProvider` + driver Asaas com webhook e "Conferir agora"; sem Pix e sem linguagem de sinal) | Altíssimo — fecha o ciclo financeiro das parcelas com honestidade e rastreio real | Alto |
| **3** | **Desempenho do Editor (Lighthouse >= 95)** (carregar `@react-pdf/renderer` e `pdfjs-dist` sob demanda / após interação ou em worker dedicado, com prévia estruturada instantânea + botão "Prévia PDF fiel" sem travar a thread principal) | Altíssimo — elimina o TBT de 670 ms e destrava a edição fluida no celular e desktop | Médio |
| **4** | **Tela "Hoje" completa + onboarding guiado** (layout em 2 colunas no desktop sem espaço vazio: KPIs por moeda, resumo do funil clicável, lista "Pede atenção" com envio/cópia de lembrete e alertas de boletos "vence amanhã"/"pago ontem", feed de atividade recente e checklist de 4 passos para conta nova) | Alto — transforma "Hoje" na central diária real de quem usa toda semana | Médio |
| **5** | **Itens opcionais interativos no link público** (cliente marca/desmarca opcionais no `/p/[token]`, total e parcelas recalculam ao vivo, e a seleção fica gravada no aceite e no PDF assinado) | Alto — aumenta ticket médio e elimina idas e vindas para ajustar adicionais | Médio |
| **6** | **Resposta a comentários + comparação entre versões (diff v1 → v2)** (emissor responde comentários direto na proposta, visíveis no link público; aba/bloco de comparação de versões mostrando variação de valor, itens adicionados/removidos e prazo) | Médio-Alto — fecha a negociação dentro da proposta sem perder histórico | Baixo-Médio |
| **7** | **Busca global (`Ctrl+K`) + atalhos de teclado + troca rápida de tema** (paleta de comandos buscando propostas, clientes, catálogo e ações; alternador claro/escuro acessível na barra lateral/menu) | Médio-Alto — velocidade real no uso semanal (padrão Notion/Pitch) | Baixo-Médio |
| **8** | **Acabamento visual (Landing + telas-chave no nível do `agendaf.com.br`)** (hero com composição forte desktop + celular com prints reais atualizados, seções da jornada refinadas, barra de navegação/progresso no link público, zero warnings de lint/metadata) | Alto — eleva acabamento visual de 8,3 para >= 9,0 | Médio |
| **9** | **Prontidão operacional (`deploy/`, `/health`, `docs/runbook.md`, Docker + medição <= 192 MB)** (Docker Compose com limites do `padrao-deploy-edsondev.md`, `cloudflared.ingress.example.yml`, rota `/health`, runbook completo de local/SMTP/backup/restore e teste real do container <= 192 MB) | Alto — deixa pronto para o Edson subir e usar em produção com segurança | Baixo-Médio |
| **10** | **Qualidade, revisão honesta e release `v0.3.0`** (testes unitários, integração e e2e para tudo novo, axe sem violações, regressão visual 1440/390, Lighthouse >= 95 em todas as telas, `docs/decisoes.md` atualizado com TOTP/ICP-Brasil, `docs/relatorio.md` e `docs/revisao.md` reescritos, `CHANGELOG.md` e tag `v0.3.0`) | Obrigatório — garante confiabilidade e prova medida | Médio |

---

## Histórico técnico (decisões já validadas na v0.1.0–v0.2.0)

- **Next.js 16.5.0** (App Router, Turbopack, `node:sqlite` com WAL, servidor standalone).
- **`@react-pdf/renderer` 4.9.2** no navegador (prévia e download pelo mesmo componente; evita rajada de memória no servidor de 192 MB).
- **Fontes:** Hanken Grotesk estática (WOFF2/WOFF embutida, algarismos tabulares por padrão).
- **Rascunhos Stitch:** projeto `projects/4759343047216227276` (usado como rascunho; cores de selos e botões corrigidas pelos tokens do repositório em `design/tokens.json`).

### Pesquisa de provedores de boleto e padrão FEBRABAN (2026-12-03)

- **FEBRABAN (linha digitável e fator de vencimento):** boletos bancários têm 47 dígitos (3 campos com DV módulo 10 + DV geral módulo 11 na 33ª posição + fator de vencimento 4 dígitos + valor 10 dígitos); boletos de arrecadação/convênio têm 48 dígitos (4 blocos de 11 dígitos + 1 DV cada, módulo 10 ou 11 conforme o 3º dígito). Em **22/02/2025** o fator de vencimento reiniciou para `1000` (após atingir `9999` em 21/02/2025), somando `+1` por dia desde então (`fator = 1000 + dias desde 2025-02-22`).
- **Asaas (driver real inicial):**
  - Sandbox oficial: `https://sandbox.asaas.com/api/v3` (produção `https://api.asaas.com/v3`), chave de API dedicada por ambiente no header `access_token`.
  - Emissão: `POST /v3/payments` com `billingType: "BOLETO"`, retornando `id`, `bankSlipUrl`, `identificationField` (linha digitável), `status`, `dueDate`, `value`. Consulta: `GET /v3/payments/{id}` e `GET /v3/payments/{id}/identificationField`.
  - Webhooks: eventos `PAYMENT_CONFIRMED` (pago no banco em compensação), `PAYMENT_RECEIVED` (liquidado), `PAYMENT_OVERDUE` (vencido), `PAYMENT_DELETED`/`PAYMENT_REFUNDED`. Autenticação via header `asaas-access-token` com token configurado no webhook (`authToken`). Entrega *at-least-once*: exige idempotência por `event.id` e resposta rápida `200 OK`.
  - Taxas: sem mensalidade na conta PJ básica; tarifa fixa de boleto cobrada apenas na liquidação (boleto não pago não gera taxa; consultar tabela atualizada na conta Asaas).
  - Fontes: `docs.asaas.com` (Sandbox, Payments/Boleto, Webhooks).
- **Próximos drivers documentados (mesma interface `BoletoProvider`):**
  - **Efí Bank (antiga Gerencianet):** API de Cobranças (`dev.efipay.com.br/docs/api-cobrancas/notificacoes`), autenticação OAuth2 + mTLS obrigatório para webhooks.
  - **Banco Inter:** API Cobrança V3 (`developers.inter.co`), OAuth2 (`boleto-cobranca.write`) + mTLS, cadastro de webhook via `PUT /cobranca/v3/cobrancas/webhook`, até 4 retentativas em caso de falha.
- **Limitação factual do modo manual:** não existe API pública no sistema bancário brasileiro para consultar se um boleto emitido em banco terceiro foi pago; apenas a instituição emissora (com credenciais do beneficiário) tem acesso à baixa. O Brio declara isso explicitamente na tela do modo manual.

### Rascunho Stitch — tela de cobrança por boleto
- Gerado no projeto Stitch `projects/4759343047216227276` (`docs/rascunhos/stitch/cobranca-boleto.png`), usado como referência de hierarquia (resumo de recebimento no topo, aviso de modo manual/automático, lista de parcelas com ações rápidas) e implementado no código estritamente com os tokens de `design/tokens.json`.

### Fontes dos produtos pesquisados
- PandaDoc: `pandadoc.com/proposal-software/`, G2, Capterra
- Qwilr: `qwilr.com/welcome/proposals`, G2
- Bonsai: `hellobonsai.com/software/freelancing`, Capterra
- Better Proposals: `betterproposals.io`, G2
- Proposify: `proposify.com/proposal-software`, `proposify.com/blog/proposal-tracking`
- HoneyBook: `honeybook.com/proposals`, `honeybook.com` Smart Files
- DocuSign: `docusign.com/products/electronic-signature`
- Notion: `notion.com` Templates / Proposals & Pitches / Command Palette
- Pitch: `pitch.com` Sharing & Analytics Rooms
