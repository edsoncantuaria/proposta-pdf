# Relatório da v0.1.0

Data: 2026-12-03. Tudo abaixo foi executado nesta máquina (Linux, Node 24.22.3, Google Chrome local). O que não foi executado está marcado como tal.

## Testes

| O que | Resultado | Como rodar |
| --- | --- | --- |
| Unitários e integração (cálculo, estados, banco, PDF, propostas, conta) | 54 testes, 6 arquivos, todos passam | `npm test` |
| Lint, tipos, tokens gerados, glossário do texto | limpos | `npm run check` |
| Jornadas ponta a ponta (Playwright, Chrome) | 8 passam: primeiro uso, enviar e acompanhar, aceite, reaproveitar, dados e apagar conta, segurança, recuperar senha, editor em inglês | `npx playwright test` |
| Acessibilidade (axe, WCAG 2.1 A e AA) | nenhuma violação séria ou crítica em landing, entrar, criar conta, Hoje (vazio e cheio), editor, proposta enviada, Propostas, Clientes, Catálogo, Modelos, Resultados, Conta, Mais e link do cliente | idem |
| Regressão visual | 12 telas em 1440 e em 390, estáveis em duas execuções seguidas | idem |
| `next build` | passa | `npm run build` |

O PDF tem testes de texto extraível, número de páginas, fonte embutida, 12 e 60 itens, inglês, paleta tinta, selo de aceite e rodapé com "2 / 2".

## Primeiro uso

A jornada 1 (landing, conta, modelo, cliente novo, envio do link) leva **1,8 s** no Playwright. É tempo de automação, **não** o cronômetro de uma pessoa lendo as telas; a meta de 120 s para uma pessoa não foi medida.

## Lighthouse mobile (v12, `localhost` com throttling simulado)

| Tela | Desempenho | Acessibilidade | Boas práticas | SEO |
| --- | --- | --- | --- | --- |
| Landing | 96 | 100 | 100 | 100 |
| Entrar | 99 | 100 | 100 | 100 |
| Hoje | 99 | 100 | 100 | 90 |
| Propostas | 99 | 100 | 100 | 90 |
| Editor | **80** | 100 | 100 | 90 |
| Link do cliente | 99 | 100 | 100 | 60 |

- **Editor 80: abaixo da meta de 95.** O tempo bloqueado (TBT 670 ms) vem de montar o PDF no navegador (`@react-pdf/renderer`), a escolha que dá a prévia fiel. Mover a montagem para um Web Worker reduziria isso; não foi feito.
- SEO 90 nas telas logadas: o link "Mais" do menu inferior não tem texto descritivo para o Lighthouse. Sem efeito prático (telas privadas).
- SEO 60 no link do cliente: é a página marcada como não indexável, de propósito.
- A máquina estava sob carga alta (load médio perto de 13) durante as medições; a landing oscilou entre 93 e 97 entre rodadas.

## Memória (alvo da VPS: 192 MB)

Servidor standalone rodado em escopo cgroup com `MemoryMax=192M`, sem swap e `--max-old-space-size=128`. Carga: login, 435 requisições (telas, exportação, backup, 30 simultâneas), nenhuma falha. **Pico de 108 MB.** Não é container Docker: a imagem do `Dockerfile` **não foi construída nem executada**.

## Dados e segurança verificados nos testes

Rota logada sem sessão responde 401; `Origin` de outro site responde 403; recurso de outro workspace responde 404; link inexistente não revela nada; exportação não contém hash de senha; apagar conta exige digitar o e-mail e remove tudo; aceite repetido devolve o mesmo resultado.

## Limites conhecidos

1. **E-mail de recuperação de senha só vai para log.** Em produção ninguém o recebe até existir driver SMTP. O resumo semanal por e-mail ficou fora.
2. **Opcionais do cliente e equipe** ficaram para a v0.2, como combinado.
3. **Instância única:** limite de taxa e job de vencimento em memória.
4. **`node:sqlite` é experimental** no Node 22 e 24 e emite aviso.
5. **Baselines visuais de uma máquina só.** Outro sistema pode exigir `--update-snapshots`; o CI não foi executado (não há repositório remoto).
6. **Imagem Docker e CI não exercitados.**
7. **Nome Brio:** marca do INPI e domínio não conferidos (`docs/identidade.md`).
8. **Stitch:** os rascunhos ainda mostram nomes antigos; são só referência.
9. **Fuso fixo** `America/Sao_Paulo` (hipótese de público brasileiro).
