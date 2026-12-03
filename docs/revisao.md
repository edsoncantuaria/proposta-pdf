# Revisão do diff

Escopo: todos os commits de `chore: estrutura inicial` até `HEAD` (projeto novo, então o diff é o repositório inteiro). Método: leitura linha a linha de `lib/`, `app/`, `components/` e `tests/`, mais verificação executando a rota e o PDF (standalone local, `pdftotext`, `pdffonts`, `pdftoppm`, inspeção visual de PT, EN, paleta tinta e lista longa). Nenhum revisor automático externo foi usado.

## Achados

| # | Gravidade | Achado | Estado |
| --- | --- | --- | --- |
| 1 | média | `localStorage` era lido sem validação: um valor adulterado ou de versão antiga derrubava a pré-visualização. | Corrigido: `parseRecent` revalida cada entrada com o schema e descarta o resto; teste `parseRecent (localStorage)` |
| 2 | média | O `next build` avisava que `path.join(process.cwd(), "public", "fonts")` fazia o trace incluir o projeto inteiro no standalone. | Corrigido: `turbopackIgnore` na chamada e `outputFileTracingIncludes` só para os `.woff`; build sem aviso; PDF gerado pelo servidor standalone com as fontes embutidas |
| 3 | média | Contraste: o cobre `#b87333` sobre papel `#f4efe6` dá 3,3:1, abaixo de AA para texto pequeno. | Corrigido: cobre só em filetes e títulos grandes; texto em `#8f5524` (5,3:1) e `#d39a62` no carvão; `tests/contrast.test.ts` |
| 4 | média | A primeira versão visual usava o cromo do edsondev (Instrument Sans, papel `#f7f6f2`, verde `#0b6b4f`), proibido depois da revisão da issue. | Corrigido: direção da #41 (carvão, cobre, papel, tinta; Syne + Manrope; capa + grelha de 12); registrado em `docs/decisoes.md` |
| 5 | baixa | `renderProposal().pages` não contava a capa; o teste que cruza o plano com o PDF falhou. | Corrigido (`pages = plan.pages.length + 1`) |
| 6 | baixa | Tipos de `i18n` estreitavam as strings a literais do PT, e o `tsc` rejeitava o dicionário EN. | Corrigido com um tipo `Widen` |
| 7 | baixa | `app/not-found.tsx` usava `<a>` para rotas internas (erro do ESLint do Next). | Corrigido com `Link` |
| 8 | baixa | Rótulos com espaçamento entre letras saem do PDF como "P R O P O S T A" na extração de texto. | Teste compara sem espaços; o PDF visível está correto |
| 9 | informativa | `/api/pdf` é público e usa CPU; não há rate limit. | Aceito para v0.1.0 (corpo limitado a 100 kB e itens a 60); backlog B2; em produção o container tem 0,25 CPU |
| 10 | informativa | Sem Content-Length, `request.text()` lê o corpo antes do limite de 100 kB. | Aceito; o limite por tamanho é aplicado logo depois e o proxy do tunnel limita o corpo |
| 11 | informativa | A estimativa de altura pode errar com textos de palavras muito longas. | Aceito, documentado em `docs/decisoes.md`; folga de 3 mm e limites de campo |

## Checklist anti-slop da issue #41

| Item | Resultado |
| --- | --- |
| Identidade própria (paleta, tipo, layout) | ok: carvão/cobre/papel/tinta, Syne + Manrope, capa + grelha de 12 |
| Sem gradiente roxo genérico | ok: nenhum gradiente no CSS nem no PDF |
| Sem emoji decorativo | ok: nenhum emoji |
| Sem cards idênticos aos de outro repositório | ok: sem cards; cantos retos, filetes de cobre, sem sombra |
| Sem texto de marketing vazio | ok: microcopy de escopo, prazo e condições |
| Sem lorem ipsum | ok: o script de capturas falha se achar `lorem ipsum`, `undefined`, `NaN` |
| Sem dado fake como real | ok: Estúdio Prumo e Ateliê Horizonte, e-mails de `exemplo.com.br`; o README avisa que é fictício |
| Prints e GIF reais, sem mock de IA | ok: Playwright no app real e `pdftoppm` no PDF real |
| Sem segredo, `account_id`, repo privado ou AestheticFlow | ok: `git grep` limpo; nenhum `.env` |
| Sem a identidade do AestheticFlow | ok |
| Sem o cromo do edsondev | ok: nenhuma ocorrência de Instrument Sans, `#f7f6f2` ou `#0b6b4f` no código (só em `docs/decisoes.md`, dizendo que não se usa) |

