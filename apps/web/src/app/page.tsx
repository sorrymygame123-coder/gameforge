"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BUILTIN_GAMES, fetchAllGames, GameCatalogItem } from "../lib/games";
import { getAllInstalledSlugs, installGame, uninstallGame } from "../lib/installer";

export default function HomePage() {
  const [games, setGames] = useState<GameCatalogItem[]>(BUILTIN_GAMES);
  const [installedSlugs, setInstalledSlugs] = useState<string[]>([]);
  const [downloading, setDownloading] = useState<Record<string, { percent: number; stage: string }>>({});
  const [filter, setFilter] = useState<"ALL" | "2D" | "3D" | "INSTALLED">("ALL");

  useEffect(() => {
    fetchAllGames().then(setGames);
    getAllInstalledSlugs().then(setInstalledSlugs);
  }, []);

  const handleInstall = async (game: GameCatalogItem) => {
    try {
      setDownloading((prev) => ({ ...prev, [game.slug]: { percent: 5, stage: "Starting..." } }));
      await installGame(game, (percent, stage) => {
        setDownloading((prev) => ({ ...prev, [game.slug]: { percent, stage } }));
      });
      setInstalledSlugs(await getAllInstalledSlugs());
    } catch (err: any) {
      alert(err?.message || "Install failed");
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
    setInstalledSlugs(await getAllInstalledSlugs());
  };

  const visibleGames = games.filter((g) => {
    if (filter === "INSTALLED") return installedSlugs.includes(g.slug);
    if (filter === "2D" || filter === "3D") return g.dimension === filter;
    return true;
  });

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: "1.85rem" }}>GameForge Store</h1>
          <p style={{ margin: "0.25rem 0 0", color: "#475569" }}>
            Install 2D &amp; 3D browser games for offline play or launch instantly in the cloud.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.5rem" }}>
          {(["ALL", "3D", "2D", "INSTALLED"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              style={{
                padding: "0.45rem 0.9rem",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: filter === tab ? "#0f172a" : "#fff",
                color: filter === tab ? "#fff" : "#334155",
                fontWeight: 600,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {tab === "INSTALLED" ? `Installed (${installedSlugs.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: "1.25rem" }}>
        {visibleGames.map((game) => {
          const isInstalled = installedSlugs.includes(game.slug);
          const progress = downloading[game.slug];

          return (
            <div
              key={game.slug}
              style={{
                background: "#fff",
                border: "1px solid #e2e8f0",
                borderRadius: 12,
                padding: "1.35rem",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "1rem",
              }}
            >
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: "0.2rem 0.6rem", borderRadius: 999, background: "#eef2ff", color: "#3730a3" }}>
                    {game.dimension}
                  </span>
                  <span style={{ fontSize: 12, color: "#64748b" }}>
                    {game.isCommunity ? "Community" : `v${game.version}`} &bull; {game.downloadSizeMB} MB
                  </span>
                </div>
                <h2 style={{ margin: "0 0 0.4rem", fontSize: "1.25rem" }}>{game.title}</h2>
                <p style={{ margin: 0, fontSize: 14, color: "#475569", lineHeight: 1.5 }}>{game.description}</p>
              </div>

              {progress ? (
                <div>
                  <div style={{ fontSize: 12, color: "#2563eb", marginBottom: 4, fontWeight: 600 }}>
                    {progress.stage} ({progress.percent}%)
                  </div>
                  <div style={{ width: "100%", height: 8, background: "#e2e8f0", borderRadius: 999, overflow: "hidden" }}>
                    <div style={{ width: `${progress.percent}%`, height: "100%", background: "#2563eb", transition: "width 0.2s ease" }} />
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                  <Link
                    href={`/play/${game.slug}`}
                    style={{
                      flex: 1,
                      textAlign: "center",
                      background: isInstalled ? "#10b981" : "#2563eb",
                      color: "#fff",
                      padding: "0.6rem 1rem",
                      borderRadius: 8,
                      textDecoration: "none",
                      fontWeight: 700,
                      fontSize: 14,
                    }}
                  >
                    {isInstalled ? "Play Installed" : "Play Now"}
                  </Link>

                  {isInstalled ? (
                    <button
                      onClick={() => handleUninstall(game)}
                      style={{
                        background: "#f1f5f9",
                        color: "#475569",
                        border: "1px solid #cbd5e1",
                        padding: "0.6rem 0.85rem",
                        borderRadius: 8,
                        fontWeight: 600,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      Uninstall
                    </button>
                  ) : (
                    <button
                      onClick={() => handleInstall(game)}
                      style={{
                        background: "#0f172a",
                        color: "#38bdf8",
                        border: "none",
                        padding: "0.6rem 0.85rem",
                        borderRadius: 8,
                        fontWeight: 600,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      Install
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
