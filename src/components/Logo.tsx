/** Símbolo do Brio: b geométrico sobre a linha de assinatura. Espelha design/logo/mark.svg. */
export function Mark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect x="4" y="4" width="56" height="56" rx="16" fill="#F2C230" />
      <path d="M25 13v33" fill="none" stroke="#1E1A10" strokeWidth="7" strokeLinecap="round" />
      <circle cx="35.5" cy="36" r="10" fill="none" stroke="#1E1A10" strokeWidth="7" />
      <path d="M15 52h34" fill="none" stroke="#1E1A10" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
