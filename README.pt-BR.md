<a id="readme-top"></a>

<div align="center">

<h1 align="center">Proposta que fecha</h1>

<p align="center">
  <b>Proposta que fecha: monte, envie um link rastreado, deixe o cliente escolher opcionais e aceitar, e cobre no tempo certo.</b><br />
  Para freelancers, estúdios e times pequenos que hoje mandam um PDF e esperam no escuro.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="Licença MIT"></a>
  <img src="https://img.shields.io/badge/next.js-16-black.svg" alt="Next.js 16">
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022-339933.svg" alt="Node 22 ou superior">
  <img src="https://img.shields.io/badge/version-0.2.0-b8742f.svg" alt="Versão 0.2.0">
</p>

<p align="center">
  <a href="#começar-em-30s">Começar</a> · <a href="#o-que-é">O que é</a> · <a href="#como-testar">Testes</a> · <a href="#qualidade-medida">Qualidade</a> · <a href="https://proposta-pdf.edsondev.com.br">Demo</a> · <a href="LICENSE">Licença</a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Português</b>
</p>

</div>

> [!IMPORTANT]
> O aceite é um **aceite eletrônico simples** (nome, data, SHA-256 do documento e hash do IP), **não** uma assinatura ICP-Brasil. Os dados da demo são fictícios e o dono pode restaurá-los.

<div align="center">
  <img src="./docs/assets/produto.gif" alt="Painel com funil e lista de atenção, diff entre versões de uma proposta, o link público com opcionais e aceite, e o tema escuro" width="760">
</div>

Demo: <https://proposta-pdf.edsondev.com.br> · feito por [edsondev.com.br](https://edsondev.com.br)

## O que é

Um app real (Next.js 16 App Router, SQLite, sem serviço externo) que leva a proposta do rascunho ao aceite:

- Login com dois papéis: **dono** (vê tudo; gerencia equipe, catálogo, modelos e auditoria) e **vendedor** (só os próprios clientes e propostas; as dos outros dão 404).
- Clientes, catálogo de itens com tabelas de preço e modelos (inclusive criados a partir de uma proposta pronta).
- Proposta com **versões** e **diff** entre elas; versão enviada fica travada, editar abre a versão N+1.
- **Link público rastreado**: aberturas, tempo por seção, nada pessoal além de IP truncado e um hash diário. "Não rastrear" e Global Privacy Control são respeitados.
- O cliente **escolhe os opcionais e o total recalcula**, e aceita com **trilha auditável**. O PDF aceito lista só o que foi escolhido e leva o carimbo.
- Fluxo de status: rascunho, enviada, vista, aceita, recusada, expirada. **Follow-up automático** por job dentro do app (driver de e-mail que só registra em dev), uma vez por regra e versão.
- Painel com **funil e taxa de conversão**, tempo por seção, por vendedor e a lista "pede ação hoje".
- Busca, filtros, paginação, **exportação CSV** (protegida contra injeção de fórmula) e **auditoria** encadeada por hash.
- **PDF** fiel (a mesma `lib/pdf` da v0.1.0), **rascunho com IA** opcional (OpenRouter, falso nos testes, teto de gasto diário), temas claro e escuro, estados vazio, erro e carregamento.

O gerador avulso de PDF da 0.1.0 continua em `/pt` e `/en`.

## O que não é

- Não é assinatura eletrônica com validade jurídica plena, nem cobrança, nem gateway de pagamento.
- Não é multi-tenant: um arquivo SQLite para um time (algumas centenas de propostas por mês cabem folgado; ver [docs/arquitetura.md](docs/arquitetura.md)).
- O e-mail vai para um log (tela E-mails) a menos que você configure o Resend; não recebe e-mail nem integra agenda.
- A IA é opcional e só rascunha texto; nada vai a um modelo sem `OPENROUTER_API_KEY`.

## Começar em 30s

Requer Node 22 ou superior.

```sh
git clone https://github.com/edsoncantuaria/proposta-pdf
cd proposta-pdf
npm ci
SEED_DEMO=1 npm run dev
```

Esperado: `Local: http://localhost:3000`, redirecionando para `/login`. Use os botões "Entrar como dono" e "Entrar como vendedor" (senha `proposta-demo-2026`, troque com `DEMO_PASSWORD`). A demo traz oito propostas em todos os status, então o funil não nasce vazio.

## Recursos

| Recurso | Como ver |
| --- | --- |
| Papéis valem no servidor | entre como vendedor e abra o id de uma proposta do dono: 404 |
| Versões e diff | a proposta 2 tem duas versões; "Versões" e comparar |
| Link rastreado | abra `/p/<token>` em janela anônima; quem enviou vê aberturas e segundos por seção |
| Opcionais recalculam | marque "Sessão de fotos" na página pública: o total muda antes do aceite |
| Aceite auditável | a proposta aceita mostra hash do documento, data e hash do IP; `GET /api/proposals/<id>` reverifica |
| Follow-up | a tela E-mails lista o que o job enfileirou; regras: não aberta 3d, sem resposta 5d após ver, vencendo em 2d |
| CSV | "Exportar CSV" na lista, respeita os filtros |
| `GET /health` | `{"status":"ok",...,"version":"0.2.0","db":true,"lastJobAt":...}`; 503 se o banco falhar |

## Qualidade medida

Build de produção, emulação mobile (padrão do Lighthouse), em `docs/lighthouse/resultado.json`:

