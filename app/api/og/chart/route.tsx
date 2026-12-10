import { Sun } from "lucide-react";
import { ImageResponse } from "next/og";
import { withApiMetrics } from "@/lib/server/api-metrics";
import { decodeSharePayload } from "@/lib/charts/share-link";

export async function GET(request: Request) {
  return withApiMetrics("chart_og", "GET", async () => {
    const url = new URL(request.url);
    const payload = decodeSharePayload(url.searchParams.get("s") ?? "");
    const isJamakkol = url.searchParams.get("kind") === "jamakkol";
    const title = payload
      ? payload.n ?? (isJamakkol ? "Jamakkol Chart" : "Vedic Birth Chart")
      : "Vedic Astrology, Made Clear";
    const details = payload ? `${payload.d} · ${payload.t} · ${payload.c}` : "Interactive charts, dashas, and Jyotish tools";
    const system = payload
      ? payload.z === "sidereal"
        ? `Vedic · Nirayana · ${payload.ay ?? "Lahiri"}`
        : "Tropical · Sayana"
      : "Project Celestia · jyotishi.tech";
    const badges = payload
      ? [
        payload.lg ? { label: "Lagna", value: payload.lg } : null,
        payload.mn ? { label: "Moon Rashi", value: payload.mn } : null,
        payload.nk ? { label: "Nakshatra", value: payload.nk } : null,
      ].filter((badge): badge is { label: string; value: string } => badge !== null)
      : [];
    const kindLabel = isJamakkol ? "INTERACTIVE JAMAKKOL" : "INTERACTIVE KUNDALI";

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            padding: 34,
            backgroundColor: "#f7f2e9",
            color: "#29241f",
            fontFamily: "Arial, sans-serif",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "30px 42px",
              border: "1px solid #e6ddd0",
              borderRadius: 28,
              backgroundColor: "#fffdfa",
              boxShadow: "0 14px 42px rgba(67, 48, 30, 0.08)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 14,
                    backgroundColor: "#fdf0e8",
                    color: "#a9472a",
                  }}
                >
                  <Sun size={25} strokeWidth={1.8} />
                </div>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: 18, fontWeight: 700 }}>Project Celestia</span>
                  <span style={{ marginTop: 3, fontSize: 13, color: "#746a5d" }}>jyotishi.tech</span>
                </div>
              </div>
              <div
                style={{
                  padding: "9px 13px",
                  borderRadius: 999,
                  border: "1px solid #ead8c7",
                  color: "#9b4b31",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: 1.1,
                }}
              >
                {kindLabel}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", marginTop: -4 }}>
              <div style={{ maxWidth: 980, fontSize: 42, lineHeight: 1.12, fontWeight: 700 }}>
                {title}
              </div>
              <div style={{ marginTop: 13, fontSize: 19, color: "#746a5d" }}>{details}</div>
              {badges.length > 0 ? (
                <div style={{ display: "flex", gap: 12, marginTop: 26 }}>
                  {badges.map(({ label, value }) => (
                    <div
                      key={label}
                      style={{
                        minWidth: 180,
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        padding: "13px 20px",
                        border: "1px solid #eadfd1",
                        borderRadius: 16,
                        backgroundColor: "#fcf8f2",
                      }}
                    >
                      <span style={{ fontSize: 12, fontWeight: 700, color: "#9b4b31", letterSpacing: 0.8 }}>{label.toUpperCase()}</span>
                      <span style={{ marginTop: 7, fontSize: 22, fontWeight: 700 }}>{value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ marginTop: 24, fontSize: 17, color: "#9b4b31" }}>Explore your chart, at your pace</div>
              )}
              <div style={{ marginTop: 18, fontSize: 14, color: "#746a5d" }}>{system}</div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 18,
                borderTop: "1px solid #eee6dc",
                color: "#7a442f",
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              <span>{isJamakkol ? "Open interactive Jamakkol chart →" : "Open interactive D1 · D9 · Vimshottari Dasha · KP chart →"}</span>
              <span style={{ color: "#988d80", fontSize: 12 }}>Private by design · Notes are never shared</span>
            </div>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
        headers: { "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
      },
    );
  });
}
