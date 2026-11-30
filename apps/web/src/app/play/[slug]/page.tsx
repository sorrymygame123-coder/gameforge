"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { getGameBySlug, GameCatalogItem } from "../../../lib/games";
import { installGame, isGameInstalled, uninstallGame } from "../../../lib/installer";
import { GamePlayerFrame } from "../../../components/GamePlayerFrame";
import { Leaderboard } from "../../../components/Leaderboard";

export default function PlayGamePage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params?.slug ?? "";

  const [game, setGame] = useState<GameCatalogItem | null | undefined>(undefined);
  const [gameId, setGameId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [downloadState, setDownloadState] = useState<{ percent: number; stage: string } | null>(null);

  useEffect(() => {
    if (!slug) return;
    getGameBySlug(slug).then(setGame);
    isGameInstalled(slug).then(setInstalled);

    supabase.auth.getSession().then(({ data: { session } }) => {
      setCurrentUserId(session?.user?.id ?? null);
    });

    supabase
      .from("games")
      .select("id")
      .eq("slug", slug)
      .single()
      .then(({ data }) => {
        if (data) setGameId(data.id);
      });
  }, [slug]);

  const handleInstallHere = async () => {
    if (!game) return;
    setDownloadState({ percent: 10, stage: "Preparing installer..." });
    await installGame(game, (percent, stage) => {
      setDownloadState({ percent, stage });
    });
    setDownloadState(null);
    setInstalled(true);
  };

  const handleCreatorDelete = async () => {
    if (!game || !currentUserId || game.creatorId !== currentUserId) return;
    if (!confirm(`Permanently delete your game "${game.title}"?`)) return;

    await uninstallGame(game);
    if (game.storagePath) {
      await supabase.storage.from("game-builds").remove([game.storagePath]);
    }
    if (game.id) {
      await supabase.from("games").delete().eq("id", game.id).eq("creator_id", currentUserId);
    }
    router.push("/");
  };

  if (game === undefined) {
    return <main style={{ maxWidth: 900, margin: "3rem auto", padding: "0 1.5rem", color: "#475569" }}>Loading game...</main>;
  }

  if (!game) {
    return (
      <main style={{ maxWidth: 900, margin: "3rem auto", padding: "0 1.5rem" }}>
        <h1>Game not found</h1>
        <Link href="/" style={{ color: "#2563eb" }}>Back to GameForge Store</Link>
      </main>
    );
  }

  const isOwner = Boolean(currentUserId && game.creatorId && currentUserId === game.creatorId);

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "1.5rem 2rem" }}>
      <div style={{ marginBottom: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/" style={{ color: "#2563eb", textDecoration: "none", fontWeight: 600 }}>
          &larr; Back to Store
        </Link>

        {isOwner && (
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Link href="/studio" style={{ background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", padding: "0.4rem 0.85rem", borderRadius: 8, fontSize: 13, fontWeight: 600, textDecoration: "none" }}>
              Edit in Studio
            </Link>
            <button onClick={handleCreatorDelete} style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "0.4rem 0.85rem", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              Delete My Game
            </button>
          </div>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2.2fr) minmax(280px, 1fr)", gap: "1.5rem", alignItems: "start" }}>
        <div>
          {installed === null ? (
            <div style={{ aspectRatio: "16 / 9", background: "#0f172a", color: "#94a3b8", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
              Checking installation status...
            </div>
          ) : !installed ? (
            <div style={{ aspectRatio: "16 / 9", background: "#0f172a", color: "#f8fafc", borderRadius: 12, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center", gap: "1rem" }}>
              <h2 style={{ margin: 0 }}>{game.title} is Not Installed</h2>
              <p style={{ margin: 0, color: "#94a3b8", maxWidth: 420 }}>
                Download the {game.downloadSizeMB} MB game package to your local GameForge cache before launching.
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
                <button onClick={handleInstallHere} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "0.8rem 1.75rem", borderRadius: 10, fontSize: 16, fontWeight: 700, cursor: "pointer" }}>
                  &#11015; Install Game ({game.downloadSizeMB} MB)
                </button>
              )}
            </div>
          ) : (
            <GamePlayerFrame
              gameId={gameId}
              gameSlug={slug}
              title={game.title}
              bundleUrl={game.entryUrl}
              onScoreSubmitted={() => setRefreshCount((c) => c + 1)}
            />
          )}

          <div style={{ marginTop: "1rem", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.6rem" }}>{game.title}</h1>
              <p style={{ margin: "0.35rem 0 0", color: "#64748b" }}>{game.description}</p>
            </div>
            <span style={{ fontSize: 12, background: "#eef2ff", color: "#3730a3", padding: "4px 10px", borderRadius: 999, fontWeight: 600 }}>
              {game.dimension} &bull; {game.isCommunity ? "Community" : `v${game.version}`}
            </span>
          </div>
        </div>

        <Leaderboard gameId={gameId} refreshTrigger={refreshCount} />
      </div>
    </main>
  );
}
