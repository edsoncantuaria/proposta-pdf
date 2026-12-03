import type { Status } from "@/lib/status";
import { statusLabel } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

export function StatusPill({ status, locale }: { status: Status; locale: Locale }) {
  return <span className={`pill pill-${status}`}>{statusLabel(locale, status)}</span>;
}
