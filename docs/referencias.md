# Referências (Etapa A, 2026-12-03)

Regra do padrão: inspiração é estrutura e princípio. Nenhum layout, texto ou identidade foi copiado.

## Limites da pesquisa (leia antes)

- **Mobbin, Refero, Page Flows e Land-book** respondem com a página pública, mas o conteúdo de telas e fluxos fica atrás de login (Land-book devolveu 403 por `curl`). **Não vi telas desses acervos.** Não conto como referência visual verificada.
- A base real desta pesquisa são **páginas oficiais dos fornecedores** (lidas por `curl` e por busca) e **comparativos de terceiros**. Texto de fornecedor é marketing: serve como lista de funcionalidades esperadas, não como prova de qualidade.
- **PandaDoc**: o site oficial devolveu uma tela de verificação de navegador (checkpoint). As afirmações abaixo vêm do resumo da busca (páginas do próprio PandaDoc e Capterra/G2), não da leitura da página.
- Notion e Pitch (citados no pedido) **não foram pesquisados**. Ficam fora desta lista em vez de entrar com afirmação inventada.
- Preços variam entre fontes; **não** cito valores.

## Produtos de proposta (6)

| Produto | O que o fornecedor/terceiros dizem | Aproveito (estrutura) | NÃO copio |
|---|---|---|---|
| **PandaDoc** | Editor arrastar-e-soltar, tabela de preços com quantidade que recalcula, alerta de abertura/visualização, tempo por seção, trilha de auditoria; assinatura incluída | Total que recalcula na hora; evento "abriu" como notificação; trilha de auditoria do aceite | Editor de blocos livre (escopo enorme), assinatura multiparte, 30 integrações |
| **Qwilr** | Proposta como **página web**; cliente escolhe pacote/opcional no próprio documento; aceite e pagamento no mesmo fluxo; analytics por seção | Proposta como página, não anexo; opcionais que o cliente liga e desliga com o total recalculando (fica como v0.2, ver `produto.md`) | Cobrança Stripe embutida, CRM sync, MCP |
| **Bonsai** | Pacote para freelancer: proposta, contrato, fatura, portal do cliente; proposta editável depois de enviada | Fio proposta → aceite como fecho; **cuidado**: editável depois de enviada é o problema que a gente resolve com versão travada | Escopo de ERP (fatura, tempo, impostos, contabilidade) |
| **Better Proposals** | Verbos do produto: Criar, Enviar, Acompanhar, Assinar; "follow up" como etapa própria; biblioteca grande de modelos | **Follow-up como parte do produto**, não de outro app; modelos como ponto de partida do primeiro uso | Biblioteca de 260 modelos (a gente entrega poucos e bons) |
| **Proposify** | Filtro por data, responsável, etapa e status; abre/quantas vezes/quais seções; métrica de "quantas vezes foi vista" | Lista filtrável por status com contagem; lembrar que "vista" não é "aceita" | Estatística de fornecedor tomada como verdade (o número que eles publicam não é verificado por terceiro) |
| **HoneyBook** | Proposta que junta oferta, contrato e pagamento; pacotes e extras; portal do cliente | Pacotes/extras como linhas opcionais; um link único que o cliente entende | Contrato + pagamento + automações de agenda (fora de escopo) |

### Padrões que viram requisito
1. **Status em ciclo visível** (rascunho, enviada, vista, aceita, recusada, expirada) e fila "pede atenção hoje". É o motivo de voltar ao produto.
2. **A página do cliente é o produto** (Qwilr, HoneyBook): link, sem login, funciona no celular.
3. **Follow-up dentro do produto** (Better Proposals): lembrete com sugestão de mensagem pronta.
4. **Versão enviada não muda** (corrige o ponto fraco de Bonsai): editar abre v2.
5. **Número honesto**: métricas só com n visível ("5 de 8"). O pedido proíbe inventar métrica; copiar "média de 2,5 visualizações até fechar" de blog de fornecedor seria isso.

### Anti-padrões vistos nas páginas oficiais (evitar)
- Home com 30 itens de menu e seção "para cada papel de empresa". Nossa pessoa é uma só.
- Prova social por logotipos e casos de cliente: não temos clientes; **sem depoimento, sem avaliação, sem número inventado**.
- Funcionalidade vendida como "IA" sem função clara.

## Next.js

