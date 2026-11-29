"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

interface LeaderboardEntry {
  id: string;
  score: number;
  created_at: string;
  profiles: { username: string } | { username: string }[] | null;
}

export function Leaderboard({ gameId, refreshTrigger = 0 }: { gameId: string | null; refreshTrigger?: number }) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchScores = useCallback(async () => {
    if (!gameId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from("leaderboards")
      .select("id, score, created_at, profiles(username)")
      .eq("game_id", gameId)
      .order("score", { ascending: false })
      .limit(10);

    if (!error && data) {
      setEntries(data as LeaderboardEntry[]);
    }
    setLoading(false);
  }, [gameId]);

  useEffect(() => {
    fetchScores();
  }, [fetchScores, refreshTrigger]);

  return (
    <aside
      style={{
        background: "#0f172a",
        color: "#f8fafc",
        border: "1px solid #1e293b",
        borderRadius: 12,
        padding: "1.25rem",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
        <h3 style={{ margin: 0, fontSize: "1.1rem" }}>Top 10 Leaderboard</h3>
        <button
          onClick={fetchScores}
          style={{
            background: "#1e293b",
            color: "#38bdf8",
            border: "none",
            padding: "0.3rem 0.65rem",
            borderRadius: 6,
            fontSize: 12,
            cursor: "pointer",
          }}
        >
          Refresh
        </button>
      </div>

      {!gameId ? (
        <p style={{ fontSize: 13, color: "#94a3b8" }}>
          Register this game in your Supabase <code>games</code> table to enable live rankings.
        </p>
      ) : loading ? (
        <p style={{ fontSize: 13, color: "#94a3b8" }}>Loading scores...</p>
      ) : entries.length === 0 ? (
        <p style={{ fontSize: 13, color: "#94a3b8" }}>No scores yet. Sign in and set the first record!</p>
      ) : (
        <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {entries.map((row, idx) => {
            const player = Array.isArray(row.profiles) ? row.profiles[0]?.username : row.profiles?.username;
            return (
              <li
                key={row.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.55rem 0.75rem",
                  background: idx === 0 ? "rgba(56, 189, 248, 0.12)" : "#1e293b",
                  borderRadius: 8,
                  fontSize: 14,
                }}
              >
                <span>
                  <strong style={{ color: "#38bdf8", marginRight: 8 }}>#{idx + 1}</strong>
                  {player ?? "Anonymous"}
                </span>
                <strong style={{ fontVariantNumeric: "tabular-nums" }}>{row.score.toLocaleString()}</strong>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
