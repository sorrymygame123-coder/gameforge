"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../lib/supabase";

interface PublishedGame {
  id: string;
  slug: string;
  title: string;
  dimension: string;
  description: string;
  storage_path: string;
  created_at: string;
}

export default function StudioPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Form fields
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [dimension, setDimension] = useState<"2D" | "3D">("2D");
  const [description, setDescription] = useState("");
  const [gameFile, setGameFile] = useState<File | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [myGames, setMyGames] = useState<PublishedGame[]>([]);

  const loadMyGames = async (uid: string) => {
    const { data } = await supabase
      .from("games")
      .select("id, slug, title, dimension, description, storage_path, created_at")
      .eq("creator_id", uid)
      .order("created_at", { ascending: false });

    if (data) setMyGames(data as PublishedGame[]);
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid);
      if (uid) loadMyGames(uid);
      setLoadingAuth(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      setUserId(uid);
      if (uid) loadMyGames(uid);
      else setMyGames([]);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    const autoSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(autoSlug);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;
    if (!gameFile) {
      setStatusMsg({ type: "err", text: "Please select an .html game file to upload." });
      return;
    }

    const cleanSlug = slug.trim().toLowerCase();
    if (cleanSlug.length < 3) {
      setStatusMsg({ type: "err", text: "Game slug must be at least 3 characters." });
      return;
    }

    setPublishing(true);
    setStatusMsg(null);

    try {
      const storagePath = `${userId}/${cleanSlug}-${Date.now()}.html`;
      const sizeMB = Math.max(0.1, Number((gameFile.size / (1024 * 1024)).toFixed(2)));

      // 1. Upload HTML5 game bundle to Supabase Storage
      const { error: uploadErr } = await supabase.storage
        .from("game-builds")
        .upload(storagePath, gameFile, {
          contentType: "text/html",
          upsert: true,
        });

      if (uploadErr) {
        throw new Error(`Storage upload failed: ${uploadErr.message}`);
      }

      const { data: pubData } = supabase.storage.from("game-builds").getPublicUrl(storagePath);

      // 2. Insert metadata into public.games (including required engine & bundle_url columns)
      const { error: dbErr } = await supabase.from("games").insert({
        slug: cleanSlug,
        title: title.trim(),
        dimension: dimension.toLowerCase(),
        engine: dimension === "3D" ? "Three.js" : "HTML5 Canvas",
        bundle_url: pubData.publicUrl,
        description: description.trim() || `A ${dimension} web game created on GameForge.`,
        creator_id: userId,
        storage_path: storagePath,
        download_size_mb: sizeMB,
      });

      if (dbErr) {
        throw new Error(`Database error: ${dbErr.message}`);
      }

      setStatusMsg({
        type: "ok",
        text: `"${title.trim()}" is now live in the GameForge Store!`,
      });
      setTitle("");
      setSlug("");
      setDescription("");
      setGameFile(null);
      await loadMyGames(userId);
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err.message || "Failed to publish game." });
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteGame = async (game: PublishedGame) => {
    if (!userId) return;
    await supabase.storage.from("game-builds").remove([game.storage_path]);
    await supabase.from("games").delete().eq("id", game.id);
    await loadMyGames(userId);
  };

  if (loadingAuth) {
    return (
      <main style={{ maxWidth: 960, margin: "3rem auto", padding: "0 2rem", color: "#475569" }}>
        Loading GameForge Studio...
      </main>
    );
  }

  if (!userId) {
    return (
      <main
        style={{
          maxWidth: 640,
          margin: "4rem auto",
          padding: "2rem",
          background: "#fff",
          borderRadius: 12,
          border: "1px solid #e2e8f0",
          textAlign: "center",
        }}
      >
        <h1 style={{ marginTop: 0 }}>Creator Studio</h1>
        <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
          Sign in or create a GameForge account in the top bar to upload and publish your own 2D and 3D HTML5 games.
        </p>
        <Link
          href="/"
          style={{
            background: "#2563eb",
            color: "#fff",
            padding: "0.65rem 1.25rem",
            borderRadius: 8,
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Back to Store
        </Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem", display: "flex", flexDirection: "column", gap: "2rem" }}>
      <section
        style={{
          background: "#0f172a",
          color: "#f8fafc",
          borderRadius: 16,
          padding: "1.75rem 2rem",
          border: "1px solid #1e293b",
        }}
      >
        <h1 style={{ margin: "0 0 0.4rem", fontSize: "1.75rem" }}>GameForge Creator Studio</h1>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: 14 }}>
          Upload a self-contained HTML5 / Canvas / Three.js game file (<code>.html</code>) to publish it immediately to the GameForge Store and leaderboards.
        </p>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1.75rem", alignItems: "start" }}>
        {/* Upload & Publish Form */}
        <form
          onSubmit={handlePublish}
          style={{
            background: "#fff",
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            padding: "1.5rem",
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Publish a New Game</h2>

          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Game Title</label>
            <input
              type="text"
              placeholder="e.g., Neon Asteroid Blaster"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              required
              style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1" }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>URL Slug</label>
              <input
                type="text"
                placeholder="neon-asteroid-blaster"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
                style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Engine Type</label>
              <select
                value={dimension}
                onChange={(e) => setDimension(e.target.value as "2D" | "3D")}
                style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff" }}
              >
                <option value="2D">2D Canvas</option>
                <option value="3D">3D WebGL</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Description</label>
            <textarea
              rows={3}
              placeholder="Describe controls, objective, and features..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
              Game Build File (<code>.html</code>)
            </label>
            <input
              type="file"
              accept=".html,text/html"
              onChange={(e) => setGameFile(e.target.files?.[0] ?? null)}
              required
              style={{ width: "100%", boxSizing: "border-box", padding: "0.5rem", borderRadius: 8, border: "1px dashed #94a3b8", background: "#f8fafc" }}
            />
            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
              Tip: Post scores to GameForge via <code>window.parent.postMessage(&#123; type: &quot;GAMEFORGE_SCORE&quot;, score &#125;, &quot;*&quot;)</code>.
            </div>
          </div>

          {statusMsg && (
            <div
              style={{
                padding: "0.7rem",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                background: statusMsg.type === "ok" ? "#ecfdf5" : "#fef2f2",
                color: statusMsg.type === "ok" ? "#065f46" : "#991b1b",
                border: `1px solid ${statusMsg.type === "ok" ? "#a7f3d0" : "#fecaca"}`,
              }}
            >
              {statusMsg.text}
            </div>
          )}

          <button
            type="submit"
            disabled={publishing}
            style={{
              background: "#2563eb",
              color: "#fff",
              border: "none",
              padding: "0.75rem",
              borderRadius: 8,
              fontWeight: 700,
              fontSize: 14,
              cursor: publishing ? "wait" : "pointer",
            }}
          >
            {publishing ? "Uploading & Publishing..." : "Publish Game to Store"}
          </button>
        </form>

        {/* Creator's Published Games */}
        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1.5rem" }}>
          <h2 style={{ margin: "0 0 1rem", fontSize: "1.2rem" }}>My Published Games ({myGames.length})</h2>

          {myGames.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>
              You haven&apos;t published any games yet. Upload an <code>.html</code> game on the left to see it live in the store!
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {myGames.map((g) => (
                <div
                  key={g.id}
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
                    <div style={{ fontWeight: 700 }}>
                      {g.title}{" "}
                      <span style={{ fontSize: 11, background: "#eef2ff", color: "#3730a3", padding: "1px 6px", borderRadius: 999 }}>
                        {g.dimension.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      /{g.slug} &bull; Published {new Date(g.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <Link
                      href={`/play/${g.slug}`}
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
                      onClick={() => handleDeleteGame(g)}
                      style={{
                        background: "#fef2f2",
                        color: "#b91c1c",
                        border: "1px solid #fecaca",
                        padding: "0.45rem 0.7rem",
                        borderRadius: 8,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      Delete
                    </button>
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

