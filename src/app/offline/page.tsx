import { getLocale } from "@/lib/locale";
import { tr } from "@/lib/i18n";
import { Mark } from "@/components/Logo";

export const metadata = { title: "Offline" };

export default async function Offline() {
  const t = tr(await getLocale());
  return (
    <main id="main" className="center">
      <div className="narrow" style={{ textAlign: "center", justifyItems: "center" }}>
        <Mark size={48} />
        <h1>{t.offline}</h1>
      </div>
    </main>
  );
}
