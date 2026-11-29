import React from "react";
import Link from "next/link";
import { GAME_CATALOG } from "../lib/games";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem" }}>
      <h2 style={{ fontSize: "1.4rem", marginBottom: "1.25rem" }}>Featured 2D &amp; 3D Games</h2>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem" }}>
        {GAME_CATALOG.map((game) => (
          <div
            key={game.slug}
            style={{
              background: "#fff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: "1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: "1.1rem" }}>{game.title}</strong>
              <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", padding: "2px 8px", borderRadius: 999 }}>
                {game.dimension} &bull; {game.engine}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>{game.description}</p>
            <Link
              href={`/play/${game.slug}`}
              style={{
                marginTop: "auto",
                textAlign: "center",
                background: "#2563eb",
                color: "#fff",
                padding: "0.65rem",
                borderRadius: 8,
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Launch Game
            </Link>
          </div>
        ))}
      </section>
    </main>
  );
}
