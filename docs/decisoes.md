# Decisões

Pesquisa feita em 02/12/2026 nas docs oficiais e no código instalado. Onde a doc não confirmou algo, está dito.

## Next.js

| Decisão | Por quê | Fonte |
| --- | --- | --- |
| Next.js 16.5 (estável no npm em 02/12/2026), App Router, TypeScript | Pedido da issue; o CV cita 15, mas 16 é a linha estável atual e o guia de upgrade não tem quebra que nos afete | [guia de upgrade 16](https://nextjs.org/docs/app/guides/upgrading/version-16) |
| `params` e `searchParams` como `Promise` | Em 16 o acesso síncrono foi removido; todas as páginas e rotas usam `await params` | idem; [route.js](https://nextjs.org/docs/app/api-reference/file-conventions/route) |
| `proxy.ts` (não `middleware.ts`) redireciona `/` para `/pt` ou `/en` | `middleware` foi renomeado para `proxy` em 16 | guia de upgrade |
| ESLint direto (`eslint`), sem `next lint` | `next lint` foi removido em 16; `next build` não roda lint | guia de upgrade |
| Rota `/api/pdf` com `runtime = "nodejs"`, POST, `Response` padrão | Route Handlers usam Request/Response da Web; POST não é cacheado | route.js |
| `output: "standalone"` + `outputFileTracingIncludes` para `public/fonts` | Imagem Docker pequena (cabe na VPS de demos); as fontes são lidas do disco em runtime, então o trace precisa incluí-las | docs do Next (output standalone) |
| i18n por segmento `[locale]` com `generateStaticParams`, sem biblioteca | Dois idiomas e ~60 textos: um dicionário tipado (`lib/i18n.ts`) basta; `next-intl` seria dependência a mais | n/a |
| Sem `cacheComponents` | Habilitado por padrão no scaffold desta versão; desligado porque as páginas dependem só de `params` e o ganho não compensa a mudança de modelo | guia de upgrade (não é obrigatório) |

## Biblioteca de PDF: comparação

| Critério | `@react-pdf/renderer` 4.9.2 | `pdfmake` 0.3.15 | Chromium/Playwright (descartado) |
| --- | --- | --- | --- |
| Roda em Node puro, sem navegador | sim | sim | não (150 MB+, não cabe na VPS de 192 MB) |
| Modelo | JSX com flexbox (mesmo vocabulário do preview em React) | objeto JSON declarativo | HTML/CSS reais |
| Fontes embutidas | `Font.register` (TTF/WOFF estático; variável não renderiza) | VFS/arquivos TTF | do sistema |
| Texto extraível e subset | sim (CID TrueType, subset) | sim | sim |
| Quebra de página automática | sim, com `wrap`, `fixed` (rodapé) | sim | CSS `break-*` |
| Preview fiel | reaproveita o mesmo layout em React (`lib/plan.ts`) | exige segundo renderizador | o próprio HTML |
| Tamanho | ~8 MB instalado | ~3 MB | enorme |

Escolha: **`@react-pdf/renderer`**. Motivo principal: o preview e o PDF compartilham a geometria (`lib/plan.ts`, em mm) e o mesmo objeto formatado (`lib/view.ts`), com componentes no mesmo estilo; a capa em carvão de página cheia também sai direto do `<Page style={{ backgroundColor }}>`. `pdfmake` serviria, mas exigiria um segundo desenho para o preview. Risco aceito: o react-pdf não hifeniza em português por padrão (desligamos a hifenização para o preview quebrar igual) e fontes variáveis não funcionam (usamos um WOFF por peso).

Fontes: Syne e Manrope (detalhes em "Visual"), subconjunto latin, copiadas do `@fontsource` para `public/fonts/` junto com as licenças OFL. O react-pdf só aceita um arquivo por peso.

### Paginação (o ponto frágil)

O react-pdf quebra páginas sozinho, mas o preview HTML precisa saber onde. Por isso a quebra é decidida **uma vez**, em `lib/plan.ts`, por estimativa de altura (`estimateLines` com largura média de 0,47 em, medida com a fonte anterior; reconferida com Manrope pelos testes de folha), e cada folha do plano vira exatamente uma `<Page>` no PDF e uma folha A4 no preview. Uma folga de 3 mm (`PAGE.slackMm`) absorve erro de estimativa. Cabeçalho da tabela repete nas folhas de continuação, e o título da seção não fica sozinho no fim da página (`keepWithNext`). Testes confirmam que cada item cai na folha que o plano previu e que o número de páginas do PDF é o do plano. Limite honesto: texto com muitas palavras longas pode estourar a estimativa; o limite do schema (160 caracteres por descrição) mantém o erro dentro da folga.

## Como importar a lib de PDF em outros projetos (#56 e #57)

A pasta `lib/pdf/` não importa nada do app de propostas. Duas opções:

1. **Copiar** `lib/pdf/` e `public/fonts/` para o projeto novo (Next, Node ou Worker com `nodejs_compat`), instalando `@react-pdf/renderer`.
2. **Importar** dentro deste repositório, se virar monorepo: `import { renderPdfBuffer, paginate, estimateLines, PALETTES } from "@/lib/pdf"`.

Uso mínimo:

```tsx
import { Document, Page, Text } from "@react-pdf/renderer";
import { renderPdfBuffer, FONT } from "@/lib/pdf";

const pdf = await renderPdfBuffer(
  <Document><Page size="A4"><Text style={{ fontFamily: FONT.sans }}>Olá</Text></Page></Document>,
);
// pdf é um Buffer; devolva com content-type application/pdf
```

`registerFonts(dir)` aceita outra pasta de fontes. `paginate(blocks)` recebe blocos com altura em mm e devolve folhas; `lib/plan.ts` é o exemplo de uso. Em Next, copie também o `outputFileTracingIncludes` do `next.config.ts`.

## Dados e privacidade

- A proposta não é guardada no servidor: `/api/pdf` valida, gera e responde. Corpo limitado a 100 kB.
- "Últimas propostas da sessão" ficam no `localStorage` do navegador (máx. 8). A issue permitia D1; não usamos banco, o que também cabe na VPS.
- Validação com `zod` 4 no servidor e no cliente (`lib/proposal.ts`), códigos de erro traduzidos na UI. Valores em reais viram centavos inteiros (`toCents`) antes de somar.
- Exemplo fictício: "Estúdio Prumo" e "Ateliê Horizonte" (o nome pedido na issue), e-mails `exemplo.com.br`/`example.com`, sem dado real.

## Visual: direção "proposta tipográfica de estúdio"

Direção adotada: a sugerida na seção "Direção visual" da issue #41 (revisada pelo Edson em 02/12/2026), sem alternativa. O cromo do edsondev (Instrument Sans, papel `#f7f6f2`, verde `#0b6b4f`) e o do AestheticFlow **não** são usados; a primeira versão deste projeto partiu do cromo do edsondev e foi refeita.

| Elemento | Escolha |
| --- | --- |
| Paleta | carvão `#242220`, cobre `#b87333`, papel `#f4efe6`, tinta `#1b1916` |
| Tipografia | Syne 600/700/800 (capa, títulos, total) + Manrope 400 a 700 (corpo e números); ambas SIL OFL 1.1, via `@fontsource`, auto-hospedadas e embutidas no PDF |
| Documento | capa cheia tipográfica em carvão (título em Syne 800, cliente, datas, filetes de cobre) + páginas A4 de papel com **grelha de 12 colunas** (`lib/pdf/tokens.ts`: calhas de 4 mm; metadados 4+4+4; tabela 5+1+3+3) |
| Segunda paleta | "tinta": páginas de conteúdo em carvão com texto de papel. A capa é carvão nas duas |
| Ícones | nenhum; filetes de cobre, sem logo |
| UI | papel `#f4efe6`, botão primário carvão, cantos retos (raio 0), título em Syne 800, filete de cobre entre seções; escuro automático (`prefers-color-scheme`) |

Contraste: o cobre `#b87333` sobre papel dá só 3,3:1, então ele fica em filetes e títulos grandes; texto pequeno em cobre usa `#8f5524` (5,3:1) no papel e `#d39a62` no carvão. Verificado em `tests/contrast.test.ts` (AA 4,5:1 para texto; 3:1 para o cobre grande na capa).

Fontes: Syne e Manrope cobrem `ç ã é ê – — • “ ” º ·`. O espaço fino U+202F do ICU não está nas fontes, então `formatMoney` troca por NBSP. Manrope tem dígitos proporcionais, por isso os valores são alinhados à direita.

Checklist anti-slop da issue (resultado na revisão, `docs/revisao.md`): identidade própria, sem gradiente roxo, sem emoji, sem cards/sombras, sem marketing vazio, sem lorem, dados claramente fictícios, prints reais do app, sem segredo nem AestheticFlow, sem o cromo do edsondev.

## Publicação

`deploy/` segue `docs/padrao-deploy-edsondev.md`: imagem `node:22-slim` com standalone, `mem_limit 192m`, `cpus 0.25`, `pids_limit 100`, `read_only` + tmpfs, `cap_drop ALL`, rede externa `vitrines-edge`, sem porta publicada, `/health`. Nada foi executado.

## Pontos em aberto

- Logo: a direção pede filetes de cobre e nenhum logo; o documento usa o nome do emissor como marca, sem upload de logo (limite declarado no README). Trocar a identidade é editar `lib/pdf/tokens.ts` (cores e grelha) e `public/fonts/`.
- Não validado em leitor de PDF além do `pdftotext`/`pdftoppm` (poppler) e do Chrome na imagem do README.

## v0.2.0: app completo

- **`node:sqlite` em vez de `better-sqlite3`**: sem módulo nativo para compilar, imagem menor e nenhuma dependência nova. Custo: API ainda marcada como experimental no Node 22; mitigado por `db.ts` ser a única camada que a toca.
- **SQLite em vez de Postgres**: cabe no limite de 192 MB da VPS e dispensa outro serviço. Limite conhecido: um escritor por vez.
- **Autenticação própria (scrypt + sessão em banco)** em vez de biblioteca: duas funções, sem OAuth, sem dependência. O token vai ao cookie e só o sha256 fica no banco, então um vazamento do arquivo não entrega sessões.
- **Papéis no backend**: a UI esconde botões, mas o que vale é a checagem nas funções de domínio; recurso de outro vendedor responde 404, não 403, para não confirmar que existe.
- **Rastreio com privacidade**: nada além de IP truncado e hash diário com chave (HMAC), sem cookie de visitante, respeitando DNT e GPC. A troca: não distingue o mesmo visitante em dias diferentes.
- **Aceite simples auditável** em vez de assinatura qualificada: hash SHA-256 do conteúdo canônico mais opcionais escolhidos e total, data e hash do IP. Prova quem aceitou o quê, mas não tem a validade de ICP-Brasil, e a interface diz isso.
- **Versão enviada é imutável**: editar abre N+1 e o link serve a versão enviada. Evita o cliente aceitar algo que mudou por baixo.
- **Agendador dentro do app** (setInterval 60 s) em vez de cron externo: um container só. Exige instância única; regras são idempotentes por (proposta, versão, tipo).
- **CSP com `'unsafe-inline'` em scripts**: o Next injeta scripts inline para hidratação e o script de tema precisa rodar antes da pintura; nonce por requisição forçaria renderização dinâmica de tudo. Sem `unsafe-eval`: o zod roda em modo `jitless` para não acionar `new Function` no navegador (a violação foi medida pelo Lighthouse e corrigida).
- **Tokens de design em um arquivo** (`app/tokens.css`) com tema por `[data-theme]` e teste de contraste AA sobre os pares.
- **IA opcional pelo OpenRouter** com modelo barato, teto diário de chamadas e tokens, provedor falso nos testes.
