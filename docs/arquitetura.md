# Arquitetura

Um processo Node (Next.js 16, App Router) com um arquivo SQLite. Sem fila, sem cache externo, sem serviço de e-mail.

```
navegador ──► Next.js (páginas de servidor + rotas /api) ──► src/lib/service/* ──► node:sqlite (WAL)
    │                                                              ▲
    └─ @react-pdf/renderer (prévia e download, no navegador)       └─ src/instrumentation.ts (expira vencidas a cada 10 min)
```

## Camadas

| Caminho | Responsabilidade |
| --- | --- |
| `src/app/` | Páginas (servidor), rotas `/api`, `manifest.ts`, `instrumentation.ts`. Páginas leem o serviço direto; mutações passam por `/api`. |
| `src/components/` | Componentes de cliente (editor, listas, formulários). Estado local; salva por `PUT /api/proposals/:id` com autosave de 700 ms. |
| `src/lib/service/` | Regras de negócio. Funções puras sobre `Db`: `proposals`, `auth`, `library`, `insights`, `data`, `starter`. É o que os testes de integração exercitam. |
| `src/lib/money.ts` | Cálculo (centavos inteiros, meio para cima, parcelas com resto na última). Sem dependência. |
| `src/lib/status.ts` | Máquina de estados e transições permitidas. |
| `src/lib/db/` | Abertura, migrações versionadas (`migrations.ts`), transação reentrante por `SAVEPOINT`. |
| `src/lib/pdf/` | Documento do PDF (`ProposalDocument.tsx`) e tokens gerados. Mesmo código na prévia, no download e nos testes. |
| `src/lib/http.ts` | `route()`: sessão, limite de taxa, checagem de `Origin`, validação (zod), erros em JSON. |
| `design/tokens.json` | Fonte única dos tokens. `scripts/gen-tokens.mjs` gera `src/app/tokens.css` e `src/lib/pdf/tokens.ts`; `npm run tokens:check` falha se estiverem defasados. |

## Dados

Migração 1 cria: `workspaces`, `users`, `sessions`, `password_resets`, `clients`, `catalog_items`, `templates`, `proposals`, `versions`, `events`, `comments`, `acceptances`. Toda consulta filtra por `workspace_id`; recurso de outro workspace devolve 404. A proposta guarda o conteúdo em JSON na **versão** (`versions.data`), com um *snapshot* do cliente e do emissor no momento do envio, para que mudar o cadastro depois não altere o que foi enviado.

## Ciclo da proposta

`rascunho → enviada → vista → aceita | recusada`; `enviada | vista → expirada`; `expirada → enviada` (prorrogar cria nova versão). Versão enviada é imutável: editar abre a versão seguinte e o link antigo avisa o cliente e deixa de aceitar. Expiração é conferida na leitura (`expireDue`) e pelo job de 10 minutos.

## Link do cliente

Token de 128 bits (base64url, 22 caracteres) em `versions.token`. Sem login. A primeira abertura vira "vista" só se não for `HEAD`, nem agente sem identificação, nem pré-visualizador de mensagem, nem o dono logado. O aceite grava nome, instante, SHA-256 do documento canônico (`{número, versão, dados}`) e HMAC do IP. É aceite simples, não assinatura com certificado.

## Autenticação

`scrypt` (N=16384) com hash falso para igualar o tempo de e-mail inexistente. Sessão: token aleatório (guardado como SHA-256), cookie `brio_session` `HttpOnly`, `SameSite=Lax`, `Secure` quando o endereço público é https, 30 dias. Mutações exigem `Origin` do mesmo host. Limite de taxa em memória por IP (login, cadastro, esqueci, redefinir, link público).

## PDF

`@react-pdf/renderer` roda no navegador (prévia ao vivo e download) e no servidor (testes). A prévia rasteriza as páginas do PDF real com `pdfjs-dist` em `<canvas>`, então o que se vê é o arquivo, não uma aproximação em HTML. Fontes WOFF estáticas, embutidas.

## Implantação

`npm run build` gera o servidor standalone (`.next/standalone`) e copia `static/` e `public/` (`scripts/standalone.mjs`). O `Dockerfile` empacota isso com `/data` como volume. Instância única: o limite de taxa e o job vivem em memória.

## Assinatura eletrônica (v0.2.0)

- **Tabelas** (migração 2): `signing_keys` (par Ed25519 por instalação), `signatures` (uma por papel e versão), `signature_challenges` (código de 6 dígitos, guardado em hash, 10 minutos, tentativas limitadas).
- **Hash do documento:** SHA-256 do JSON canônico `{número, versão, dados + snapshot de emissor e cliente}`. A versão enviada é imutável, então o hash não muda.
- **Emissor:** ao enviar (ou prorrogar), reconfirma a senha; a assinatura grava nome/razão social, CPF/CNPJ, e-mail, IP, user-agent, hora.
- **Cliente:** nome + CPF/CNPJ (dígito verificador) → código por e-mail ao endereço cadastrado na proposta → código + consentimento → assinatura e estado `aceita`. Idempotente.
- **Selo:** Ed25519 sobre os campos da assinatura + hash. `/verificar/<código>` recalcula o hash a partir do banco e confere o selo; documento ou assinatura alterados aparecem como divergentes.
- **Limites declarados:** não é ICP-Brasil; hora do servidor, sem carimbo de tempo de terceiro; quem opera o banco guarda a chave. Propostas importadas de JSON não carregam assinatura verificável (a evidência vem junto no export, mas o selo só vale na instalação de origem).
