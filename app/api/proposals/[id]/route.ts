import { intParam, readJson, route } from "@/lib/server/http";
import { deleteDraft, getRow, listVersions, loadVersion, saveProposal, setFollowUp, timeline, viewSummaries } from "@/lib/server/proposals";
import { getAcceptance, sectionTotals, verifyAcceptance } from "@/lib/server/public";

export const runtime = "nodejs";
type P = { id: string };

export const GET = route<P>({}, ({ user, params }) => {
  const id = intParam(params.id);
  const row = getRow(user, id);
  return {
    proposal: row,
    content: loadVersion(id, row.current_version),
    versions: listVersions(id),
    views: viewSummaries(id),
    sections: sectionTotals(id),
    decision: getAcceptance(id) ?? null,
    verification: verifyAcceptance(id),
    timeline: timeline(user, id),
  };
});

export const PUT = route<P>({}, async ({ req, user, params }) => {
  const b = await readJson(req);
  return saveProposal(user, intParam(params.id), { content: b.content, note: typeof b.note === "string" ? b.note : undefined, priceTableId: b.priceTableId === undefined ? undefined : b.priceTableId ? Number(b.priceTableId) : null });
});

export const PATCH = route<P>({}, async ({ req, user, params }) => setFollowUp(user, intParam(params.id), (await readJson(req)).followUp === true));
export const DELETE = route<P>({}, ({ user, params }) => deleteDraft(user, intParam(params.id)));
