import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProposal } from "@/components/PublicProposal";
import { getPublic } from "@/lib/server/public";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Proposta comercial", robots: { index: false, follow: false } };

export default async function PublicPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = getPublic(token);
  if (!p) notFound();
  return <PublicProposal token={token} content={p.content} status={p.status} validUntil={p.validUntil} decision={p.decision} />;
}
