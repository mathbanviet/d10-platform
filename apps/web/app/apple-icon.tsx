import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function SchooliIFunIcon() {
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
            fontSize: "94px",
            fontWeight: 900,
            lineHeight: 1,
            letterSpacing: "-0.04em",
          }}
        >
          S
        </div>
        <div
          style={{
            fontSize: "20px",
            fontWeight: 700,
            marginTop: "6px",
            letterSpacing: "0.1em",
            opacity: 0.92,
          }}
        >
          OS
        </div>
      </div>
    ),
    { ...size }
  );
}