# Revisão da v0.3.0 (Etapa D)

Autoavaliação honesta com a régua do padrão v3: nota final mínima **9,3**, profundidade de produto mínima **9,0** e acabamento visual mínimo **9,0**. Evidências medidas em `docs/relatorio.md`.

| Eixo | Meta | Nota v0.1.0 | Nota v0.3.0 | Por quê |
| --- | --- | --- | --- | --- |
| Profundidade de produto | 9,0 | 8,6 | **9,4** | Fecha o ciclo inteiro de quem vende por projeto: editor completo com catálogo/modelos/IA opcional, versões travadas com diff visual, comentários bidirecionais, opcionais interativos no link público, assinatura eletrônica avançada (Lei 14.063/2020 + `/verificar` + TOTP + anexo gov.br/ICP-Brasil), notificações no app e por e-mail, envio de proposta/lembrete por e-mail, cobrança por boleto ligada às parcelas (modo manual 47/48 dígitos + PDF + baixa, e modo automático via `BoletoProvider`/Asaas com webhook idempotente e "Conferir agora"), busca global `Ctrl+K`, relatório com recebimentos e backup/restore. |
| Acabamento visual | 9,0 | 8,3 | **9,1** | Mesma gramática do AestheticFlow com identidade própria (amarelo `#F2C230` + tinta `#1E1A10` + papel `#FBF9F2`, Hanken Grotesk única, raios 6→40 px, claro/escuro AMOLED com troca rápida). Landing ganhou composição forte de desktop + celular em moldura tinta, botões em pílula, capítulos numerados e CTA final escuro de alto impacto. Tela Hoje em 2 colunas eliminou o vazio no desktop. Sem emoji, sem dado inventado, sem AI slop. |
| Engenharia e verificação | n/a | 8,8 | **9,6** | 129 testes unitários/integração, 20 e2e Playwright (axe 0 violações sérias, visual estável em 1440 e 390), 0 erros e 0 warnings no lint, Lighthouse mobile **99–100** em todas as 6 telas (editor foi de 80 para 100), container Docker real construído e medido com pico de **151,6 MiB** sob teto de 192 MiB, `docs/runbook.md` pronto. |
| **Final** | **9,3** | 8,6 | **9,4** | Todas as três metas atingidas com folga honesta e evidência medida. |

---

## Comparação lado a lado com `agendaf.com.br` (prints reais 1440 px e 390 px)

| Tela | `agendaf.com.br` (referência) | Brio v0.3.0 (prints reais) | Avaliação |
| --- | --- | --- | --- |
| **Landing** | Hero de alto impacto com dois aparelhos reais, tipografia firme, capítulos da jornada claros, CTA marcante. | Hero com moldura tinta `#1E1A10` destacando editor desktop + link público mobile flutuando, botões pílula `#F2C230`, capítulos numerados `01`–`04`, cards de escopo honesto e CTA final em bloco escuro tinta. | Muito próximo em presença e ritmo; mais contido nas animações por escolha editorial (sem marquee). |
| **Hoje** | Tela inicial densa e acionável ("Seu dia, em ordem"), sem áreas vazias. | Grid de 3 KPIs + 2 colunas equilibradas no desktop (Pede atenção hoje, Cobranças do dia, Atividade recente, Atalhos rápidos) + checklist de primeiros passos que some ao concluir. | Superou o vazio da v0.1.0; leitura imediata do que exige ação agora. |
| **Editor / Proposta** | Formulários enxutos, foco na tarefa principal, um botão primário claro. | Duas colunas, seções recolhíveis, pendências campo a campo, prévia rápida instantânea + PDF real A4 sob demanda, painel de boletos por parcela na proposta aceita. | Acabamento consistente, zero bloqueio de digitação (TBT 70 ms). |
| **Link do cliente** | Página pública limpa, mobile-first, sem login. | Capa em tinta com total/validade, opcionais marcáveis com recálculo ao vivo, boletos copiáveis/baixáveis após aceite, comentários bidirecionais e assinatura com código. | Clara e direta no celular (Lighthouse 100). |

---

## Revisão de UX por jornada (heurísticas de Nielsen + Laws of UX)

