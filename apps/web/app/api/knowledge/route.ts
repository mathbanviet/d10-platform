import { NextRequest, NextResponse } from "next/server";
import { getMcpToolManifest, queryMeshNodes } from "../../../lib/quantumMesh";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const subject = searchParams.get("subject") ?? undefined;
  const grade = searchParams.get("grade") ?? undefined;
  const kind = searchParams.get("kind") ?? undefined;
  const q = searchParams.get("q") ?? undefined;
  const format = (searchParams.get("format") ?? "full").toLowerCase();

  const matched = queryMeshNodes({ subject, grade, kind, q });
  const headers = {
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
  };

  if (format === "mcp") {
    return NextResponse.json(getMcpToolManifest(), { headers });
  }

  if (format === "jsonld") {
    return NextResponse.json(
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "Điểm 10+ Online — MMP 2.0 Knowledge Mesh",
        numberOfItems: matched.length,
        itemListElement: matched.map((node, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item: node.toJsonLd(),
        })),
      },
      { headers }
    );
  }

  return NextResponse.json(
    {
      version: "mmp-2.0",
      provider: "Điểm 10+ Online",
      count: matched.length,
      filters: { subject: subject ?? null, grade: grade ?? null, kind: kind ?? null, q: q ?? null },
      nodes: matched.map((node) => node.toPublicJson()),
      jsonLd: matched.map((node) => node.toJsonLd()),
      mcp: getMcpToolManifest(),
    },
    { headers }
  );
}