- Versão estável em 2026-12-03: **16.5.0** (`npm view next dist-tags`: `latest` = 16.5.0; `canary` 16.6.0). Requer Node >= 20.9.0 (`npm view next@16.5.0 engines`). Máquina: Node 24.22.3.
- Do guia oficial de upgrade e do post de lançamento do 16 (nextjs.org/blog/next-16, `/docs/app/guides/upgrading/version-16`): Turbopack é o bundler padrão em `dev` e `build`; `middleware.ts` virou `proxy.ts` (roda em Node); `params`/`searchParams` são assíncronos. A busca **não** confirmou nada sobre "App Router estável" em palavras: o App Router é o roteador padrão, e eu só afirmo isso.
- O CV cita Next 15. O padrão é a versão estável atual: **16.5.0**, documentado aqui e em `docs/decisoes.md`.

## Bibliotecas de PDF: candidatas e medição

Spike descartável feito nesta máquina (fora do repo): 70 linhas de tabela com acentos, 3 páginas A4, fonte própria, rodapé com número de página.

| | `@react-pdf/renderer` 4.9.2 | Chromium via Playwright `page.pdf` | Typst |
|---|---|---|---|
| Tempo, 1ª geração | **235 ms** (medido) | **397 ms** (medido; inclui abrir o navegador) | não medido |
| 2ª geração | 84 ms (medido) | 20 ms (medido, navegador já aberto) | não medido |
| Memória | **146 MB** RSS do processo Node inteiro (medido) | **205 MB** só no processo Node; o Chrome filho vem em cima (não somei) | não medido |
| Páginas | 3 (medido, `pdfinfo`) | 3 (medido) | não medido |
| Fonte embutida e subset | sim: CID TrueType subset (medido, `pdffonts`) | sim; **no meu teste a fonte não carregou** (caiu para Liberation Serif; erro do meu spike com `file://` em `setContent`, não limite da lib) | em tese sim; não testado |
| Quebra de página | `wrap`, `wrap={false}`, `fixed`, `minPresenceAhead`, `widows` (docs oficiais) | CSS `break-inside`, `thead` repetido (funcionou no spike) | nativo |
| Fonte variável | **não** funciona (docs oficiais: só TTF/WOFF estáticos, um arquivo por peso) | funciona | em tese sim |
| Hifenização | desligável por callback; sem sílabas pt por padrão | CSS `hyphens` | nativo |
| Roda no navegador do usuário | **sim** (mesmo código gera o PDF no cliente) | não | via WebAssembly (`typst.ts`); a doc deles diz que o WASM é bom no navegador e que, no Node, o ideal é o módulo nativo |

Typst **não está instalado** nesta máquina (`which typst` vazio) e não instalei binário global (regra de não mexer na máquina). Fica descartado por não ter sido medido, não por ser ruim.

### Decisão proposta (para você aprovar)
**`@react-pdf/renderer`**, com um motivo que mudou em relação à tentativa antiga: o **mesmo componente** renderiza o PDF no **navegador** (preview ao vivo e botão "Baixar PDF") e no **servidor** (rota de teste e reserva). Preview e PDF passam a ser o mesmo motor, então "preview fiel" deixa de depender de estimativa de altura. A VPS de demo tem teto de 192 MB por container; gerar PDF no cliente tira a rajada de memória do servidor (o ponto fraco registrado na tentativa antiga: 179 de 192 MB).

Riscos que ainda não medi (viram critério da Etapa C):
- Peso do bundle do react-pdf na rota do editor (carrega só ali, a landing não paga).
- Tempo de render a cada digitação no celular de entrada; mitigação: debounce e render em Web Worker.
- Mostrar o PDF no navegador: Chrome do Android não mostra PDF embutido; precisa de `pdfjs-dist` (6.5.438 no npm) para rasterizar as páginas no preview.
- Hifenização em português: sem sílabas, parágrafo longo pode ficar com linha curta. Teste visual na revisão.

