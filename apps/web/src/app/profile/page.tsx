"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";
import { GAME_CATALOG, GameCatalogItem } from "../../lib/games";
import { getAllInstalledSlugs, uninstallGame } from "../../lib/installer";

interface ProfileData {
  id: string;
  username: string;
  xp: number;
  created_at: string;
}

interface PersonalBest {
  gameSlug: string;
  gameTitle: string;
  dimension: string;
  bestScore: number;
  achievedAt: string;
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [installedGames, setInstalledGames] = useState<GameCatalogItem[]>([]);
  const [highScores, setHighScores] = useState<PersonalBest[]>([]);

  useEffect(() => {
    async function loadProfileDashboard() {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userId = session.user.id;

      // 1. Fetch profile & XP
      const { data: prof } = await supabase
        .from("profiles")
        .select("id, username, xp, created_at")
        .eq("id", userId)
        .single();

      if (prof) {
        setProfile(prof as ProfileData);
      } else {
        setProfile({
          id: userId,
          username: session.user.email?.split("@")[0] ?? "Player",
          xp: 0,
          created_at: new Date().toISOString(),
        });
      }

      // 2. Fetch installed games
      const slugs = await getAllInstalledSlugs();
      setInstalledGames(GAME_CATALOG.filter((g) => slugs.includes(g.slug)));

      // 3. Fetch personal high scores across all games
      const { data: scores } = await supabase
        .from("leaderboards")
        .select("score, created_at, games(slug, title, dimension)")
        .eq("user_id", userId)
        .order("score", { ascending: false });

      if (scores) {
        const bestBySlug = new Map<string, PersonalBest>();
        for (const row of scores as any[]) {
          const g = Array.isArray(row.games) ? row.games[0] : row.games;
          if (!g?.slug) continue;
          if (!bestBySlug.has(g.slug)) {
            bestBySlug.set(g.slug, {
              gameSlug: g.slug,
              gameTitle: g.title,
              dimension: (g.dimension || "2D").toUpperCase(),
              bestScore: row.score,
              achievedAt: row.created_at,
            });
          }
        }
        setHighScores(Array.from(bestBySlug.values()));
      }

      setLoading(false);
    }

    loadProfileDashboard();
  }, []);

  const handleUninstall = async (game: GameCatalogItem) => {
    await uninstallGame(game);
    setInstalledGames((prev) => prev.filter((g) => g.slug !== game.slug));
  };

  if (loading) {
    return (
      <main style={{ maxWidth: 1000, margin: "3rem auto", padding: "0 2rem", color: "#475569" }}>
        Loading player profile...
      </main>
    );
  }

