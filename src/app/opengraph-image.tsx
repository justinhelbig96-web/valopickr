import { ImageResponse } from "next/og"

export const alt = "ValoPickr — Find your Valorant Duo Partner"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80,
        background: "radial-gradient(900px 500px at 50% -10%, rgba(255,70,85,0.28), #0a0b0e 65%)", color: "#ececef", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 800, letterSpacing: 8 }}>
          <span style={{ color: "#ff4655" }}>VALO</span>PICKR
        </div>
        <div style={{ fontSize: 88, fontWeight: 900, lineHeight: 1, marginTop: 28 }}>Find your Valorant duo.</div>
        <div style={{ fontSize: 32, color: "#8b8e99", marginTop: 28 }}>Swipe on players · match by rank & playstyle · chat instantly</div>
      </div>
    ),
    size,
  )
}
