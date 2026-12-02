import type { Locale } from "./i18n";
import type { Proposal } from "./proposal";

/** Data fixa de propósito: o exemplo é determinístico (testes e capturas); o formulário tem o botão "Hoje". */
export const EXAMPLE_DATE = "2026-12-02";

/** Proposta fictícia. Nenhum nome, e-mail ou valor aqui é de cliente real. */
export function exampleProposal(locale: Locale): Proposal {
  if (locale === "en") {
    return {
      number: "2026-014",
      issuedOn: EXAMPLE_DATE,
      validDays: 15,
      palette: "paper",
      currency: "USD",
      issuer: {
        name: "Prumo Studio",
        email: "hello@example.com",
        phone: "+1 555 0100",
        taxId: "",
      },
      client: { name: "Horizonte Atelier", contact: "Marina Duarte", email: "marina@example.com" },
      title: "Website and digital menu",
      intro:
        "A four-page website for the atelier, with a digital menu the team can update without a developer. A customer finds the menu, the address and the hours in two taps on a phone.",
      items: [
        { description: "Discovery and content outline", details: "One workshop and a sitemap approved before design", quantity: 1, unitPrice: 600 },
        { description: "Visual identity applied to the web", details: "Type, colour and logo lockup; no new logo", quantity: 1, unitPrice: 900 },
        { description: "Four-page website", details: "Home, about, menu and contact; responsive", quantity: 4, unitPrice: 450 },
        { description: "Editable digital menu", details: "Spreadsheet-backed; the team edits prices and dishes", quantity: 1, unitPrice: 750 },
        { description: "Hosting setup and launch", details: "Domain, email forwarding and analytics without cookies", quantity: 1, unitPrice: 300 },
      ],
      deadline: "Six weeks from the down payment, with one round of revisions per milestone.",
      downPaymentPercent: 40,
      terms: [
        "Down payment of 40% starts the work; the balance is due on delivery.",
        "The client provides texts and photos by the end of week two.",
        "Source files and domain ownership are handed over after the final payment.",
      ],
    };
  }
  return {
    number: "2026-014",
    issuedOn: EXAMPLE_DATE,
    validDays: 15,
    palette: "paper",
    currency: "BRL",
    issuer: {
      name: "Estúdio Prumo",
      email: "contato@exemplo.com.br",
      phone: "+55 11 5550-0100",
      taxId: "",
    },
    client: { name: "Ateliê Horizonte", contact: "Marina Duarte", email: "marina@exemplo.com.br" },
    title: "Site e cardápio digital",
    intro:
      "Um site de quatro páginas para o ateliê, com um cardápio digital que a equipe atualiza sem depender de desenvolvedor. Quem chega pelo celular encontra cardápio, endereço e horário em dois toques.",
    items: [
      { description: "Descoberta e estrutura de conteúdo", details: "Uma oficina e o mapa do site aprovado antes do design", quantity: 1, unitPrice: 2400 },
      { description: "Identidade visual aplicada à web", details: "Tipografia, cor e assinatura do logo; sem logo novo", quantity: 1, unitPrice: 3600 },
      { description: "Site de quatro páginas", details: "Início, sobre, cardápio e contato; responsivo", quantity: 4, unitPrice: 1800 },
      { description: "Cardápio digital editável", details: "Baseado em planilha; a equipe edita preços e pratos", quantity: 1, unitPrice: 3000 },
      { description: "Hospedagem e publicação", details: "Domínio, redirecionamento de e-mail e métricas sem cookies", quantity: 1, unitPrice: 1200 },
    ],
    deadline: "Seis semanas a partir da entrada, com uma rodada de ajustes por etapa.",
    downPaymentPercent: 40,
    terms: [
      "A entrada de 40% inicia o trabalho; o saldo vence na entrega.",
      "O cliente envia textos e fotos até o fim da segunda semana.",
      "Arquivos-fonte e a titularidade do domínio são entregues após o pagamento final.",
    ],
  };
}

/** Modelo vazio para o botão "Limpar tudo". */
export function blankProposal(locale: Locale): Proposal {
  const base = exampleProposal(locale);
  return {
    ...base,
    number: "",
    issuer: { name: "", email: "", phone: "", taxId: "" },
    client: { name: "", contact: "", email: "" },
    title: "",
    intro: "",
    items: [{ description: "", details: "", quantity: 1, unitPrice: 0 }],
    deadline: "",
    downPaymentPercent: 0,
    terms: [],
  };
}
