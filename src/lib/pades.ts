import { X509Certificate, createHash, verify } from "node:crypto";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Leitura de assinaturas PAdES (PDF assinado, como o gov.br ou qualquer certificado ICP-Brasil gera).
// Confere: o resumo (hash) do PDF bate com o que está dentro da assinatura e a assinatura bate com a chave do
// certificado embutido. NÃO valida a cadeia de confiança nem a revogação: isso é o validador oficial do ITI.

export type PdfSignature = {
  signer: string; issuer: string; validFrom: string; validTo: string;
  subFilter: string; signedAt: string | null;
  digestOk: boolean; signatureOk: boolean; coversWholeFile: boolean;
};

type Node = { tag: number; start: number; body: number; end: number };
function read(b: Buffer, off: number): Node {
  if (off + 2 > b.length) throw new Error("der");
  const tag = b[off];
  let len = b[off + 1];
  let body = off + 2;
  if (len & 0x80) {
    const n = len & 0x7f;
    if (n === 0 || n > 4 || body + n > b.length) throw new Error("der");
    len = 0;
    for (let i = 0; i < n; i++) len = len * 256 + b[body + i];
    body += n;
  }
  if (body + len > b.length) throw new Error("der");
  return { tag, start: off, body, end: body + len };
}
const children = (b: Buffer, n: Node): Node[] => { const out: Node[] = []; for (let o = n.body; o < n.end;) { const c = read(b, o); out.push(c); o = c.end; } return out; };
function oid(b: Buffer, n: Node): string {
  const bytes = b.subarray(n.body, n.end);
  const parts: number[] = [Math.floor(bytes[0] / 40), bytes[0] % 40];
  let v = 0;
  for (let i = 1; i < bytes.length; i++) { v = v * 128 + (bytes[i] & 0x7f); if (!(bytes[i] & 0x80)) { parts.push(v); v = 0; } }
  return parts.join(".");
}
const DIGESTS: Record<string, string> = { "1.3.14.3.2.26": "sha1", "2.16.840.1.101.3.4.2.1": "sha256", "2.16.840.1.101.3.4.2.2": "sha384", "2.16.840.1.101.3.4.2.3": "sha512" };
const OID_MESSAGE_DIGEST = "1.2.840.113549.1.9.4";

const cn = (dn: string): string => (dn.split("\n").find((l) => l.startsWith("CN=")) ?? dn.split("\n")[0] ?? "").replace(/^CN=/, "");

function checkCms(der: Buffer, signedContent: Buffer): { signer: string; issuer: string; validFrom: string; validTo: string; digestOk: boolean; signatureOk: boolean } {
  const empty = { signer: "", issuer: "", validFrom: "", validTo: "", digestOk: false, signatureOk: false };
  try {
    const ci = read(der, 0);
    const [, wrap] = children(der, ci);
    const sd = children(der, children(der, wrap)[0]); // SignedData
    const certsNode = sd.find((n) => n.tag === 0xa0);
    const siSet = sd[sd.length - 1];
    const si = children(der, children(der, siSet)[0]); // primeiro SignerInfo
    const digestName = DIGESTS[oid(der, children(der, si[2])[0])];
    const attrs = si.find((n) => n.tag === 0xa0);
    if (!digestName || !attrs) return empty;
    const sigIdx = si.indexOf(attrs) + 2; // depois de signedAttrs vêm signatureAlgorithm e signature
    const sig = der.subarray(si[sigIdx].body, si[sigIdx].end);

    let md: Buffer | null = null;
    for (const a of children(der, attrs)) {
      const [o, vals] = children(der, a);
      if (oid(der, o) === OID_MESSAGE_DIGEST) { const v = children(der, vals)[0]; md = der.subarray(v.body, v.end); }
    }
    const digestOk = !!md && createHash(digestName).update(signedContent).digest().equals(md);

    const signed = Buffer.from(der.subarray(attrs.start, attrs.end));
    signed[0] = 0x31; // os atributos assinados são codificados como SET, não [0]
    const certs = certsNode ? children(der, certsNode).map((c) => { try { return new X509Certificate(der.subarray(c.start, c.end)); } catch { return null; } }).filter((c): c is X509Certificate => !!c) : [];
    for (const c of certs) {
      let ok = false;
      try { ok = verify(digestName, signed, c.publicKey, sig); } catch { ok = false; }
      if (ok) return { signer: cn(c.subject), issuer: cn(c.issuer), validFrom: new Date(c.validFrom).toISOString(), validTo: new Date(c.validTo).toISOString(), digestOk, signatureOk: true };
    }
    const first = certs[0];
    return { ...empty, signer: first ? cn(first.subject) : "", issuer: first ? cn(first.issuer) : "", digestOk };
  } catch {
    return empty;
  }
}

function pdfDate(s: string): string | null {
  const m = /D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(Z|[+-]\d{2}'?\d{2}'?)?/.exec(s);
  if (!m) return null;
  const off = !m[7] || m[7] === "Z" ? "Z" : `${m[7].slice(0, 3)}:${m[7].replace(/'/g, "").slice(3, 5)}`;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${off}`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function readPdfSignatures(buf: Buffer): PdfSignature[] {
  const text = buf.toString("latin1");
  const out: PdfSignature[] = [];
  const re = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const [a, b, c, d] = m.slice(1).map(Number);
    if (a !== 0 || b > c || c + d > buf.length || buf[b] !== 0x3c || buf[c - 1] !== 0x3e) continue;
    const hex = buf.subarray(b + 1, c - 1).toString("latin1").replace(/\s+/g, "");
    if (!/^[0-9a-fA-F]+$/.test(hex)) continue;
    const win = text.slice(Math.max(0, m.index - 2500), Math.min(text.length, c + 2500));
    const near = (re2: RegExp) => { let best: RegExpExecArray | null = null; const g = new RegExp(re2.source, "g"); for (let x = g.exec(win); x; x = g.exec(win)) if (!best || Math.abs(x.index - (m.index - Math.max(0, m.index - 2500))) < Math.abs(best.index - (m.index - Math.max(0, m.index - 2500)))) best = x; return best; };
    const content = Buffer.concat([buf.subarray(a, a + b), buf.subarray(c, c + d)]);
    const cms = checkCms(Buffer.from(hex, "hex"), content);
    out.push({ ...cms, subFilter: near(/\/SubFilter\s*\/([A-Za-z0-9._]+)/)?.[1] ?? "", signedAt: pdfDate(near(/\/M\s*\((D:[^)]*)\)/)?.[1] ?? ""), coversWholeFile: c + d === buf.length });
  }
  return out;
}

/** Texto de todas as páginas, sem espaços, para achar o hash impresso no PDF. */
export async function pdfTextCompact(buf: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // o build standalone não leva o worker junto do pdf.mjs; usamos a cópia de public/ (copy-assets)
  const worker = resolve(process.cwd(), "public/pdf.worker.min.mjs");
  if (existsSync(worker)) pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(worker).href;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), useSystemFonts: false }).promise;
  let all = "";
  for (let i = 1; i <= doc.numPages; i++) {
    const c = await (await doc.getPage(i)).getTextContent();
    all += c.items.map((it) => ("str" in it ? it.str : "")).join("");
  }
  return all.replace(/\s+/g, "").toLowerCase();
}
