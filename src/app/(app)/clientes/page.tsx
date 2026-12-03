import { ClientsManager } from "@/components/ClientsManager";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/http";
import { tr } from "@/lib/i18n";
import { listClients } from "@/lib/service/library";

export async function generateMetadata() {
  return { title: tr((await requireSession()).locale).clientsTitle };
}
export default async function Clients() {
  const s = await requireSession();
  return <ClientsManager clients={listClients(getDb(), s.workspaceId)} locale={s.locale} />;
}
