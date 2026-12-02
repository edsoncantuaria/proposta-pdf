<a id="readme-top"></a>

<div align="center">

<h1 align="center">proposta-pdf</h1>

<p align="center">
  <b>Gerador de proposta comercial em PDF: preencha o formulário, confira o papel, baixe um A4 com capa.</b><br />
  Para freelancers, estúdios e escritórios pequenos que precisam de uma proposta com cara de estúdio, sem montar no editor de texto.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="Licença MIT"></a>
  <img src="https://img.shields.io/badge/next.js-16-black.svg" alt="Next.js 16">
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022-339933.svg" alt="Node 22 ou superior">
</p>

<p align="center">
  <a href="#começar-em-30s">Começar</a> · <a href="#o-que-é">O que é</a> · <a href="#como-testar">Testes</a> · <a href="#usar-a-lib-de-pdf-em-outros-projetos">Lib de PDF</a> · <a href="https://proposta-pdf.edsondev.com.br">Demo</a> · <a href="LICENSE">Licença</a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>Português</b>
</p>

</div>

> [!IMPORTANT]
> Uma proposta é um orçamento, **não** um contrato assinado, e o PDF diz isso. O exemplo (Estúdio Prumo para o Ateliê Horizonte) é fictício. O servidor não guarda a proposta.

<div align="center">
  <img src="./docs/assets/preview.gif" alt="O formulário com a proposta de exemplo, a pré-visualização das folhas A4 e o PDF aberto: capa em carvão com o título e o cliente, depois a página de escopo em papel com filetes de cobre" width="760">
</div>

Demo: <https://proposta-pdf.edsondev.com.br> · feito por [edsondev.com.br](https://edsondev.com.br)

## O que é

Um app Next.js (App Router, TypeScript) com um formulário de proposta (emissor, cliente, itens, prazo, entrada, condições), uma **pré-visualização fiel** das folhas A4 e a exportação em **PDF**. O documento tem capa tipográfica em carvão e páginas de papel numa grelha de 12 colunas, com filetes de cobre; Syne nos títulos e Manrope no corpo, embutidas no arquivo. Português e inglês. As últimas propostas da sessão ficam no navegador.

O PDF é gerado em Node puro com `@react-pdf/renderer`, sem navegador headless, e o preview usa a mesma geometria, então as quebras de página coincidem. A pasta `lib/pdf/` é uma base reaproveitável (ver abaixo).

## O que não é

- Não é um CRM nem um contrato: sem assinatura digital, sem envio de e-mail, sem cobrança.
- Não guarda propostas no servidor. A lista "últimas desta sessão" é só o `localStorage` do seu navegador (máx. 8).
- Não tem upload de logo nem "loja de temas": a marca é o nome do emissor, e há duas paletas de papel (claro e tinta).
- Não foi validado com dados reais de cliente; todos os dados do repositório são fictícios.

## Começar em 30s

Requer Node 22 ou superior.

```sh
git clone https://github.com/edsoncantuaria/proposta-pdf
cd proposta-pdf
npm ci
npm run dev
```

Esperado: o terminal mostra `Local: http://localhost:3000`; abra o endereço, ele redireciona para `/pt`, com o exemplo já preenchido. Clique em "Baixar PDF" e abra o arquivo: capa e uma página de escopo.

## Recursos

| Recurso | Como ver funcionando |
| --- | --- |
| Formulário com validação (zod) | apague o título e clique em "Ver o papel": o campo é marcado e recebe o foco |
| Preview A4 fiel ao PDF | "Ver o papel" mostra capa e folhas; em telas estreitas as folhas encolhem sem reflow |
| PDF A4 com fontes embutidas | `pdffonts proposta-2026-014.pdf` lista Syne e Manrope como embutidas |
| Quebra de página em listas longas | adicione 30 itens: o cabeçalho da tabela se repete e o rodapé numera as folhas |
| PT e EN | alterne em `/pt` e `/en`; moeda, datas e textos do documento mudam |
| Duas paletas | "Cor do papel": papel claro ou tinta escura |
| `GET /health` | `curl localhost:3000/health` devolve `{"status":"ok",...,"version":"0.1.0"}` |

## Prints

