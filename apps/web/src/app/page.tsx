import React from "react";

const FEATURED_GAMES = [
  {
    slug: "cyber-drift-3d",
    title: "Cyber Drift 3D",
    dimension: "3D",
    engine: "Three.js",
    path: "/games/cyber-drift-3d/index.html",
  },
  {
    slug: "pixel-runner-2d",
    title: "Pixel Runner 2D",
    dimension: "2D",
    engine: "HTML5 Canvas",
    path: "/games/pixel-runner-2d/index.html",
  },
];

export default function HomePage() {
  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem", fontFamily: "system-ui, sans-serif" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
        <h1 style={{ fontSize: "2rem", fontWeight: 800 }}>GameForge</h1>
        <span style={{ padding: "0.4rem 0.8rem", background: "#111827", color: "#fff", borderRadius: 8 }}>
          2D &amp; 3D Web Arcade
        </span>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
        {FEATURED_GAMES.map((game) => (
          <div
            key={game.slug}
            style={{
              border: "1px solid #e5e7eb",
              borderRadius: 12,
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <strong>{game.title}</strong>
              <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", padding: "2px 8px", borderRadius: 999 }}>
                {game.dimension} • {game.engine}
              </span>
            </div>
            <a
              href={game.path}
              style={{
                marginTop: "auto",
                textAlign: "center",
                background: "#2563eb",
                color: "#fff",
                padding: "0.6rem",
                borderRadius: 8,
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Launch Game
            </a>
          </div>
        ))}
      </section>
    </main>
  );
}
