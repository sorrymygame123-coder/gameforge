"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { getGameBySlug } from "../../../lib/games";
import { installGame, isGameInstalled } from "../../../lib/installer";
import { GamePlayerFrame } from "../../../components/GamePlayerFrame";
import { Leaderboard } from "../../../components/Leaderboard";

export default function PlayGamePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "";
  const fallbackGame = getGameBySlug(slug);

  const [gameId, setGameId] = useState<string | null>(null);
  const [title, setTitle] = useState(fallbackGame?.title ?? slug);
  const [description, setDescription] = useState(fallbackGame?.description ?? "");
  const [bundleUrl, setBundleUrl] = useState(fallbackGame?.bundleUrl ?? "");
  const [dimension, setDimension] = useState<string>(fallbackGame?.dimension ?? "3D");
  const [engine, setEngine] = useState<string>(fallbackGame?.engine ?? "WebGL");
  const [refreshCount, setRefreshCount] = useState(0);

  const [installed, setInstalled] = useState<boolean | null>(null);
  const [downloadState, setDownloadState] = useState<{ percent: number; stage: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    isGameInstalled(slug).then(setInstalled);

    supabase
      .from("games")
      .select("id, title, description, bundle_url, dimension, engine")
      .eq("slug", slug)
      .single()
      .then(({ data }) => {
        if (data) {
          setGameId(data.id);
          setTitle(data.title);
          if (data.description) setDescription(data.description);
          setBundleUrl(data.bundle_url);
          setDimension(data.dimension.toUpperCase());
          setEngine(data.engine);
        }
      });
  }, [slug]);

  const handleInstallHere = async () => {
    if (!fallbackGame) return;
    setDownloadState({ percent: 10, stage: "Preparing installer..." });
    await installGame(fallbackGame, (percent, stage) => {
      setDownloadState({ percent, stage });
    });
    setDownloadState(null);
    setInstalled(true);
  };

  if (!bundleUrl) {
    return (
      <main style={{ maxWidth: 900, margin: "3rem auto", padding: "0 1.5rem" }}>
        <h1>Game not found</h1>
        <Link href="/" style={{ color: "#2563eb" }}>Back to GameForge Store</Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "1.5rem 2rem" }}>
      <div style={{ marginBottom: "1rem" }}>
        <Link href="/" style={{ color: "#2563eb", textDecoration: "none", fontWeight: 600 }}>
          &larr; Back to Library
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2.2fr) minmax(280px, 1fr)", gap: "1.5rem", alignItems: "start" }}>
        <div>
          {installed === null ? (
            <div style={{ aspectRatio: "16 / 9", background: "#0f172a", color: "#94a3b8", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
              Checking installation status...
            </div>
          ) : !installed ? (
            <div
              style={{
                aspectRatio: "16 / 9",
                background: "#0f172a",
                color: "#f8fafc",
                borderRadius: 12,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "2rem",
                textAlign: "center",
                gap: "1rem",
              }}
            >
              <h2 style={{ margin: 0 }}>{title} is Not Installed</h2>
              <p style={{ margin: 0, color: "#94a3b8", maxWidth: 420 }}>
                Download the {fallbackGame?.downloadSizeMB ?? 10} MB game package to your local GameForge cache before launching.
              </p>

              {downloadState ? (
                <div style={{ width: "100%", maxWidth: 320 }}>
                  <div style={{ fontSize: 13, color: "#38bdf8", marginBottom: 6 }}>
                    {downloadState.stage} ({downloadState.percent}%)
                  </div>
                  <div style={{ width: "100%", height: 10, background: "#1e293b", borderRadius: 999, overflow: "hidden" }}>
                    <div style={{ width: `${downloadState.percent}%`, height: "100%", background: "#38bdf8", transition: "width 0.2s" }} />
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleInstallHere}
                  style={{
                    background: "#2563eb",
                    color: "#fff",
                    border: "none",
                    padding: "0.8rem 1.75rem",
                    borderRadius: 10,
                    fontSize: 16,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  &#11015; Install Game ({fallbackGame?.downloadSizeMB ?? 10} MB)
                </button>
              )}
            </div>
          ) : (
            <GamePlayerFrame
              gameId={gameId}
              gameSlug={slug}
              title={title}
              bundleUrl={bundleUrl}
              onScoreSubmitted={() => setRefreshCount((c) => c + 1)}
            />
          )}

          <div style={{ marginTop: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.6rem" }}>{title}</h1>
              <p style={{ margin: "0.35rem 0 0", color: "#64748b" }}>{description}</p>
            </div>
            <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", padding: "4px 10px", borderRadius: 999, fontWeight: 600 }}>
              {dimension} &bull; {engine}
            </span>
          </div>
        </div>

        <Leaderboard gameId={gameId} refreshTrigger={refreshCount} />
      </div>
    </main>
  );
}
