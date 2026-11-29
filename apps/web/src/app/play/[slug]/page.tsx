"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";
import { getGameBySlug } from "../../../lib/games";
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

  useEffect(() => {
    if (!slug) return;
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

  if (!bundleUrl) {
    return (
      <main style={{ maxWidth: 900, margin: "3rem auto", padding: "0 1.5rem", fontFamily: "system-ui, sans-serif" }}>
        <h1>Game not found</h1>
        <Link href="/" style={{ color: "#2563eb" }}>Back to GameForge Arcade</Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "1.5rem 2rem", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ marginBottom: "1rem" }}>
        <Link href="/" style={{ color: "#2563eb", textDecoration: "none", fontWeight: 600 }}>
          &larr; Back to Arcade
        </Link>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2.2fr) minmax(280px, 1fr)", gap: "1.5rem", alignItems: "start" }}>
        <div>
          <GamePlayerFrame
            gameId={gameId}
            gameSlug={slug}
            title={title}
            bundleUrl={bundleUrl}
            onScoreSubmitted={() => setRefreshCount((c) => c + 1)}
          />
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
