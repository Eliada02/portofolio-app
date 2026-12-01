import { ImageResponse } from "next/og";
import { profile, topSkills } from "@/lib/data";

// The card a shared link unfurls into. Generated at build time, so it always
// matches the name, role and stack in data.ts.
export const alt = `${profile.name} — ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
// `output: "export"` has no server, so the image must be rendered at build.
export const dynamic = "force-static";

const stack = [...topSkills("Frontend", 3), ...topSkills("Backend", 2)];

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          color: "white",
          backgroundColor: "#190a13",
          backgroundImage:
            "radial-gradient(circle at 15% 10%, #9f2b68 0%, transparent 55%), radial-gradient(circle at 90% 20%, #6b1f49 0%, transparent 50%), radial-gradient(circle at 50% 120%, #de3163 0%, transparent 60%)",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 26,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "rgba(255,255,255,0.7)",
          }}
        >
          Interactive macOS Portfolio
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05 }}>
            {profile.name}
          </div>
          <div
            style={{ fontSize: 40, marginTop: 16, color: "rgba(255,255,255,0.85)" }}
          >
            {`${profile.role} · ${profile.location}`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {stack.map((item) => (
            <div
              key={item}
              style={{
                display: "flex",
                fontSize: 26,
                padding: "8px 20px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.3)",
                backgroundColor: "rgba(255,255,255,0.1)",
              }}
            >
              {item}
            </div>
          ))}
        </div>
      </div>
    ),
    size
  );
}
