import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

// Invalida o cache público do catálogo e dos banners da home (tags "catalogo" e "banners").
// Desligado sem REVALIDATE_SECRET: usado pelo e2e e por integrações externas; o admin usa as tags direto.
export async function POST(request: Request) {
  const segredo = process.env.REVALIDATE_SECRET;
  const recebido = request.headers.get("x-revalidate-secret") ?? "";
  if (!segredo) return new NextResponse(null, { status: 404 });

  const a = Buffer.from(recebido);
  const b = Buffer.from(segredo);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return new NextResponse(null, { status: 401 });
  }

  revalidateTag("catalogo");
  revalidateTag("banners");
  return NextResponse.json({ ok: true });
}