  if (!profile) {
    return (
      <main style={{ maxWidth: 640, margin: "4rem auto", padding: "2rem", background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", textAlign: "center" }}>
        <h1 style={{ marginTop: 0 }}>Sign In Required</h1>
        <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
          Sign in or create a GameForge account using the top bar to track your XP, installed games, and personal high scores.
        </p>
        <Link
          href="/"
          style={{ background: "#2563eb", color: "#fff", padding: "0.65rem 1.25rem", borderRadius: 8, textDecoration: "none", fontWeight: 600 }}
        >
          Back to Store
        </Link>
      </main>
    );
  }

  // XP & Level calculation (1,000 XP per level; bonus XP from high scores if base XP is 0)
  const scoreBonusXp = highScores.reduce((sum, s) => sum + Math.floor(s.bestScore / 10), 0);
  const totalXp = Math.max(profile.xp, scoreBonusXp);
  const level = Math.floor(totalXp / 1000) + 1;
  const xpInCurrentLevel = totalXp % 1000;
  const xpProgressPercent = Math.min(100, Math.round((xpInCurrentLevel / 1000) * 100));

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem", display: "flex", flexDirection: "column", gap: "2rem" }}>
      {/* Player Header & XP Card */}
      <section
        style={{
          background: "#0f172a",
          color: "#f8fafc",
          borderRadius: 16,
          padding: "1.75rem 2rem",
          border: "1px solid #1e293b",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 14,
                background: "linear-gradient(135deg, #2563eb, #9333ea)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 26,
                fontWeight: 800,
              }}
            >
              {profile.username.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: "1.65rem" }}>{profile.username}</h1>
              <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 4 }}>
                Member since {new Date(profile.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "1rem" }}>
            <div style={{ background: "#1e293b", padding: "0.75rem 1.15rem", borderRadius: 10, textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>Level</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#38bdf8" }}>{level}</div>
            </div>
            <div style={{ background: "#1e293b", padding: "0.75rem 1.15rem", borderRadius: 10, textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>Total XP</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#e879f9" }}>{totalXp.toLocaleString()}</div>
            </div>
            <div style={{ background: "#1e293b", padding: "0.75rem 1.15rem", borderRadius: 10, textAlign: "center" }}>
              <div style={{ fontSize: 11, color: "#94a3b8", textTransform: "uppercase" }}>Installed</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#10b981" }}>{installedGames.length}</div>
            </div>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#cbd5e1", marginBottom: 6 }}>
            <span>Level {level} Progress</span>
            <span>{xpInCurrentLevel} / 1,000 XP to Level {level + 1}</span>
          </div>
          <div style={{ width: "100%", height: 10, background: "#1e293b", borderRadius: 999, overflow: "hidden" }}>
            <div
              style={{
                width: `${xpProgressPercent}%`,
                height: "100%",
                background: "linear-gradient(90deg, #38bdf8, #e879f9)",
                transition: "width 0.3s ease",
              }}
            />
          </div>
        </div>
      </section>

      {/* Two-Column Grid: Installed Games + Personal High Scores */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: "1.5rem", alignItems: "start" }}>
        {/* Installed Games */}
        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Installed Games ({installedGames.length})</h2>
            <Link href="/" style={{ fontSize: 13, color: "#2563eb", textDecoration: "none", fontWeight: 600 }}>
              Browse Store &rarr;
            </Link>
          </div>

          {installedGames.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>
              No games installed yet. Visit the <Link href="/" style={{ color: "#2563eb" }}>GameForge Store</Link> to install a 2D or 3D title.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {installedGames.map((game) => (
                <div
                  key={game.slug}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: "0.9rem 1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.75rem",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700 }}>{game.title}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                      {game.dimension} &bull; {game.downloadSizeMB} MB &bull; v{game.version}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <Link
                      href={`/play/${game.slug}`}
                      style={{
                        background: "#10b981",
                        color: "#fff",
                        padding: "0.45rem 0.85rem",
                        borderRadius: 8,
                        textDecoration: "none",
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      Play
                    </Link>
                    <button
                      onClick={() => handleUninstall(game)}
                      style={{
                        background: "#f1f5f9",
                        color: "#475569",
                        border: "1px solid #cbd5e1",
                        padding: "0.45rem 0.7rem",
                        borderRadius: 8,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Uninstall
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Personal High Scores */}
        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1.5rem" }}>
          <h2 style={{ margin: "0 0 1rem", fontSize: "1.2rem" }}>Personal High Scores</h2>

          {highScores.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>
              No recorded scores yet. Play any game and submit your score to set your first personal record!
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {highScores.map((item) => (
                <div
                  key={item.gameSlug}
                  style={{
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: "0.9rem 1rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <Link href={`/play/${item.gameSlug}`} style={{ fontWeight: 700, color: "#0f172a", textDecoration: "none" }}>
                        {item.gameTitle}
                      </Link>
                      <span style={{ fontSize: 11, background: "#eef2ff", color: "#3730a3", padding: "1px 6px", borderRadius: 999, fontWeight: 600 }}>
                        {item.dimension}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      Set on {new Date(item.achievedAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#2563eb", fontVariantNumeric: "tabular-nums" }}>
                      {item.bestScore.toLocaleString()}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>ALL-TIME BEST</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