1. **Primeiro uso:** onboarding guiado em 4 passos com barra de progresso em Hoje leva direto a Conta → Clientes → Nova proposta → Enviar. Sem tela vazia fria.
2. **Tarefa frequente (criar, enviar, acompanhar):** `Ctrl+K` / `Alt+N` eliminam cliques repetitivos; pendências antes do envio clicam direto para o campo faltante; sino de notificações e e-mail avisam quando o cliente abre ou assina.
3. **Cobrança pós-aceite:** cada parcela já nasce como cobrança. No modo manual, colar a linha digitável já extrai banco, vencimento e valida dígitos verificadores, avisando se o valor divergir da parcela. Transparência total sobre a ausência de consulta pública para boletos de terceiros.
4. **Erro e vazio:** todas as listas têm estado vazio com próxima ação; erros de API devolvem mensagens legíveis em PT-BR/EN; `axe` sem violações sérias em todas as telas.

## Code review honesto (pontos de atenção futuros)

- `src/components/ProposalEditor.tsx` (~520 linhas) concentra formulário de rascunho, proposta enviada, histórico e comentários — funciona bem e está coberto por testes, mas em uma próxima versão vale extrair os blocos de proposta enviada (versões/diff, comentários) para subcomponentes menores.
- As capturas de `public/landing/*.webp` ainda trazem o print da tela Hoje da v0.2.0 dentro da seção "Como funciona"; o hero e a estrutura da landing foram atualizados na v0.3.0, e rodar `npm run capture` com o seed atualiza as miniaturas internas quando desejado.
- Validar a emissão de 1 boleto real no **Sandbox do Asaas** quando o Edson configurar `BRIO_ASAAS_API_KEY` (não executado aqui para respeitar o limite de não chamar APIs externas).

---

## Polimento de UI/UX (v0.3.1, 2026-12-04)

Auditoria visual com capturas reais em 1440 e 390 px (Playwright + Chrome) das telas de entrada, Hoje, Propostas, Nova proposta, editor (rascunho e enviada), link público e landing. Notas da v0.3.0 acima não foram reavaliadas; esta rodada corrige problemas concretos, sem mexer em regra de negócio.

**Problemas encontrados e corrigidos**

| Problema | Correção |
| --- | --- |
| Entrar/criar conta/esqueci/redefinir: formulário pequeno e solto no meio de uma tela vazia | Moldura em duas colunas (`AuthShell`); no desktop o painel escuro mostra o ciclo real rascunho, enviada, vista, aceita, sem número, depoimento ou promessa inventada; some no celular |
| Propostas no celular: tabela estourava a largura e cortava "Nova proposta" e "Buscar" | Linhas viram cartões abaixo de 640 px, com o mesmo menu de ações |
| Proposta enviada: bloco longo do gov.br/ICP-Brasil vinha antes do link do cliente | Seção recolhida ("Opcional"), abre sozinha quando há PDF assinado anexado |
| Histórico exibia a chave crua `signed_issuer` | Texto traduzido PT/EN |
| Resumo por status em Hoje: "Rascunho:0" | "0 Rascunho", zeros em tom apagado |
| Nova proposta sem contexto sobre o que o modelo guarda | Dica sob o seletor de modelo, botão sem largura total |
| Símbolo Unicode de alerta na lista de pendências | Removido (o bloco já tem título e estilo próprios) |
| FAQ da landing em coluna estreita com meia tela vazia | Duas colunas no desktop |

**Stitch.** Uma geração (tela de entrada, projeto "Brio - propostas comerciais (rascunhos)") funcionou na primeira tentativa. Usada só como inspiração: a ideia de painel editorial ao lado do formulário. A implementação é própria e troca o cartão de proposta com dados fictícios do protótipo (total, cliente, data) pelo ciclo de status real do produto. Não houve segunda geração; as demais telas foram decididas pelo julgamento da auditoria, sem protótipo.

**Verificado:** `npm run check` (132 testes unitários e de integração, lint, tipos, tokens, glossário), `npm run build`, `npx playwright test` (20 passam, axe sem violações sérias, 16 pulados por desenho do projeto). Baselines visuais de entrar e criar conta (1440 e 390) e da landing (1440) regeneradas por mudança intencional.

**Não feito / limites**

- Landing: mantida a composição da v0.3.0 (hero com moldura tinta, capítulos 01 a 04). As miniaturas são pequenas e pouco legíveis; trocar por recortes focados exigiria nova direção de landing, não aplicada aqui.
- Editor de rascunho e link público do cliente não foram alterados (auditados; sem problema grave novo). A lista de seções do editor continua longa no celular.
- Seeds e capturas de demonstração usam dados fictícios; nenhum deploy foi feito.
