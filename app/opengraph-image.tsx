import { ImageResponse } from "next/og";

export const alt = "TEO AI: bank krediti uchun biznes-reja va TEO";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Havola Telegram va ijtimoiy tarmoqlarda ulashilganda chiqadigan rasm. */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column",
          justifyContent: "space-between", padding: 80, color: "#fff",
          background: "linear-gradient(135deg, #0f5c4f, #1fa38a)",
        }}
      >
        <div style={{ display: "flex", fontSize: 40 }}>TEO AI</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1 }}>Biznes-reja va TEO hujjatini</div>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1 }}>onlayn tayyorlang</div>
          <div style={{ display: "flex", marginTop: 32, fontSize: 36, color: "#cfeae3" }}>
            NPV, IRR, DSCR hisob-kitobi bilan. Word, PDF, Excel.
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 36 }}>teoai.uz</div>
      </div>
    ),
    size
  );
}
