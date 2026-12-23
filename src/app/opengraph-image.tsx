import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";

export const alt = "Mohamad Mahin Shaikh, AI & ML Engineer.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function SocialImage() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", padding: 74, background: "#0c1423", color: "#f0f5fe", position: "relative", flexDirection: "column", justifyContent: "center" }}>
      {Array.from({ length: 14 }, (_, layer) => (
        <div key={layer} style={{
          position: "absolute", display: "flex", top: 102 + layer * 12, right: -82 + layer * 8,
          width: 515 - layer * 8, height: 318 - layer * 7,
          border: `2px solid ${layer % 3 === 0 ? "#e89a35" : "#8db6ff"}`, borderRadius: "50%", transform: "rotate(-36deg)",
          opacity: 0.74 - layer * 0.028,
        }} />
      ))}
      <div style={{ display: "flex", width: 650, position: "relative", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ display: "flex", fontSize: 26, color: "#8db6ff" }}>{profile.title}</div>
        <div style={{ display: "flex", fontSize: 98, letterSpacing: "-6px", marginTop: 18, lineHeight: 0.96 }}>Mohamad</div>
        <div style={{ display: "flex", fontSize: 98, letterSpacing: "-6px", lineHeight: 0.96 }}>Mahin Shaikh</div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 24, color: "#c4d0e4" }}>Machine learning · AI agents · Computer vision</div>
      </div>
    </div>,
    size,
  );
}