| Tela | Imagem |
| --- | --- |
| Formulário (1440×900) | ![Formulário da proposta preenchido com o exemplo, com o total em Syne e o resumo à direita](docs/screenshots/formulario.png) |
| Pré-visualização | ![Pré-visualização com a capa em carvão da proposta Site e cardápio digital](docs/screenshots/preview.png) |
| PDF, capa | ![Capa do PDF: título em Syne sobre carvão, cliente Ateliê Horizonte e filetes de cobre](docs/screenshots/pdf-capa.png) |
| PDF, escopo | ![Página de escopo do PDF: tabela de itens, total, entrada e saldo, prazo e condições](docs/screenshots/pdf-conteudo.png) |
| Mobile (390×844) | ![Formulário em tela de celular, em coluna única](docs/screenshots/mobile.png) |

Capturas reais do app, geradas por `npm run capturas`.

## Requisitos

- Node 22 ou superior e npm (testado em Node 24 localmente; o CI usa 22).
- Para gerar as capturas: Google Chrome, `ffmpeg` e `pdftoppm` (poppler).

## Rodar a partir do código

```sh
npm ci
npm run dev          # http://localhost:3000
npm run build && npm start
```

Docker (imagem standalone de `deploy/`, sem navegador): ver [deploy/README.md](deploy/README.md).

## Como testar

O mesmo que o CI roda:

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

`npm test` inclui um teste que **gera o PDF de verdade** e afirma o conteúdo por página (títulos, totais, datas, rodapé "Página n de N", itens de uma lista de 45 linhas em cada folha prevista), a capa, as fontes embutidas e a rota `POST /api/pdf` (200, 400, 413).

## Personalizar

- **Condições e prazo**: campos do formulário; cada linha de "Condições" vira um item numerado.
- **Marca**: o nome do emissor aparece na capa e no cabeçalho; não há upload de logo.
- **Cores e grelha**: `lib/pdf/tokens.ts`. **Textos fixos do documento**: `lib/i18n.ts`. **Exemplo**: `lib/example.ts`.

## Usar a lib de PDF em outros projetos

`lib/pdf/` (A4, fontes, paginação por blocos, `renderPdfBuffer`) não depende do app de propostas. Copie a pasta e `public/fonts/`, instale `@react-pdf/renderer` e importe `@/lib/pdf`. Exemplo e detalhes em [docs/decisoes.md](docs/decisoes.md#como-importar-a-lib-de-pdf-em-outros-projetos-56-e-57).

## Decisões

Por que `@react-pdf/renderer` (comparado com `pdfmake` e Chromium), a paginação por estimativa, a direção visual e os limites estão em [docs/decisoes.md](docs/decisoes.md).

| Caminho | Responsabilidade |
| --- | --- |
| `app/[locale]/` | formulário e preview (PT/EN) |
| `app/api/pdf/route.ts` | valida e devolve o PDF |
| `lib/proposal.ts` | schema, totais em centavos, moeda e datas |
| `lib/plan.ts` | geometria e quebra de páginas (compartilhada) |
| `lib/proposal-pdf.tsx`, `components/ProposalSheet.tsx` | o mesmo documento, em PDF e em HTML |
| `lib/pdf/` | base reaproveitável |
| `deploy/` | Docker e exemplo de ingress |
| `docs/` | decisões, issues locais, revisão, relatório, prints |

## i18n

`pt` (padrão, pelo `Accept-Language`) e `en`, por segmento de rota `/pt` e `/en`. Os textos ficam em `lib/i18n.ts`; sem biblioteca extra.

## Perguntas frequentes

**O PDF fica idêntico ao preview?** A divisão em folhas é a mesma (um plano só). O texto dentro de cada folha usa o motor do react-pdf no PDF e o do navegador no preview, então uma linha pode quebrar diferente; a folga de 3 mm e o limite de tamanho dos campos absorvem isso.

**Por que não há logo?** A direção visual é tipográfica, com filetes de cobre. Upload de logo está no roteiro.

## Roteiro

- [x] Formulário, validação, preview, PDF com capa, PT/EN, duas paletas.
- [x] Testes que geram o PDF; CI; Docker standalone.
- [ ] Upload de logo opcional.
- [ ] Validar em mais leitores de PDF além do Chrome e do poppler.

## Contribuir

Issues e correções pequenas são bem-vindas. Para uma mudança grande, abra uma issue antes.

## Licença

MIT. Veja [LICENSE](LICENSE). Syne e Manrope são SIL OFL 1.1 (licenças em `public/fonts/`).

## Privacidade

O JSON da proposta vai ao servidor só para gerar o PDF e não é gravado nem registrado em log. As últimas propostas ficam no `localStorage` do navegador. Sem cookies, sem analytics.

---

<div align="center">

Feito por <a href="https://github.com/edsoncantuaria">@edsoncantuaria</a> · <a href="https://edsondev.com.br">edsondev.com.br</a>

</div>
