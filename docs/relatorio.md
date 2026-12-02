# Relatório final: proposta-pdf v0.1.0

Status: **DONE** para o que roda localmente (formulário, preview, PDF, testes, build, standalone, CI configurado, README, prints, `deploy/` pronto). **Não executado**: deploy, DNS, tunnel e CI no GitHub (sem push), conforme combinado. Pendência humana: conferir o PDF em Acrobat, Preview e celular (só Chrome e poppler foram usados).

## O que foi feito e por quê

Issue #41: gerador de proposta comercial em PDF em Next.js. Direção visual da issue ("proposta tipográfica de estúdio": carvão, cobre, papel, tinta; Syne + Manrope; capa cheia e grelha de 12), duas línguas, preview A4 fiel, PDF com fontes embutidas e quebra de página, lista local (localStorage) das últimas propostas. Detalhes e fontes em `docs/decisoes.md`; tarefas em `docs/issues-locais.md`; revisão em `docs/revisao.md`.

- Pesquisado antes: docs do Next 16 (route handlers, params assíncronos, `proxy`, fim do `next lint`, standalone), `@react-pdf/renderer` (fontes TTF/WOFF estáticas, hifenização), comparação com `pdfmake` e Chromium.
- Reaproveitado: padrões do pay-starter (CI, release-please, estrutura `docs/`, script de capturas com Playwright), modelo de README #30 e `check-readme.sh`, presets do kit de capturas (1440×900 e 390×844).
- Lib de PDF reaproveitável por #56 e #57: `lib/pdf/` (importação documentada em `docs/decisoes.md`).
- Dependências de runtime: `next`, `react`, `react-dom`, `@react-pdf/renderer`, `zod`.

## Verificação (saída real)

```
npx tsc --noEmit          -> rc=0
npx eslint .              -> rc=0 (sem mensagens)
npx vitest run            -> Test Files 4 passed (4) | Tests 24 passed (24)
npx next build            -> rc=0, sem avisos de trace; rotas: /[locale] (pt, en), /[locale]/preview, /api/pdf, /health
sh scripts/check-readme.sh README.md                     -> OK
sh scripts/check-readme.sh --lang pt-BR README.pt-BR.md  -> OK
docker compose -f deploy/docker-compose.yml config       -> mem_limit 192m, cpus 0.25, pids_limit 100, read_only, cap_drop, rede externa
```

Smoke do build standalone (`node server.js`, porta 3111): `GET /health` devolveu `{"status":"ok","name":"proposta-pdf","version":"0.1.0"}`; `POST /api/pdf` devolveu 200 `application/pdf`, A4, 2 páginas; `pdffonts` listou Syne e Manrope como embutidas com subset; lista longa em EN com paleta tinta gerou 4 páginas com cabeçalho de tabela repetido.

Testes (24): unit de valores, validação, `parseRecent`, paginação e estimativa; PDF de verdade (exemplo PT e EN, fontes embutidas, lista de 45 itens com contagem de páginas igual ao plano, cada item na folha prevista, rodapé "Página n de N"); API (200, 400 nos três casos, 413); `/health`; contraste AA das paletas e da capa.

## Riscos e o que não foi provado

- Não conferido em Acrobat, Preview nem leitor de celular (só Chrome e poppler); backlog L14.
- A divisão em folhas é igual no PDF e no preview (plano único), mas a quebra de linha dentro de cada folha usa motores diferentes; a folga de 3 mm cobre diferenças pequenas, não textos com palavras gigantes.
- `/api/pdf` público sem rate limit (backlog B2).
- Imagem Docker não foi construída aqui (o build standalone e o compose foram validados; o `docker build` fica para o orquestrador no deploy). A máquina estava com disco muito disputado: lint e `tsc` levaram vários minutos.
- CI não executado (sem push); os mesmos comandos rodaram localmente em Node 24, o CI usa Node 22.
- Sem logo (decisão da direção visual) e sem validação com dados reais.

## Notas (0 a 10)

| Critério | Nota | Justificativa |
| --- | --- | --- |
| Corretude | 9,4 | Totais em centavos, validação nos dois lados, plano de páginas igual ao PDF; descontado por falta de conferência em outros leitores |
| Testes | 9,4 | 24 testes, incluindo geração real do PDF com conteúdo e páginas; sem teste de UI no navegador (as capturas exercitam o fluxo) |
| Limpeza e redundância | 9,3 | 5 dependências de runtime, uma geometria compartilhada; há duas renderizações do mesmo layout (PDF e HTML), inerente ao pedido de preview fiel |
| Visual | 9,4 | Direção da issue aplicada de ponta a ponta, contraste testado, capa e grelha reais, prints do app; Syne 800 é largo e a descrição fica estreita em 5 colunas |
| Documentação | 9,4 | README pt-BR e EN no padrão #30 validados, decisões com fontes e comparação de libs, revisão com checklist anti-slop |
| Convenções | 9,5 | Commits convencionais atômicos, SemVer, Keep a Changelog, release-please configurado, tag local, sem push, `git grep` anti-menção limpo |
| **Final** | **9,4** | Média 9,40; acima da meta de 9,3 |
