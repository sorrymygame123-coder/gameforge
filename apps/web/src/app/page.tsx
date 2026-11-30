"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { GAME_CATALOG, GameCatalogItem } from "../lib/games";
import { getAllInstalledSlugs, installGame, uninstallGame } from "../lib/installer";

export default function HomePage() {
  const [installedSlugs, setInstalledSlugs] = useState<string[]>([]);
  const [downloading, setDownloading] = useState<Record<string, { percent: number; stage: string }>>({});

  useEffect(() => {
    getAllInstalledSlugs().then(setInstalledSlugs);
  }, []);

  const handleInstall = async (game: GameCatalogItem) => {
    try {
      setDownloading((prev) => ({ ...prev, [game.slug]: { percent: 5, stage: "Starting download..." } }));
      await installGame(game, (percent, stage) => {
        setDownloading((prev) => ({ ...prev, [game.slug]: { percent, stage } }));
      });
      setInstalledSlugs((prev) => Array.from(new Set([...prev, game.slug])));
    } catch (err: any) {
      alert(err?.message || "Download failed");
    } finally {
      setDownloading((prev) => {
        const copy = { ...prev };
        delete copy[game.slug];
        return copy;
      });
    }
  };

  const handleUninstall = async (game: GameCatalogItem) => {
    await uninstallGame(game);
    setInstalledSlugs((prev) => prev.filter((s) => s !== game.slug));
  };

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
        <h2 style={{ fontSize: "1.4rem", margin: 0 }}>GameForge Store &amp; Library</h2>
        <span style={{ fontSize: 13, color: "#64748b" }}>
          Installed: <strong>{installedSlugs.length}</strong> / {GAME_CATALOG.length} games
        </span>
      </div>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "1.5rem" }}>
        {GAME_CATALOG.map((game) => {
          const isInstalled = installedSlugs.includes(game.slug);
          const progress = downloading[game.slug];

          return (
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
                <strong style={{ fontSize: "1.15rem" }}>{game.title}</strong>
                <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", padding: "2px 8px", borderRadius: 999, fontWeight: 600 }}>
                  {game.dimension} &bull; {game.engine}
                </span>
              </div>

              <p style={{ margin: 0, fontSize: 14, color: "#475569" }}>{game.description}</p>

              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#64748b" }}>
                <span>Version {game.version}</span>
                <span>Size: {game.downloadSizeMB} MB</span>
              </div>

              {progress ? (
                <div style={{ marginTop: "auto" }}>
                  <div style={{ fontSize: 12, color: "#2563eb", marginBottom: 4, fontWeight: 600 }}>
                    {progress.stage} ({progress.percent}%)
                  </div>
                  <div style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${progress.percent}%`,
                        height: "100%",
                        background: "#2563eb",
                        transition: "width 0.2s ease",
                      }}
                    />
                  </div>
                </div>
              ) : isInstalled ? (
                <div style={{ marginTop: "auto", display: "flex", gap: "0.5rem" }}>
                  <Link
                    href={`/play/${game.slug}`}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      background: "#10b981",
                      color: "#fff",
                      padding: "0.65rem",
                      borderRadius: 8,
                      textDecoration: "none",
                      fontWeight: 700,
                    }}
                  >
                    &#9654; Play Now
                  </Link>
                  <button
                    onClick={() => handleUninstall(game)}
                    title="Uninstall game"
                    style={{
                      background: "#f1f5f9",
                      color: "#475569",
                      border: "1px solid #cbd5e1",
                      padding: "0 0.85rem",
                      borderRadius: 8,
                      cursor: "pointer",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    Uninstall
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleInstall(game)}
                  style={{
                    marginTop: "auto",
                    background: "#2563eb",
                    color: "#fff",
                    border: "none",
                    padding: "0.65rem",
                    borderRadius: 8,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  &#11015; Install Game ({game.downloadSizeMB} MB)
                </button>
              )}
            </div>
          );
        })}
      </section>
    </main>
  );
}
