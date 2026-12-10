import { ImageResponse } from "next/og";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawSize = Number(searchParams.get("size") ?? "512");
  const size = rawSize === 180 ? 180 : rawSize === 192 ? 192 : 512;
  const letterSize = Math.round(size * 0.52);
  const subSize = Math.round(size * 0.11);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #38bdf8 0%, #2563eb 55%, #0f172a 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            fontSize: `${letterSize}px`,
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: "-0.04em",
          }}
        >
          S
        </div>
        <div
          style={{
            fontSize: `${subSize}px`,
            fontWeight: 700,
            marginTop: `${Math.round(size * 0.03)}px`,
            letterSpacing: "0.1em",
            opacity: 0.92,
          }}
        >
          OS
        </div>
      </div>
    ),
    { width: size, height: size }
  );
}