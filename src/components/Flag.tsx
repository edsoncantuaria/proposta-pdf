import type { Locale } from "@/lib/types";

/** Bandeiras vetoriais limpas (SVG, sem emoji) para o seletor de idioma. */
export function Flag({ locale, size = 20 }: { locale: Locale; size?: number }) {
  const h = Math.round((size * 14) / 20);
  if (locale === "pt-BR") {
    return (
      <svg width={size} height={h} viewBox="0 0 20 14" aria-hidden="true" style={{ borderRadius: 3, display: "block", flexShrink: 0 }}>
        <rect width="20" height="14" fill="#009B3A" />
        <polygon points="10,1.5 18.2,7 10,12.5 1.8,7" fill="#FFDF00" />
        <circle cx="10" cy="7" r="3.2" fill="#002776" />
        <path d="M7.1 6.7c1.8-.8 4.2-.6 5.9.5" stroke="#FFFFFF" strokeWidth="0.7" fill="none" />
      </svg>
    );
  }
  return (
    <svg width={size} height={h} viewBox="0 0 20 14" aria-hidden="true" style={{ borderRadius: 3, display: "block", flexShrink: 0 }}>
      <rect width="20" height="14" fill="#FFFFFF" />
      <rect y="0" width="20" height="1.1" fill="#B22234" />
      <rect y="2.2" width="20" height="1.1" fill="#B22234" />
      <rect y="4.4" width="20" height="1.1" fill="#B22234" />
      <rect y="6.6" width="20" height="1.1" fill="#B22234" />
      <rect y="8.8" width="20" height="1.1" fill="#B22234" />
      <rect y="11" width="20" height="1.1" fill="#B22234" />
      <rect y="13" width="20" height="1" fill="#B22234" />
      <rect width="8.6" height="7.7" fill="#3C3B6E" />
      <g fill="#FFFFFF">
        <circle cx="1.8" cy="1.6" r="0.45" /><circle cx="4.3" cy="1.6" r="0.45" /><circle cx="6.8" cy="1.6" r="0.45" />
        <circle cx="3" cy="3.1" r="0.45" /><circle cx="5.6" cy="3.1" r="0.45" />
        <circle cx="1.8" cy="4.6" r="0.45" /><circle cx="4.3" cy="4.6" r="0.45" /><circle cx="6.8" cy="4.6" r="0.45" />
        <circle cx="3" cy="6.1" r="0.45" /><circle cx="5.6" cy="6.1" r="0.45" />
      </g>
    </svg>
  );
}
