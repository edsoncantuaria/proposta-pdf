# Identidade proposta: Firma (para aprovação)

## Nome

**Firma.** Pedido do Edson: nome que sirva para PT e EN, já que o produto é bilíngue.

- **PT:** "firma" é assinatura ("reconhecer firma") e "firmar" é fechar um acordo. É também empresa, o que combina com freelancer e escritório pequeno.
- **EN:** soa como *firm*: oferta firme, "firm up a deal", e *firm* como escritório. Não é uma palavra inglesa, mas se lê e se pronuncia sem esforço.
- Também funciona em ES, IT e DE (em alemão *Firma* é empresa), o que não atrapalha um produto que pode crescer.
- Encaixa na logo: o **f** do símbolo é o de *firma*, assentado na linha de assinatura.
- Tom: curto, sério, sem piada. O verbo "Fecha." continua sendo o 4º passo da jornada; o nome não precisa repetir o verbo.

**Substitui "Fechou".** A busca de 2026-12-03 achou um produto chamado Fechou (`fechou.pro`, B2B Stack), aplicativo de orçamento para profissional de serviço; por isso e por ser só português, o nome foi trocado. "Pacto" foi descartado: já existe app de condomínio e de proteção veicular com esse nome.

> **Limites da checagem de nome.** A busca por "Firma" (proposta, freelancer, assinatura, Brasil) **não achou** produto de proposta com esse nome, mas a busca é fraca, a palavra é genérica e há muitas empresas com "Firma" no nome em países de língua alemã. **Ausência de resultado não prova ausência.** INPI e registros de domínio **não consultados**. Slug sugerido: `firma.edsondev.com.br`. Se algo conflitar, o resto da identidade fica e só o nome muda.

## Logo (B6 do padrão): 3 caminhos explorados

Conceito comum: o produto **leva do envio ao aceite**. Arquivos em `docs/rascunhos/logo/`; teste de tamanho em `docs/rascunhos/logo/teste-tamanhos.png` (128, 48, 32, 16 px, preto e branco, fundo escuro).

| Caminho | Ideia | 16 px | Preto e branco | Fundo escuro | Veredito |
|---|---|---|---|---|---|
| **A. Folha com aceite** (`a-folha-aceite.svg`) | Folha A4 com canto dobrado e um visto amarelo que vaza da folha | Lê-se como documento com visto | Funciona | **Some** (folha em tinta sobre preto) | Genérica: o visto lembra app de tarefas |
| **B. Ponto final** (`b-ponto-final.svg`) | Quadrado amarelo com um ponto de tinta ("Firma." como frase fechada) | Legível | Funciona | Funciona | Ambígua: parece câmera ou bateria |
| **C. f com linha de assinatura** (`c-f-assinatura.svg` e `c2-...2cores.svg`) | A letra f do nome, com a linha de assinatura embaixo | Legível | Funciona | Funciona | **Escolhida**, na versão de 2 cores |

### Escolha: C2 (`c2-f-assinatura-2cores.svg`)
- **Conceito em uma frase:** o f de "firma" assentado sobre a linha onde se assina um aceite.
- **Forma:** quadrado de cantos arredondados (raio 16/64) amarelo `#F2C230`, f em tinta `#1E1A10` com travessa e curva de traço 7, linha de traço 3,5. Três traços e um quadrado.
- **2 cores** (amarelo e tinta), sem gradiente, sem sombra. A primeira versão (C) tinha 3 cores e foi descartada por quebrar o limite do padrão.
- **Fundo claro e escuro:** o quadrado amarelo sustenta o símbolo nos dois (medido: amarelo sobre preto 13,3:1; sobre o papel o quadrado é uma forma sólida, não texto). Versão monocromática: tinta, ou branco sobre escuro.
- **Teste:** no `teste-tamanhos.png`, o C2 mantém f e linha em 16 px e em preto e branco. Hipótese `[GUESS]`: a linha de assinatura (traço de 3,5) é o detalhe mais fino e o primeiro a borrar em 16 px; se o teste do favicon real na Etapa C mostrar isso, o favicon usa o símbolo sem a linha.
- **Risco assumido:** "f em quadrado" é um formato comum de ícone de app. O que distingue é a linha de assinatura e o amarelo; não afirmo que seja único.
- **Versão com nome:** símbolo + "firma" em minúsculas, Hanken Grotesk 800, tracking −0,025 em. Respiro: metade da largura do símbolo em volta.
- **Entregáveis (Etapa C, em `design/logo/`):** SVG do símbolo, versão com nome, claro, escuro, monocromática, favicon, ícones PWA 192/512 e maskable, OG 1280×640. Usadas no app, na landing, no PDF e no README.

