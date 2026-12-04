import type { Locale } from "./types";

type Copy = {
  kicker: string; title1: string; title2: string; lead: string; cta: string; ctaSecondary: string; note: string; open: string;
  heroCover: string; heroScope: string; heroCaption: string;
  navDoc: string;
  how: string; howLead: string; flow: { s: "rascunho" | "enviada" | "vista" | "aceita"; p: string }[];
  steps: { h: string; p: string; alt: string }[];
  docTitle: string; docLead: string; notes: { h: string; p: string; alt: string; f: "cover" | "2" | "3" | "4"; x: number; y: number; w: number; hh: number }[];
  forTitle: string; forP: string[];
  notTitle: string; notItems: string[];
  faqTitle: string; faq: { q: string; a: string }[];
  finalTitle: string; finalP: string; made: string; imgNote: string;
};

export const landing: Record<Locale, Copy> = {
  "pt-BR": {
    kicker: "Proposta comercial, do rascunho ao aceite",
    title1: "Proposta que parece trabalho de estúdio grande.",
    title2: "E você sabe quando o cliente abriu.",
    lead: "Você escreve em blocos limpos. O Brio calcula, monta o PDF em A4 e manda um link. O cliente lê, comenta e aceita sem criar conta.",
    cta: "Criar minha primeira proposta", ctaSecondary: "Ver o ciclo", note: "Sem cartão. Seus dados saem quando você quiser.", open: "Abrir o Brio",
    heroCover: "Capa em tinta: título, cliente, total e validade.", heroScope: "Itens por fase, desconto e total, já calculados.", heroCaption: "O PDF que o Brio gera, com dados de exemplo.",
    navDoc: "O documento",
    how: "Do rascunho ao aceite", howLead: "Cada proposta passa por estes estados, e cada mudança fica no histórico com data e hora.",
    flow: [
      { s: "rascunho", p: "Você escreve com modelo e catálogo. O total é calculado." },
      { s: "enviada", p: "O cliente recebe um link. A versão enviada trava." },
      { s: "vista", p: "Você é avisado quando ele abre." },
      { s: "aceita", p: "Aceite com nome, documento e código por e-mail." },
    ],
    steps: [
      { h: "Escreve em blocos limpos.", p: "Parta de um modelo, escolha o cliente, puxe itens do catálogo. Desconto, imposto e parcelas se calculam sozinhos, e o PDF ao lado é o mesmo que o cliente recebe, em português ou inglês.", alt: "Editor do Brio: dados do cliente, título e escopo em seções recolhíveis" },
      { h: "Envia um link.", p: "Copie o link e mande por WhatsApp ou e-mail. A versão enviada trava: mudar algo abre a versão 2, e o link antigo avisa o cliente.", alt: "Página da proposta no celular, com título, total, validade e o botão para assinar" },
      { h: "Sabe quando abriu e quando aceitou.", p: "A tela Hoje lista a atividade recente com data e hora e destaca o que pede atenção, como proposta vista há dias sem resposta. O aceite guarda nome, documento, data, hora e a identificação (hash) do documento.", alt: "Atividade recente no Brio: propostas vistas, aceitas e recusadas, cada uma com data e hora" },
    ],
    docTitle: "Anatomia de uma proposta", docLead: "Quatro trechos do PDF real, ampliados. É isso que o seu cliente recebe.",
    notes: [
      { h: "Capa", p: "Título, cliente e emissor. No rodapé, o total, a validade e o número com a versão.", alt: "Capa do PDF: título Redesenho do site institucional, para Marina Duarte, com total, validade e número da proposta", f: "cover", x: 0, y: 0, w: 560, hh: 792 },
      { h: "Cronograma", p: "Etapas, prazos e o que entra em cada uma.", alt: "Trecho do PDF com o cronograma: descoberta, design, desenvolvimento e publicação, com prazos", f: "3", x: 40, y: 48, w: 480, hh: 160 },
      { h: "Investimento", p: "Itens agrupados por fase, com quantidade, valor unitário, desconto e total. As parcelas vêm em seguida.", alt: "Trecho do PDF com a tabela de investimento por fase, subtotal, desconto de 5% e total de R$ 7.600,00", f: "3", x: 40, y: 222, w: 480, hh: 290 },
      { h: "Registro de assinaturas", p: "Mostra quem assina, a contratada e o contratante, e se já assinou. O aceite pelo link preenche o registro.", alt: "Trecho do PDF com o registro de assinaturas da contratada e do contratante", f: "4", x: 40, y: 590, w: 480, hh: 125 },
    ],
    forTitle: "Para quem cobra por projeto",
    forP: ["Designer, desenvolvedora, fotógrafo, redator, consultor: quem fecha de 2 a 6 projetos por mês e hoje monta a proposta em um documento solto, exporta o PDF e fica sem saber se abriram.", "O Brio guarda o histórico de cada proposta, lembra o que vence e deixa o preço de cada item num só lugar."],
    notTitle: "O que o Brio não faz, de propósito",
    notItems: ["Assinatura com certificado digital (ICP-Brasil). A assinatura é eletrônica avançada (com anexo opcional de PDF assinado no gov.br).", "Pix, cartão de crédito ou emissão de nota fiscal (cobrança por boleto das parcelas está incluída).", "Disparo de e-mail em massa.", "IA obrigatória: o rascunho por IA é opcional e o sistema funciona inteiro sem ela."],
    faqTitle: "Perguntas",
    faq: [
      { q: "O cliente precisa criar conta?", a: "Não. Ele abre o link, lê, comenta, aceita ou recusa. O link tem validade e você pode revogá-lo." },
      { q: "A assinatura tem validade jurídica?", a: "O cliente assina com nome, CPF ou CNPJ e um código enviado ao e-mail dele; o sistema guarda data, hora, IP e a impressão digital (hash) do documento, com selo verificável. É assinatura eletrônica avançada (Lei 14.063/2020) e vale entre as partes que concordam com esse método, como diz a cláusula da proposta. Não usa certificado ICP-Brasil: onde a lei ou o contrato exigir, use um. Revise as cláusulas com um advogado." },
      { q: "Posso tirar meus dados daqui?", a: "Sim. Exporta tudo em JSON, as propostas em CSV, baixa o banco e apaga a conta quando quiser." },
      { q: "Funciona no celular?", a: "Sim, e instala como aplicativo. Conferir status e responder um cliente é pensado para o celular; escrever a proposta rende mais no notebook." },
      { q: "Tem plano pago?", a: "Esta versão é de uso próprio e de demonstração: não há cobrança nem planos." },
    ],
    finalTitle: "Sua próxima proposta, pronta em minutos.", finalP: "Crie a conta, escolha o modelo Projeto de site e envie o primeiro link.", made: "Feito por Edson Cantuaria", imgNote: "PDF e telas do próprio Brio, com dados de exemplo.",
  },
  en: {
    kicker: "Commercial proposals, from draft to accepted",
    title1: "A proposal that looks like big-studio work.",
    title2: "And you know when the client opened it.",
    lead: "You write in clean blocks. Brio does the math, builds the A4 PDF and sends a link. The client reads, comments and accepts with no account.",
    cta: "Create my first proposal", ctaSecondary: "See the life cycle", note: "No card. Your data leaves whenever you want.", open: "Open Brio",
    heroCover: "Ink cover: title, client, total and validity.", heroScope: "Items by phase, discount and total, already calculated.", heroCaption: "The PDF Brio generates, with sample data.",
    navDoc: "The document",
    how: "From draft to accepted", howLead: "Every proposal moves through these states, and each change lands in the history with date and time.",
    flow: [
      { s: "rascunho", p: "You write from a template and catalog. The total is calculated." },
      { s: "enviada", p: "The client gets a link. The sent version locks." },
      { s: "vista", p: "You are notified when they open it." },
      { s: "aceita", p: "Acceptance with name, tax ID and an emailed code." },
    ],
    steps: [
      { h: "Write in clean blocks.", p: "Start from a template, pick the client, pull items from the catalog. Discount, tax and installments are calculated for you, and the PDF beside the form is the one your client gets, in English or Portuguese.", alt: "Brio editor: client, title and scope in collapsible sections" },
      { h: "Send a link.", p: "Copy the link and send it by WhatsApp or email. The sent version locks: changing anything opens version 2, and the old link tells the client.", alt: "Proposal page on a phone, with title, total, validity and the button to sign" },
      { h: "Know when it was opened and when it was accepted.", p: "The Today screen lists recent activity with date and time and flags what needs attention, like a proposal viewed days ago with no answer. The acceptance stores name, tax ID, date, time and the document fingerprint (hash).", alt: "Recent activity in Brio: proposals viewed, accepted and declined, each with date and time" },
    ],
    docTitle: "Anatomy of a proposal", docLead: "Four pieces of the real PDF, enlarged. This is what your client receives.",
    notes: [
      { h: "Cover", p: "Title, client and issuer. At the bottom, the total, the validity and the number with the version.", alt: "PDF cover: title, prepared for the client, with total, validity and proposal number", f: "cover", x: 0, y: 0, w: 560, hh: 792 },
      { h: "Schedule", p: "Phases, durations and what goes into each one.", alt: "PDF excerpt with the schedule: phases and durations", f: "2", x: 40, y: 620, w: 480, hh: 112 },
      { h: "Investment", p: "Items grouped by phase, with quantity, unit price, discount and total. Installments follow.", alt: "PDF excerpt with the investment table by phase, subtotal, discount and total", f: "3", x: 40, y: 98, w: 480, hh: 310 },
      { h: "Signature record", p: "Shows who signs, the issuer and the client, and whether they already did. Accepting through the link fills in the record.", alt: "PDF excerpt with the signature record for the issuer and the client", f: "4", x: 40, y: 375, w: 480, hh: 118 },
    ],
    forTitle: "For people who bill by the project",
    forP: ["Designers, developers, photographers, writers, consultants: people who close 2 to 6 projects a month and still build proposals in a loose document, export a PDF and never know if it was opened.", "Brio keeps each proposal's history, reminds you what expires and keeps every item's price in one place."],
    notTitle: "What Brio does not do, on purpose",
    notItems: ["Certificate-based (ICP-Brasil) signatures. The signature is an advanced electronic one (with optional gov.br signed PDF attachment).", "Pix, credit cards or tax invoicing (boleto billing for installments is built in).", "Bulk email sending.", "Mandatory AI: the AI draft is optional and the product works fully without it."],
    faqTitle: "Questions",
    faq: [
      { q: "Does the client need an account?", a: "No. They open the link, read, comment, accept or decline. The link expires and you can revoke it." },
      { q: "Is the signature legally valid?", a: "The client signs with name, tax ID (CPF or CNPJ) and a code emailed to them; the system stores date, time, IP and the document fingerprint (hash) with a verifiable seal. It is an advanced electronic signature under Brazilian Law 14.063/2020 and holds between parties who agree to the method, as the proposal clause states. It does not use an ICP-Brasil certificate: use one where the law or contract requires it. Have a lawyer review the clauses." },
      { q: "Can I take my data out?", a: "Yes. Export everything as JSON, proposals as CSV, download the database and delete the account whenever you like." },
      { q: "Does it work on a phone?", a: "Yes, and it installs as an app. Checking status and answering a client is built for the phone; writing the proposal is easier on a laptop." },
      { q: "Is there a paid plan?", a: "This version is for personal use and demonstration: no billing and no plans." },
    ],
    finalTitle: "Your next proposal, ready in minutes.", finalP: "Create an account, pick the Website project template and send your first link.", made: "Made by Edson Cantuaria", imgNote: "Screenshots of Brio itself, with sample data.",
  },
};
