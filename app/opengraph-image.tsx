import { ImageResponse } from "next/og";

export const alt = "Project Celestia — free Vedic astrology tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Share preview (WhatsApp, Facebook, X, LinkedIn) for every page.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "70px", background: "linear-gradient(135deg, #FDF2EC 0%, #FFE8CC 55%, #F5D0B8 100%)", color: "#3B1F14", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <div style={{ width: "96px", height: "96px", borderRadius: "24px", background: "#C05A3A", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* sun drawn with shapes: no emoji, so the build needs no internet */}
            <div style={{ width: "44px", height: "44px", borderRadius: "999px", background: "#FFE08A", boxShadow: "0 0 0 8px rgba(255,224,138,0.35)" }} />
          </div>
          <div style={{ fontSize: "84px", fontWeight: 700 }}>Project Celestia</div>
        </div>
        <div style={{ marginTop: "28px", fontSize: "40px", fontWeight: 600 }}>Free Vedic astrology tools</div>
        <div style={{ marginTop: "18px", fontSize: "30px", color: "#7A3B24", lineHeight: 1.35 }}>Kundli - Panchang & Muhurat - KP Horary - Jaimini - Jamakkol - Nadi BTR - Dashas - Predictions</div>
        <div style={{ marginTop: "40px", fontSize: "28px", color: "#C05A3A" }}>jyotishi.tech</div>
      </div>
    ),
    size,
  );
}