## Cor

**Amarelo-sinal** (marca-texto). Motivo: a proposta é um documento que se **marca** (aceito, visto); o amarelo é a cor do marca-texto e, no PDF, o destaque do valor. É distinto de tudo do portfólio:

| Projeto | Cor de marca |
|---|---|
| AestheticFlow | rosa `#ED5EA5` / azul |
| Site do Edson | verde `#0b6b4f` |
| Agenda do salão (tentativa de 2026-12-03) | argila `#E8825A` |
| Tentativa antiga de proposta | cobre `#b87333` + carvão |
| **Firma** | **amarelo `#F2C230` + tinta `#1E1A10`** |

Gramática igual à do AestheticFlow: claro tingido pela marca, cartão branco, escuro AMOLED, `primary` para fundos e botões, `primary-text` para a marca como texto.

### Tokens e contrastes (medidos em script nesta sessão, WCAG)

| Token | Claro | Escuro |
|---|---|---|
| background | `#FBF9F2` | `#000000` |
| foreground | `#1E1A10` | `#FAFAFA` |
| card | `#FFFFFF` | `#0A0A0A` |
| muted-foreground | `#6B6450` | `#A3A3A3` |
| border | `#E8E2D0` | `#1F1F1F` |
| primary | `#F2C230` | `#F5C93A` |
| primary-foreground | `#231B00` | `#231B00` |
| primary-text | `#6F5200` | `#F5C93A` |
| ring (foco) | `#6F5200` | `#F5C93A` |
| success / warning / destructive / info | `#0A7F55` / `#B4470C` / `#C81E1E` / `#0369A1` | `#36D399` / `#FB923C` / `#F87171` / `#38BDF8` |

| Par | Razão |
|---|---|
| texto sobre fundo (claro) | 16,47:1 |
| texto de apoio sobre fundo / cartão (claro) | 5,59 / 5,89:1 |
| `primary-text` sobre fundo / cartão (claro) | 6,91 / 7,28:1 |
| `primary-foreground` sobre `primary` (claro / escuro) | 10,21 / 10,83:1 |
| status sobre cartão branco (claro) | 5,02 a 5,93:1 |
| texto sobre preto (escuro) | 20,12:1 |
| `primary` sobre preto (escuro) | 13,30:1 |
| status sobre cartão (escuro) | 7,16 a 10,31:1 |

**Armadilha medida:** `primary` (`#F2C230`) sobre o fundo claro dá **1,59:1**. Passa como fundo de botão (texto escuro dentro, 10,21:1), mas **não** serve como borda de campo nem anel de foco (precisa de 3:1). Regras:
- foco e contorno de controle usam `ring`/`primary-text` (6,91:1), nunca `primary`;
- amarelo nunca é cor de texto sobre claro;
- status sempre com texto, nunca só cor. `warning` é laranja-queimado (`#B4470C`), não amarelo, para não se confundir com a marca. **O primeiro rascunho do Stitch errou nisso** (selos "Vista" e "Enviada" em tons de amarelo).

Fixadas e **verificadas por teste no CI** na Etapa C.

## Tipografia

**Hanken Grotesk** (Google Fonts, licença OFL), **uma família só**, pesos 400, 600, 700, 800 (estáticos, WOFF2 no próprio app; sem pedido a terceiros).

Por que esta e não outra, com evidência medida (fontkit sobre os arquivos estáticos do `@fontsource`):
- O PDF é gerado pelo `@react-pdf/renderer`, que não aceita fonte variável (docs oficiais) e para o qual **não encontrei** suporte a `font-feature-settings`/`tnum` na documentação (não testei; hipótese `[LIKELY]`). Por prudência, coluna de valores precisa de algarismos de largura igual **por padrão**.
- Das 12 famílias testadas, só **Hanken Grotesk** e **Familjen Grotesk** têm algarismos de largura uniforme sem recurso OpenType. Familjen não está no catálogo do Stitch nem tem pesos 800/900 (tem 400 a 700); Hanken tem 100 a 900.
- Outfit (AestheticFlow) e Figtree (tentativa do salão) ficam de fora: já em uso no portfólio, e Figtree não tem algarismos uniformes por padrão.
- Fica registrado: no Stitch, o rascunho usa Hanken porque ela está no catálogo do gerador.

