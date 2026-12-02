import { renderToBuffer, type DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";
import { registerFonts } from "./fonts";

/** Renderiza um <Document> do react-pdf em Buffer, com as fontes já registradas. */
export async function renderPdfBuffer(doc: ReactElement<DocumentProps>, fontsDir?: string): Promise<Buffer> {
  registerFonts(fontsDir);
  return renderToBuffer(doc);
}
