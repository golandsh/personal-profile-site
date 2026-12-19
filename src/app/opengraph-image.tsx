import { ImageResponse } from "next/og";
import { PROFILE } from "@/data/profile";

export const alt = `${PROFILE.name} — ${PROFILE.title}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          backgroundColor: "#07090d",
          borderLeft: "16px solid #22d3ee",
          color: "#f4f7fb",
        }}
      >
        <div style={{ fontSize: 84, fontWeight: 700 }}>{PROFILE.name}</div>
        <div style={{ marginTop: 20, fontSize: 40, color: "#67e8f9" }}>
          {PROFILE.title}
        </div>
        <div style={{ marginTop: 36, fontSize: 30, color: "#cbd5e1" }}>
          {PROFILE.tagline}
        </div>
      </div>
    ),
    size,
  );
}
