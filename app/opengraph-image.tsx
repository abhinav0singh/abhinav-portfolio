import { ImageResponse } from "next/og";

export const alt = "Abhinav Singh — Backend & Systems Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "radial-gradient(circle at 78% 18%, #1c2a1a 0%, #05070a 55%)",
          color: "#ebf0f2",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 26, color: "#d9ff67" }}>
          <div style={{ width: 14, height: 14, borderRadius: 14, background: "#d9ff67" }} />
          Open to backend / SDE roles
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 150, fontWeight: 800, letterSpacing: -6, lineHeight: 0.95 }}>Abhinav</div>
          <div style={{ fontSize: 150, fontWeight: 800, letterSpacing: -6, lineHeight: 0.95, color: "#d9ff67" }}>Singh.</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#909aa1" }}>
          <span>Backend &amp; systems engineer</span>
          <span>TitanServer · TaxSaathi · RailCache</span>
        </div>
      </div>
    ),
    size,
  );
}