Fontes: [react-pdf: fonts](https://react-pdf.org/fonts), [advanced](https://react-pdf.org/advanced), [rendering process](https://react-pdf.org/rendering-process); Playwright `page.pdf` (resumos de terceiros; **não li a página oficial**, confirmar antes de depender de `preferCSSPageSize`); [typst.ts](https://myriad-dreamin.github.io/typst.ts/cookery/guide/all-in-one-node.html).

## Fontes dos produtos
- PandaDoc: [proposal-software](https://www.pandadoc.com/proposal-software/) (bloqueada para leitura), [G2](https://www.g2.com/products/pandadoc/features), [Capterra](https://www.capterra.com/p/131735/PandaDoc)
- Qwilr: [qwilr.com/welcome/proposals](https://qwilr.com/welcome/proposals) (lida), [G2](https://www.g2.com/products/qwilr/features)
- Bonsai: [hellobonsai.com/software/freelancing](https://www.hellobonsai.com/software/freelancing) (lida), [Capterra](https://capterra.com/p/238825/Bonsai/)
- Better Proposals: [betterproposals.io](https://betterproposals.io/) (lida), [G2](https://www.g2.com/products/better-proposals/features)
- Proposify: [proposify.com/proposal-software](https://www.proposify.com/proposal-software) (lida), [blog de rastreio](https://www.proposify.com/blog/proposal-tracking)
- HoneyBook: [honeybook.com/proposals](https://honeybook.com/proposals), [TechRepublic](https://www.techrepublic.com/es/article/honeybook-review/) (resumo de busca)
- Next.js: [blog 16](https://nextjs.org/blog/next-16), [guia de upgrade](https://nextjs.org/docs/app/guides/upgrading/version-16)

## Hospedagem e persistência (proposta, a confirmar na Etapa C)

- **Hospedagem:** container Docker na VPS `edsondev` por Cloudflare Tunnel (`pronto.edsondev.com.br`), conforme `padrao-deploy-edsondev.md`. **Vercel/Worker descartados:** o produto grava SQLite em arquivo, que não persiste em função serverless; usar D1 exigiria outro adaptador e `open-next`, que não está documentado no repertório.
- **Limites da VPS (do padrão):** 1 vCPU e 1,6 GB no total; por container, `mem_limit` 128 a 192 MB. Por isso o PDF sai no navegador (ver acima) e o servidor só serve JSON e HTML.
- **Banco:** SQLite, uma instância (um escritor). O scheduler de expiração roda dentro do app, e a expiração também é conferida na leitura, para não depender dele. **Instância única é limite declarado.**
- **Driver SQLite:** candidatos `node:sqlite` (embutido no Node, sem dependência; `require('node:sqlite')` funcionou aqui no Node 24.22) e `better-sqlite3` 13.2.0 (nativo, exige Node >= 22). Decido na Etapa C com um spike em container Alpine limitado a 192 MB; **hoje não afirmo qual**.

## Rascunhos do Stitch e o que mudou

Projeto Stitch `projects/4759343047216227276`. Arquivos em `docs/rascunhos/stitch/` (prints em PNG) e `docs/rascunhos/` (HTML estático do editor).

| Tela | Origem | O que o rascunho acertou | O que muda no produto |
|---|---|---|---|
| Lista de propostas (`propostas.png`) | Stitch | Linhas de lista (não grade), "Pede atenção hoje" em destaque | Três KPIs idênticos viram **um** número principal ("Esperando resposta") com os outros dois em texto; selos "Vista"/"Enviada" saem do amarelo; datas em 2026; barra lateral de altura total; botão em `#F2C230` |
| Editor com preview (`editor-1440.png`) | **HTML estático** (Stitch falhou 3 vezes) | Duas colunas, total sempre visível, preview ao lado | O preview real é o PDF renderizado, não HTML; falta barra de versões e estados de erro/carregando |
| PDF PT e EN (`pdf-pt.png`, `pdf-en.png`) | Stitch | Capa em tinta com título grande e três fatos; miolo em papel, valores à direita | Logo errada ("f.") vira a C2; "PROPOSTA COMERCIAL" em caixa alta espaçada sai; página 2 usa `#FBF9F2`, não branco; preencher o vazio da tabela; quebra de página real em listas longas |
| Link público no celular (`publica-mobile.png`) | Stitch | Total ao vivo, folha inferior fixa com nome, aceite e "Comentar", aviso de aceite simples | Rótulos em caixa alta espaçada saem; a marca vira a C2; falta estado "versão nova disponível", "vencida" e "já aceita" |
| Catálogo (`catalogo.png`) | Stitch | Lista em duas linhas, painel lateral de edição, estado vazio de categoria | Barra lateral marcou "Propostas" em vez de "Catálogo"; botões saíram mostarda escura; categoria de "Cardápio digital com QR" ficou incoerente |
| Landing, topo (`landing-hero.png`) | Stitch | H1 e hierarquia do hero funcionam | **Foto de notebook com print falso em inglês: descartada**; rodapé genérico ("Termos", "Suporte") sai; o print real entra na Etapa C |

Telas **sem** rascunho nesta parada: "Hoje", clientes, modelos, resultados, conta e dados, e o restante da landing (capítulos 2 a 5, "Para quem recebe", galeria, FAQ, CTA). Entram como tela real na Etapa C, com os estados vazio, carregando e erro.