| Página | Perf | A11y | Boas práticas | LCP | CLS | JS |
| --- | --- | --- | --- | --- | --- | --- |
| login | 100 | 100 | 100 | 0,91 s | 0,001 | 198 KB |
| painel | 100 | 100 | 100 | 0,91 s | 0,024 | 150 KB |
| propostas | 100 | 100 | 100 | 0,91 s | 0,004 | 150 KB |
| proposta | 100 | 100 | 100 | 0,91 s | 0,009 | 152 KB |
| editor | 100 | 98 | 100 | 0,91 s | 0,006 | 189 KB |
| link público | 100 | 100 | 100 | 0,91 s | 0,033 | 186 KB |

axe (grave e crítico) zerado em 22 telas nos dois temas. Pico do container: 179 MB de 192 MB com os limites do compose.

## Prints

![Painel: indicadores, funil, lista de atenção, tempo por seção e por vendedor](docs/screenshots/painel.png)

![Painel no tema escuro](docs/screenshots/painel-escuro.png)

![Diff entre as versões 1 e 2 de uma proposta](docs/screenshots/versoes-diff.png)

![Link público no celular: opcionais e aceite](docs/screenshots/publica-mobile.png)

Capturados pela suíte de regressão visual (`npm run e2e`) sobre a demo semeada com relógio fixo.

## Requisitos

- Node 22+ (o app usa o `node:sqlite` nativo). Testado localmente no Node 24; o CI usa 22.
- Para e2e e Lighthouse: Google Chrome.

## Rodar a partir do código

```sh
npm ci
npm run dev                 # desenvolvimento
npm run build && npm start  # produção
```

| Variável | Padrão | Para quê |
| --- | --- | --- |
| `DATA_DIR` | `./data` | arquivo SQLite e backups |
| `APP_URL` | origem da requisição | base dos links públicos |
| `SEED_DEMO`, `ALLOW_DEMO_RESET` | desligado | dados da demo e restauração (só dono) |
| `MAIL_DRIVER` | `log` | `log` ou `resend` (`RESEND_API_KEY`, `MAIL_FROM`) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | nenhum | rascunho com IA; tetos `AI_DAILY_CALLS`, `AI_DAILY_TOKENS` |
| `SCHEDULER` | ligado | `off` desliga o job interno |

Docker (imagem standalone, volume em `/data`, 192 MB): ver [deploy/README.md](deploy/README.md). Backup: `npm run backup -- copia.db`.

## Como testar

```sh
npm run lint && npm run typecheck && npm test   # 150 testes unitários e de integração
npm run e2e                                      # compila e roda 87 testes Playwright (jornadas, axe, visual em 1440 e 390)
npm run lighthouse                               # exige build
```

Os testes usam um SQLite real por teste e relógio injetável; a IA é um provedor falso.

## Personalizar

Cores, tipografia, raios e durações ficam em `app/tokens.css` (tema claro e escuro); `tests/tokens.test.ts` falha se um par de cores perder contraste AA. Textos do PDF e do gerador: `lib/i18n.ts`.

## Usar a lib de PDF em outros projetos

`lib/pdf/` (A4, fontes, paginação por blocos, `renderPdfBuffer`) não depende do app. Copie a pasta e `public/fonts/`, instale `@react-pdf/renderer` e importe `@/lib/pdf`. Detalhes em [docs/decisoes.md](docs/decisoes.md).

## Decisões

[docs/decisoes.md](docs/decisoes.md) (por que `node:sqlite`, autenticação, privacidade do rastreio, CSP) e [docs/arquitetura.md](docs/arquitetura.md) (módulos, modelo de dados, runbook).

## i18n

O app autenticado e o link público estão em português. O gerador avulso (`/pt`, `/en`) e o PDF seguem em português e inglês.

## Perguntas frequentes

**O aceite vale como contrato?** É prova de aceite (quem, quando, qual documento), não assinatura qualificada. Para contrato formal, use um provedor ICP-Brasil; está no roteiro.

**O cliente precisa de conta?** Não: só do link, que vale até a validade da proposta.

**Quanto aguenta?** SQLite em WAL num container de 192 MB atende um time pequeno; os limites estão em `docs/arquitetura.md`.

## Roteiro

- [x] Papéis, clientes, catálogo, versões, link rastreado, opcionais, aceite, follow-up, funil, CSV, auditoria, IA, temas.
- [ ] Upload de logo e marca por cliente.
- [ ] Provedor de assinatura (ICP-Brasil) atrás da mesma interface de aceite.
- [ ] Webhooks e lembretes de agenda.
- [ ] Conferir o PDF em mais leitores que Chrome e poppler.

## Contribuir

Issues e correções pequenas são bem-vindas. Para mudança grande, abra uma issue antes.

## Licença

MIT. Ver [LICENSE](LICENSE). Syne e Manrope são SIL OFL 1.1 (licenças em `public/fonts/`).

## Privacidade

O rastreio guarda IP truncado (/24 ou /48) e um hash diário com chave, nunca o IP inteiro nem cookie de visitante. Visualizações com mais de 365 dias são apagadas. Quem usa "Não rastrear" conta só como abertura, sem tempo por seção.

---

<div align="center">

Feito por <a href="https://github.com/edsoncantuaria">@edsoncantuaria</a> · <a href="https://edsondev.com.br">edsondev.com.br</a>

</div>