Escala (igual à gramática do padrão): títulos 700 a 800 com tracking −0,025 em; corpo 14 px/400; legenda 12 px; rótulo 12 px/700 em escrita normal. **Sem caixa alta com letra espaçada** (o primeiro rascunho do Stitch usou em "PROPOSTA COMERCIAL" e "CLIENTE"; sai).

## Forma, sombra e movimento
Raios 6 / 12 / 16 / 24 / 32 / 40; barra inferior flutuante em pílula no celular e barra lateral no computador; vidro fosco só na barra e no cartão de destaque; sombras largas e suaves; ícones Lucide, traço 2, em caixa tingida a 10 a 15%; janela grande é bottom sheet de 85% com cantos de 40 px; aviso no topo, um por vez. Movimento de 120 a 240 ms, sem bounce, `prefers-reduced-motion` respeitado.

Menu por intenção:

| Grupo | Itens |
|---|---|
| Meu dia | Hoje, Propostas, Clientes |
| Reaproveitar | Catálogo, Modelos, Resultados |
| Conta | Conta e dados |

## PDF: duas paletas no máximo

| Paleta | Uso | Cores |
|---|---|---|
| **Papel** (padrão) | Miolo e capa clara | fundo `#FBF9F2`, texto `#1E1A10`, filete `#E8E2D0`, destaque `#6F5200` para texto e amarelo só como fundo de selo |
| **Tinta** | Capa escura de página cheia, miolo em papel | fundo `#1E1A10`, texto `#FBF9F2`, valor em `#F2C230` |

Tipografia do PDF igual à do app. A capa mostra título do projeto, cliente, total, prazo e validade; o miolo, escopo, tabela, totais, condições e o aviso "Aceite simples, não é assinatura digital".

## Landing: seções escolhidas do repertório

| Seção do repertório | Decisão |
|---|---|
| Cabeçalho enxuto | **Sim** |
| Hero com promessa concreta | **Sim** ("A proposta de quem cobra por projeto, do envio ao aceite.") |
| Capítulos da jornada (verbo com ponto) | **Sim**: Escreve. Envia. Acompanha. Fecha. Reaproveita. |
| Faixa de funcionalidades em movimento | **Não.** Marquee infinito é slop pela regra do Edson (2026-12-02) |
| Para quem recebe (o outro lado) | **Sim**: abrir, escolher e aceitar, 3 capturas do link público |
| Por dentro (galeria de 6 telas) | **Sim**, curta |
| Em qualquer tela | Fundida na galeria (computador e celular juntos) |
| Para a sua área (nichos) | **Não.** A pessoa é uma só; nicho seria enchimento |
| Experimente (demo interativa) | **Sim**: criar uma proposta de exemplo sem cadastro, com aviso "nada é enviado" |
| Prova (depoimentos) | **Não.** Não há depoimento real; nada inventado |
| FAQ de objeções reais | **Sim** |
| CTA final e rodapé | **Sim**, com link para edsondev.com.br |

Prints **reais** do produto rodando, em moldura própria. **O Stitch gerou uma foto de notebook com um print falso em inglês: descartado.**

## Stitch: o que aconteceu, com erros exatos

- O servidor `stitch` está conectado; na primeira busca ele não tinha carregado (as ferramentas só apareceram depois da sua correção).
- Projeto criado: `projects/4759343047216227276`. Design system `assets/4635026648363494742` (criado quando o nome de trabalho ainda era "Fechou"; Hanken Grotesk, `customColor #F2C230`). Os prints do Stitch mostram "fechou" no logotipo por isso.
- `generate_screen_from_text` com o modelo padrão devolveu `The operation timed out.` duas vezes (lista de propostas e editor). **A lista de propostas foi gerada mesmo assim** e a recuperei pela miniatura do projeto (`get_project` + `download_file`).
- `list_screens` devolve `{}` o tempo todo, **mesmo com telas existentes**. Não consegui enumerar telas por esse caminho.
- Com `modelId: GEMINI_3_5_FLASH_LITE` o retorno chegou dentro do prazo para a página pública mobile, PDF PT, PDF EN, catálogo e landing (topo).
- **Editor:** três tentativas, duas com resposta só em texto (sem tela) e uma com `The operation timed out.`. Caí para HTML estático nos tokens (`docs/rascunhos/editor.html`, print `editor-1440.png`), como o brief permite.
- O Stitch converteu a cor de marca `#F2C230` em `primary: #755b00` (mostarda escura) no design system dele. Em algumas telas os botões saíram mostarda escura em vez de amarelo. Rascunho, não produto: nos tokens do projeto o botão principal é `#F2C230`.