## O que foi conferido e está certo

- `POST /api/pdf` devolve 400 para JSON inválido, locale inválido e proposta inválida (com erro por campo) e 413 acima de 100 kB; o PDF vem com `content-disposition` de nome saneado (`[a-z0-9-]`).
- Totais em centavos inteiros; entrada + saldo = total em todos os casos testados.
- Fontes embutidas e com subset (`pdffonts`): Syne e Manrope, nenhuma fonte padrão do PDF.
- Cada item da lista longa cai na folha que o plano previu; o cabeçalho da tabela repete.
- Sem menção a ferramentas de IA em commits, código ou documentos (`git grep` e `git log` rodados).

# Revisão da v0.2.0

Escopo: `git diff v0.1.0..HEAD` (117 arquivos). Método: leitura dos módulos de domínio e das rotas, lint, `tsc`, 150 testes, 85 testes Playwright, axe e Lighthouse em build de produção, e um container real com os limites do compose. Sem revisor automático externo.

| # | Gravidade | Achado | Resolução |
| --- | --- | --- | --- |
| 1 | alta | Limite de login contava também acertos: o dono ficava bloqueado depois de poucos logins válidos do mesmo IP | só falhas contam; `rateClear` no sucesso; teste "logins corretos repetidos nunca disparam o bloqueio" |
| 2 | alta | Formulário de redefinição de senha passava uma função (`transform`) de página de servidor para componente de cliente: erro 500 em produção ("This page couldn't load") apanhado pela jornada 4 | `ActionForm` passou a receber dados serializáveis (`extraBody`, `wrap`, `stripPrefix`); jornada passa |
| 3 | média | `new Function` do zod no navegador violava a CSP (Lighthouse: boas práticas 96 no editor e no link público) | `z.config({ jitless: true })`; boas práticas 100 |
| 4 | média | `.tablewrap` rolável sem foco por teclado (axe `scrollable-region-focusable`, grave) | `tabIndex=0`, `role="region"` e rótulo |
| 5 | média | Mensagem "Proposta não encontrado" (gênero) | regex de gênero feminino em `notFound` |
| 6 | média | Barras fixas atrapalhavam a captura de página inteira e a tabela empilhada no celular alinhava mal os campos | estilo estático só na captura; ajuste de alinhamento no CSS responsivo |
| 7 | baixa | Falso positivo de teste: BOM do CSV removido por `Response.text()` | teste lê os bytes |
| 8 | baixa | `useFreshDb` e `useDb` lidos como hooks pelo ESLint; expressões com vírgula; efeito com `setState` e ref durante render | renomeados, convertidos em blocos e movidos para `useSyncExternalStore`/efeito |
| 9 | baixa | `transform={(b)=>b}` inútil e prop `priceTableId` sem uso | removidos |
| 10 | informativa | Pico de 179 MB de 192 MB sob PDFs em rajada | aceito e documentado em `docs/arquitetura.md`; margem curta |

Checklist anti-slop com prints reais: `docs/screenshots/painel.png`, `painel-escuro.png`, `versoes-diff.png`, `publica-mobile.png` e os 30 baselines em `tests-e2e/__screenshots__/`. Sem gradiente roxo, sem emoji decorativo, sem lorem ipsum, sem segredo (`git grep` e `git log` rodados). Dados da demo são fictícios e a interface avisa.
