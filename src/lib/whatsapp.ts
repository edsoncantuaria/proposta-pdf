/** Gera link direto wa.me com o telefone (quando existir) e a mensagem pré-preenchida. */
export function whatsappUrl(phone: string | null | undefined, message: string): string {
  const raw = (phone ?? "").trim();
  const hasPlus = raw.startsWith("+");
  let digits = raw.replace(/\D/g, "");
  // Telefone brasileiro sem DDI (10 ou 11 dígitos, sem "+") ganha 55 automaticamente
  if (!hasPlus && (digits.length === 10 || digits.length === 11)) digits = `55${digits}`;
  const q = encodeURIComponent(message.trim());
  return digits.length >= 10 ? `https://wa.me/${digits}?text=${q}` : `https://wa.me/?text=${q}`;
}
