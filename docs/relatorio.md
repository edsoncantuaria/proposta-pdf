# Relatório da v0.3.0

Data: 2026-12-03. Tudo abaixo foi executado nesta máquina (Linux, Node 24.22.3, Google Chrome local, Docker 29.9.3). O que não foi exercitado está declarado explicitamente em "Limites conhecidos".

## Testes e verificação

| O que | Resultado | Como rodar |
| --- | --- | --- |
| Unitários e integração (cálculo, estados, banco, PDF, propostas, conta, TOTP, ICP-Brasil/PAdES, notificações, boleto 47/48 dígitos, cobranças/Asaas webhook, opcionais/diff, anexos PDF, WhatsApp e lembrete automático) | **132 testes, 19 arquivos, todos passam** | `npm test` |
| Lint (`eslint .`), TypeScript (`tsc --noEmit`), tokens (`design/tokens.json`), glossário PT-BR | **0 erros, 0 warnings** | `npm run check` |
| Jornadas ponta a ponta (Playwright, Chrome) | **20 passam** (15 jornadas completas + axe + 4 suítes de regressão visual em 1440 e 390) | `npx playwright test` |
| Acessibilidade (axe, WCAG 2.1 A e AA) | **0 violações sérias ou críticas** em landing, entrar, criar conta, Hoje (vazio e cheio), editor, proposta enviada, Propostas, Clientes, Catálogo, Modelos, Resultados, Conta, Mais e link do cliente | idem |
| Regressão visual | 12 telas em **1440 px** e **390 px**, estáveis em duas execuções seguidas | idem |
| `next build` (standalone) | **passa** (44 rotas) | `npm run build` |
| Container Docker (192 MB, read-only, cap_drop ALL) | **passa** — 150 requisições (0 erros), pico **151,6 MiB** | `deploy/docker-compose.yml` |
| Playtest real 2 atores (Emissor desktop + Cliente celular) | **passa** — 13 passos de ponta a ponta em 5,5 s, 0 erros de console, 0 erros HTTP | Playwright (2 contextos isolados) |

O PDF tem testes automatizados de texto extraível, número de páginas, fonte embutida, 12 e 60 itens, inglês, paleta tinta, assinatura eletrônica e rodapé com `"2 / 2"`.

## Primeiro uso

A jornada 1 (landing → criar conta → modelo → cliente novo → prévia PDF → envio do link) leva **2,4 s** no Playwright. Isso é tempo de automação, **não** o cronômetro de uma pessoa lendo as telas pela primeira vez (que segue pendente de teste presencial).

## Lighthouse mobile (v13, `localhost`, build standalone de produção, throttling simulado)

| Tela | Desempenho | Acessibilidade | Boas práticas | SEO | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Landing (`/`) | **99** | 100 | 100 | 100 | 2,2 s | 30 ms | 0 |
| Entrar (`/entrar`) | **100** | 100 | 100 | 100 | 0,8 s | 30 ms | 0 |
| Hoje (`/hoje`) | **100** | 100 | 100 | 90 | 0,8 s | 30 ms | 0 |
| Propostas (`/propostas`) | **100** | 100 | 100 | 90 | 0,8 s | 30 ms | 0,054 |
| Editor (`/propostas/[id]`) | **100** | 100 | 100 | 90 | 0,8 s | **70 ms** | 0 |
| Link público (`/p/[token]`) | **100** | 100 | 100 | 60 | 0,8 s | 30 ms | 0 |

- **Editor foi de 80 (TBT 670 ms) para 100 (TBT 70 ms):** carregar `@react-pdf/renderer` e `pdfjs-dist` sob demanda (mantendo prévia rápida leve nos tokens na abertura e PDF real em `<canvas>` ao clicar ou baixar) eliminou o bloqueio inicial da thread principal.
- SEO 90 nas telas logadas e 60 no link público: páginas privadas / `noindex` intencional.

## Memória em container Docker (alvo da VPS: 192 MB)

Imagem `Dockerfile` construída em `node:24-alpine` (31,4 s) e executada com todos os limites de `padrao-deploy-edsondev.md`:
`--memory=192m --memory-swap=192m --cpus=0.25 --pids-limit=100 --read-only --tmpfs /tmp:size=32m --cap-drop=ALL --security-opt=no-new-privileges`.

- `GET /health`: `{"status":"ok","db":"ok","version":"0.3.0"}`.
- Carga: signup, criação de cliente e proposta + 150 requisições simultâneas cobrindo landing, `/health`, Hoje, Propostas, Clientes, Catálogo, Modelos, Resultados, exportação JSON e backup SQLite (`VACUUM INTO`) — **0 erros**.
- **Memória medida:** `145,1 MiB / 192 MiB` (75,55%), **11 PIDs** (teto 100), **pico em `/sys/fs/cgroup/memory.peak`: `151,6 MiB`** (`158.953.472` bytes).

## Segurança e dados verificados

- Rotas privadas sem sessão → `401`; `Origin` cruzado em mutações → `403`; recurso de outro workspace → `404`; link inexistente → `404` sem vazamento.
- Assinatura eletrônica avançada (Lei 14.063/2020) com Ed25519 + `/verificar`, TOTP opcional (segredo cifrado), anexo PAdES gov.br/ICP-Brasil.
- Webhook Asaas (`POST /api/webhooks/asaas`): valida `asaas-access-token` com `timingSafeEqual`, persiste `event.id` em `webhook_events` (idempotência e proteção contra replay) e não rebaixa cobrança já paga em eventos fora de ordem.
- Exportação não inclui hash de senha; apagar conta exige digitar o e-mail e remove tudo em transação.

## Limites conhecidos (honestos)

1. **Modo manual de boletos não consulta banco terceiro:** não existe API pública no Brasil para consultar liquidação de boleto de terceiros; a interface declara isso explicitamente. Conferência automática exige configurar `BRIO_ASAAS_API_KEY` e `BRIO_ASAAS_WEBHOOK_TOKEN`.
2. **Driver Asaas não foi chamado contra sandbox real nesta sessão** (conforme limite de não chamar APIs externas nos testes; toda a lógica de emissão, "Conferir agora" e webhook foi testada via `FakeBoletoProvider` e payload Asaas real).
3. **CI remoto (GitHub Actions) não foi executado** (sem `git push` nesta entrega; todos os comandos do workflow rodaram localmente).
4. **Instância única:** SQLite em arquivo, rate limit e job de expiração em memória.
5. **`node:sqlite` ainda emite aviso experimental** no Node 22/24.
6. **Cronômetro de primeiro uso com pessoa real:** ainda não medido fora da automação Playwright.
7. **Fuso horário de exibição fixo** em `America/Sao_Paulo` (`NEXT_PUBLIC_BRIO_TZ`).
8. **Efí Bank e Banco Inter** estão documentados em `docs/referencias.md` como próximos drivers da interface `BoletoProvider`, ainda não implementados.
