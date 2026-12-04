import type { Locale } from "./types";

/** Textos das listas paginadas, do relatório, do logo, dos modelos e do assistente de IA. */
const pt = {
  prev: "Anterior", next: "Próxima", of: (a: number, b: number, n: number) => `${a} a ${b} de ${n}`,
  search: "Buscar", clear: "Limpar", noMatch: "Nada encontrado com esse filtro.",
  colItem: "Item", colDescription: "Descrição", colUnit: "Unidade", colPrice: "Preço", colName: "Nome", colCompany: "Empresa", colEmail: "E-mail", colProposals: "Propostas", colStatus: "Status", colTotal: "Total", colUpdated: "Atualizada",
  colClient: "Cliente", colSent: "Enviadas", colAccepted: "Aceitas", colRate: "Taxa", colValue: "Valor aceito", colPeriod: "Período", colOpen: "Em aberto",
  // modelos
  newTemplate: "Novo modelo", templateNew: "Novo modelo", templateName: "Nome do modelo", templateFrom: "Começar de", templateBlank: "Em branco", templateStarter: "Modelo de exemplo (completo)", templateCreate: "Criar e editar",
  templateEdit: "Editar modelo", templateSaved: "Modelo salvo.", templateBack: "Modelos", templateHint: "Um modelo guarda tudo menos o cliente: seções, itens, cláusulas e condições. Ao usar, a proposta nasce preenchida.", templateEdits: "Editar",
  // resultados
  repTitle: "Relatório", repPeriod: "Período", rep30: "30 dias", rep90: "90 dias", rep365: "12 meses", repAll: "Tudo",
  repSent: "Enviadas", repAccepted: "Aceitas", repDeclined: "Recusadas", repExpired: "Vencidas", repOpen: "Em aberto", repOpenValue: "Valor em aberto", repWonValue: "Valor fechado", repLostValue: "Valor perdido",
  repRate: "Taxa de fechamento", repAvgTicket: "Valor médio fechado", repAvgDays: "Dias até a resposta", repViewedRate: "Abertas pelo cliente", repFunnel: "Funil", repByMonth: "Por mês", repByClient: "Por cliente", repTopItems: "Itens mais vendidos",
  repNoData: "Sem propostas enviadas neste período.", repSample: (n: number) => `Amostra: ${n} proposta(s) enviada(s)`, repTooEarly: "Menos de 5 propostas: a taxa ainda não é confiável.", repExport: "Baixar CSV", repPrint: "Imprimir", repItemsAccepted: "em propostas aceitas", repTimes: (n: number) => `${n}x`,
  repLost: "Perdidas (recusadas ou vencidas)", repReasons: "Motivos de recusa", repNoReasons: "Nenhum motivo registrado.",
  // logo
  logoTitle: "Logo da loja", logoHelp: "Aparece na capa do PDF, no link do cliente e no menu. PNG ou JPG, até 1 MB; reduzimos para caber.", logoChoose: "Escolher imagem", logoRemove: "Remover logo", logoSaved: "Logo salvo.", logoRemoved: "Logo removido.", logoInvalid: "Imagem inválida. Use PNG ou JPG de até 1 MB.", logoNone: "Sem logo",
  // IA
  aiTitle: "Criar com IA", aiHint: "Descreva a proposta do jeito que falaria com um colega. A IA monta um rascunho que você revisa e edita.", aiPlaceholder: "Ex.: Site institucional de 5 páginas para uma clínica de fisioterapia em Niterói, com agendamento online e blog. Prazo de 6 semanas. Pagamento 40% na entrada e 60% na entrega.", aiGo: "Gerar rascunho", aiBusy: "Gerando…", aiPrice: "Se você não disser os valores, deixo em branco para você preencher.", aiPrivacy: "O texto digitado é enviado ao provedor de IA configurado. Não envie dados sensíveis do cliente.", aiOff: "A IA não está configurada neste servidor (defina BRIO_AI_KEY).", aiFail: "Não consegui gerar. Tente descrever com mais detalhes ou de novo em instantes.", aiDone: "Rascunho criado. Revise tudo antes de enviar.", aiBadReply: "A IA devolveu algo que não consegui usar. Tente de novo.", aiLimit: "Muitos pedidos seguidos. Aguarde um minuto.",
  extTitle: "Assinatura gov.br / ICP-Brasil", extIntro: "Opcional. Para ter uma assinatura com certificado digital, assine o PDF desta versão fora do Brio e anexe o arquivo aqui.",
  extStep1: "Baixe o PDF desta versão (botão Baixar PDF).", extStep2: "Assine no portal do gov.br ou no Assinador do ITI, com a sua conta gov.br ou certificado ICP-Brasil.", extStep3: "Envie aqui o PDF assinado.",
  extPick: "Escolher PDF assinado", extUploading: "Conferindo…", extReplace: "Trocar arquivo", extRemove: "Remover", extDownload: "Baixar assinado",
  extOk: "Assinatura conferida", extSigner: "Assinante", extIssuer: "Emissor do certificado", extWhen: "Assinado em", extValidity: "Certificado válido de",
  extChecks: "O Brio conferiu que o PDF é desta versão (o código do documento está impresso nele) e que a assinatura não foi alterada. A confiança no certificado (cadeia ICP-Brasil) quem confere é o validador oficial.",
  extValidate: "Validar no ITI", extGov: "Assinar no gov.br", extItiSign: "Assinador do ITI", extStale: "O arquivo anexado vale só para esta versão.",
  currencyLabel: "Moeda",
  // pendências e autenticador
  probTitle: (n: number) => (n === 1 ? "Falta 1 coisa para enviar" : `Faltam ${n} coisas para enviar`), probWarn: "Para conferir", probGo: "Ir ao campo", probOk: "Tudo certo para enviar.",
  secSecurity: "Segurança: autenticador", totpHelp: "Com o autenticador (Google Authenticator, Authy, 1Password etc.), enviar e assinar propostas passa a exigir também um código de 6 dígitos do seu celular.", totpOn: "Autenticador ativo", totpOff: "Desligado",
  totpStart: "Ativar autenticador", totpScan: "Leia o QR code no aplicativo. Se não puder, digite esta chave:", totpCode: "Código de 6 dígitos", totpConfirm: "Confirmar e ativar", totpCancel: "Cancelar",
  totpRecoveryTitle: "Guarde estes códigos de recuperação", totpRecoveryHelp: "Cada um vale uma vez e só aparece agora. Use um se perder o celular.", totpRecoveryCopy: "Copiar códigos", totpRecoveryCopied: "Copiados.", totpRecoveryDone: "Já guardei",
  totpDisable: "Desativar autenticador", totpDisableHelp: "Confirme com a senha e um código do aplicativo (ou de recuperação).", totpPassword: "Sua senha", totpRecoveryLeft: (n: number) => `${n} código(s) de recuperação sobrando`,
  otpLabel: "Código do autenticador", otpHelp: "6 dígitos do aplicativo, ou um código de recuperação.",
  // conta
  secProfile: "Dados da conta", secIssuer: "Dados da contratada", secLogo: "Logo", secLang: "Idioma e aparência", secData: "Dados e backup", secDanger: "Zona de risco", secPass: "Senha",
  // notificações e envio por e-mail
  notifTitle: "Notificações", notifEmpty: "Nenhuma novidade por enquanto.", notifMarkAll: "Marcar todas como lidas", notifUnread: (n: number) => `${n} não lida(s)`,
  sendByEmail: "Enviar por e-mail", emailSentTo: (to: string) => `E-mail enviado para ${to}.`, emailSending: "Enviando e-mail…",
};
type Ui = typeof pt;
const en: Ui = {
  prev: "Previous", next: "Next", of: (a, b, n) => `${a} to ${b} of ${n}`,
  search: "Search", clear: "Clear", noMatch: "Nothing matches this filter.",
  colItem: "Item", colDescription: "Description", colUnit: "Unit", colPrice: "Price", colName: "Name", colCompany: "Company", colEmail: "Email", colProposals: "Proposals", colStatus: "Status", colTotal: "Total", colUpdated: "Updated",
  colClient: "Client", colSent: "Sent", colAccepted: "Accepted", colRate: "Rate", colValue: "Accepted value", colPeriod: "Period", colOpen: "Open",
  newTemplate: "New template", templateNew: "New template", templateName: "Template name", templateFrom: "Start from", templateBlank: "Blank", templateStarter: "Sample template (complete)", templateCreate: "Create and edit",
  templateEdit: "Edit template", templateSaved: "Template saved.", templateBack: "Templates", templateHint: "A template keeps everything but the client: sections, items, clauses and terms. Using it starts a filled-in proposal.", templateEdits: "Edit",
  repTitle: "Report", repPeriod: "Period", rep30: "30 days", rep90: "90 days", rep365: "12 months", repAll: "All time",
  repSent: "Sent", repAccepted: "Accepted", repDeclined: "Declined", repExpired: "Expired", repOpen: "Open", repOpenValue: "Open value", repWonValue: "Won value", repLostValue: "Lost value",
  repRate: "Win rate", repAvgTicket: "Average won value", repAvgDays: "Days to answer", repViewedRate: "Opened by the client", repFunnel: "Funnel", repByMonth: "By month", repByClient: "By client", repTopItems: "Top items",
  repNoData: "No proposals sent in this period.", repSample: (n) => `Sample: ${n} proposal(s) sent`, repTooEarly: "Fewer than 5 proposals: the rate is not reliable yet.", repExport: "Download CSV", repPrint: "Print", repItemsAccepted: "in accepted proposals", repTimes: (n) => `${n}x`,
  repLost: "Lost (declined or expired)", repReasons: "Decline reasons", repNoReasons: "No reasons recorded.",
  logoTitle: "Store logo", logoHelp: "Shown on the PDF cover, the client link and the menu. PNG or JPG, up to 1 MB; we shrink it to fit.", logoChoose: "Choose image", logoRemove: "Remove logo", logoSaved: "Logo saved.", logoRemoved: "Logo removed.", logoInvalid: "Invalid image. Use a PNG or JPG up to 1 MB.", logoNone: "No logo",
  aiTitle: "Create with AI", aiHint: "Describe the proposal the way you would tell a colleague. The AI builds a draft you review and edit.", aiPlaceholder: "E.g.: 5-page website for a physiotherapy clinic, with online booking and a blog. 6-week timeline. 40% upfront, 60% on delivery.", aiGo: "Generate draft", aiBusy: "Generating…", aiPrice: "If you do not give prices, I leave them blank for you to fill in.", aiPrivacy: "The text you type is sent to the configured AI provider. Do not send sensitive client data.", aiOff: "AI is not configured on this server (set BRIO_AI_KEY).", aiFail: "I could not generate it. Try more detail, or again in a moment.", aiDone: "Draft created. Review everything before sending.", aiBadReply: "The AI returned something I could not use. Try again.", aiLimit: "Too many requests in a row. Wait a minute.",
  extTitle: "gov.br / ICP-Brasil signature", extIntro: "Optional. For a signature backed by a digital certificate, sign this version PDF outside Brio and attach the file here.",
  extStep1: "Download this version PDF (Download PDF button).", extStep2: "Sign it at the gov.br portal or the ITI Signer, with your gov.br account or ICP-Brasil certificate.", extStep3: "Upload the signed PDF here.",
  extPick: "Choose signed PDF", extUploading: "Checking…", extReplace: "Replace file", extRemove: "Remove", extDownload: "Download signed",
  extOk: "Signature checked", extSigner: "Signer", extIssuer: "Certificate issuer", extWhen: "Signed at", extValidity: "Certificate valid from",
  extChecks: "Brio checked that the PDF belongs to this version (the document code is printed on it) and that the signature was not altered. Trust in the certificate (ICP-Brasil chain) is checked by the official validator.",
  extValidate: "Validate at ITI", extGov: "Sign at gov.br", extItiSign: "ITI Signer", extStale: "The attached file applies to this version only.",
  currencyLabel: "Currency",
  probTitle: (n: number) => (n === 1 ? "1 thing is missing to send" : `${n} things are missing to send`), probWarn: "To double-check", probGo: "Go to field", probOk: "All set to send.",
  secSecurity: "Security: authenticator", totpHelp: "With an authenticator app (Google Authenticator, Authy, 1Password etc.), sending and signing proposals also requires a 6-digit code from your phone.", totpOn: "Authenticator on", totpOff: "Off",
  totpStart: "Turn on authenticator", totpScan: "Scan the QR code in the app. If you cannot, type this key:", totpCode: "6-digit code", totpConfirm: "Confirm and turn on", totpCancel: "Cancel",
  totpRecoveryTitle: "Save these recovery codes", totpRecoveryHelp: "Each works once and is shown only now. Use one if you lose your phone.", totpRecoveryCopy: "Copy codes", totpRecoveryCopied: "Copied.", totpRecoveryDone: "I saved them",
  totpDisable: "Turn off authenticator", totpDisableHelp: "Confirm with your password and a code from the app (or a recovery code).", totpPassword: "Your password", totpRecoveryLeft: (n: number) => `${n} recovery code(s) left`,
  otpLabel: "Authenticator code", otpHelp: "6 digits from the app, or a recovery code.",
  secProfile: "Account details", secIssuer: "Contractor details", secLogo: "Logo", secLang: "Language and appearance", secData: "Data and backup", secDanger: "Danger zone", secPass: "Password",
  notifTitle: "Notifications", notifEmpty: "No updates yet.", notifMarkAll: "Mark all as read", notifUnread: (n: number) => `${n} unread`,
  sendByEmail: "Send by email", emailSentTo: (to: string) => `Email sent to ${to}.`, emailSending: "Sending email…",
};
export const messagesU = { "pt-BR": pt, en } satisfies Record<Locale, Ui>;
export const tu = (l: Locale): Ui => messagesU[l];
