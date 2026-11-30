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
  creator_id: string;
  created_at: string;
}

export default function StudioPage() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  // Create form fields
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [dimension, setDimension] = useState<"2D" | "3D">("3D");
  const [description, setDescription] = useState("");
  const [gameFile, setGameFile] = useState<File | null>(null);

  // Edit / Update state
  const [editingGame, setEditingGame] = useState<PublishedGame | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDimension, setEditDimension] = useState<"2D" | "3D">("3D");
  const [editDescription, setEditDescription] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);

  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [myGames, setMyGames] = useState<PublishedGame[]>([]);

  const loadMyGames = async (uid: string) => {
    const { data } = await supabase
      .from("games")
      .select("id, slug, title, dimension, description, storage_path, creator_id, created_at")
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
    if (!userId || !gameFile) return;

    const cleanSlug = slug.trim().toLowerCase();
    if (cleanSlug.length < 3) {
      setStatusMsg({ type: "err", text: "Game slug must be at least 3 characters." });
      return;
    }

    setBusy(true);
    setStatusMsg(null);

    try {
      const storagePath = `${userId}/${cleanSlug}-${Date.now()}.html`;
      const sizeMB = Math.max(0.1, Number((gameFile.size / (1024 * 1024)).toFixed(2)));

      const { error: uploadErr } = await supabase.storage
        .from("game-builds")
        .upload(storagePath, gameFile, { contentType: "text/html", upsert: true });

      if (uploadErr) throw new Error(`Storage upload failed: ${uploadErr.message}`);

      const { data: pubData } = supabase.storage.from("game-builds").getPublicUrl(storagePath);

      const { error: dbErr } = await supabase.from("games").insert({
        slug: cleanSlug,
        title: title.trim(),
        dimension: dimension.toLowerCase(),
        engine: dimension === "3D" ? "threejs" : "canvas",
        bundle_url: pubData.publicUrl,
        description: description.trim() || `A ${dimension} web game created on GameForge.`,
        creator_id: userId,
        storage_path: storagePath,
        download_size_mb: sizeMB,
      });

      if (dbErr) throw new Error(`Database error: ${dbErr.message}`);

      setStatusMsg({ type: "ok", text: `"${title.trim()}" is now live in the GameForge Store!` });
      setTitle("");
      setSlug("");
      setDescription("");
      setGameFile(null);
      await loadMyGames(userId);
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err.message || "Failed to publish game." });
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (g: PublishedGame) => {
    setEditingGame(g);
    setEditTitle(g.title);
    setEditDimension(g.dimension.toUpperCase() === "3D" ? "3D" : "2D");
    setEditDescription(g.description || "");
    setEditFile(null);
    setStatusMsg(null);
  };

  const handleUpdateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !editingGame || editingGame.creator_id !== userId) return;

    setBusy(true);
    setStatusMsg(null);

    try {
      let nextStoragePath = editingGame.storage_path;
      let nextBundleUrl: string | undefined;
      let nextSizeMB: number | undefined;

      // If creator uploaded a new .html file / updated theme build, replace it in Storage
      if (editFile) {
        nextStoragePath = `${userId}/${editingGame.slug}-${Date.now()}.html`;
        nextSizeMB = Math.max(0.1, Number((editFile.size / (1024 * 1024)).toFixed(2)));

        const { error: upErr } = await supabase.storage
          .from("game-builds")
          .upload(nextStoragePath, editFile, { contentType: "text/html", upsert: true });

        if (upErr) throw new Error(`File update failed: ${upErr.message}`);

        if (editingGame.storage_path) {
          await supabase.storage.from("game-builds").remove([editingGame.storage_path]);
        }

        const { data: pubData } = supabase.storage.from("game-builds").getPublicUrl(nextStoragePath);
        nextBundleUrl = pubData.publicUrl;
      }

      const updatePayload: Record<string, any> = {
        title: editTitle.trim(),
        dimension: editDimension.toLowerCase(),
        engine: editDimension === "3D" ? "threejs" : "canvas",
        description: editDescription.trim(),
        storage_path: nextStoragePath,
      };
      if (nextBundleUrl) updatePayload.bundle_url = nextBundleUrl;
      if (nextSizeMB) updatePayload.download_size_mb = nextSizeMB;

      const { error: dbErr } = await supabase
        .from("games")
        .update(updatePayload)
        .eq("id", editingGame.id)
        .eq("creator_id", userId);

      if (dbErr) throw new Error(`Update failed: ${dbErr.message}`);

      setStatusMsg({ type: "ok", text: `Updated "${editTitle.trim()}" successfully!` });
      setEditingGame(null);
      setEditFile(null);
      await loadMyGames(userId);
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err.message || "Failed to update game." });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteGame = async (game: PublishedGame) => {
    if (!userId || game.creator_id !== userId) return;
    if (!confirm(`Delete "${game.title}" permanently? This cannot be undone.`)) return;

    setBusy(true);
    await supabase.storage.from("game-builds").remove([game.storage_path]);
    await supabase.from("games").delete().eq("id", game.id).eq("creator_id", userId);
    if (editingGame?.id === game.id) setEditingGame(null);
    await loadMyGames(userId);
    setStatusMsg({ type: "ok", text: `Deleted "${game.title}".` });
    setBusy(false);
  };

  if (loadingAuth) {
    return <main style={{ maxWidth: 960, margin: "3rem auto", padding: "0 2rem", color: "#475569" }}>Loading GameForge Studio...</main>;
  }

  if (!userId) {
    return (
      <main style={{ maxWidth: 640, margin: "4rem auto", padding: "2rem", background: "#fff", borderRadius: 12, border: "1px solid #e2e8f0", textAlign: "center" }}>
        <h1 style={{ marginTop: 0 }}>Creator Studio</h1>
        <p style={{ color: "#64748b", marginBottom: "1.5rem" }}>
          Sign in to upload, update, or delete your own 2D and 3D games.
        </p>
        <Link href="/" style={{ background: "#2563eb", color: "#fff", padding: "0.65rem 1.25rem", borderRadius: 8, textDecoration: "none", fontWeight: 600 }}>
          Back to Store
        </Link>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "2rem", display: "flex", flexDirection: "column", gap: "2rem" }}>
      <section style={{ background: "#0f172a", color: "#f8fafc", borderRadius: 16, padding: "1.75rem 2rem", border: "1px solid #1e293b" }}>
        <h1 style={{ margin: "0 0 0.4rem", fontSize: "1.75rem" }}>GameForge Creator Studio</h1>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: 14 }}>
          Publish new HTML5 / Three.js games, update their theme or build files, or delete games you created.
        </p>
      </section>

      {statusMsg && (
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: 10,
            fontSize: 14,
            fontWeight: 600,
            background: statusMsg.type === "ok" ? "#ecfdf5" : "#fef2f2",
            color: statusMsg.type === "ok" ? "#065f46" : "#991b1b",
            border: `1px solid ${statusMsg.type === "ok" ? "#a7f3d0" : "#fecaca"}`,
          }}
        >
          {statusMsg.text}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "1.75rem", alignItems: "start" }}>
        {/* Left Column: Either Edit Game or Publish New Game */}
        {editingGame ? (
          <form onSubmit={handleUpdateGame} style={{ background: "#fff", border: "2px solid #2563eb", borderRadius: 12, padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: "1.2rem", color: "#1d4ed8" }}>Update Game: {editingGame.title}</h2>
              <button type="button" onClick={() => setEditingGame(null)} style={{ background: "#f1f5f9", border: "none", padding: "0.35rem 0.7rem", borderRadius: 6, cursor: "pointer", fontWeight: 600 }}>
                Cancel
              </button>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Game Title</label>
              <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Engine / Dimension</label>
              <select value={editDimension} onChange={(e) => setEditDimension(e.target.value as "2D" | "3D")} style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff" }}>
                <option value="3D">3D WebGL (Three.js)</option>
                <option value="2D">2D Canvas</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Description</label>
              <textarea rows={3} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} required style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
                Replace Game / Theme File (<code>.html</code> — optional)
              </label>
              <input type="file" accept=".html,text/html" onChange={(e) => setEditFile(e.target.files?.[0] ?? null)} style={{ width: "100%", boxSizing: "border-box", padding: "0.5rem", borderRadius: 8, border: "1px dashed #94a3b8", background: "#f8fafc" }} />
            </div>

            <button type="submit" disabled={busy} style={{ background: "#10b981", color: "#fff", border: "none", padding: "0.75rem", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: busy ? "wait" : "pointer" }}>
              {busy ? "Saving Changes..." : "Save Game Update"}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePublish} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Publish a New Game</h2>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Game Title</label>
              <input type="text" placeholder="e.g., Neon Starfighter 3D" value={title} onChange={(e) => handleTitleChange(e.target.value)} required style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "0.75rem" }}>
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>URL Slug</label>
                <input type="text" placeholder="neon-starfighter-3d" value={slug} onChange={(e) => setSlug(e.target.value)} required style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1" }} />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Engine Type</label>
                <select value={dimension} onChange={(e) => setDimension(e.target.value as "2D" | "3D")} style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff" }}>
                  <option value="3D">3D WebGL</option>
                  <option value="2D">2D Canvas</option>
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Description</label>
              <textarea rows={3} placeholder="Describe controls, theme, and objective..." value={description} onChange={(e) => setDescription(e.target.value)} required style={{ width: "100%", boxSizing: "border-box", padding: "0.6rem", borderRadius: 8, border: "1px solid #cbd5e1", fontFamily: "inherit" }} />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>Game Build File (<code>.html</code>)</label>
              <input type="file" accept=".html,text/html" onChange={(e) => setGameFile(e.target.files?.[0] ?? null)} required style={{ width: "100%", boxSizing: "border-box", padding: "0.5rem", borderRadius: 8, border: "1px dashed #94a3b8", background: "#f8fafc" }} />
            </div>

            <button type="submit" disabled={busy} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "0.75rem", borderRadius: 8, fontWeight: 700, fontSize: 14, cursor: busy ? "wait" : "pointer" }}>
              {busy ? "Uploading & Publishing..." : "Publish Game to Store"}
            </button>
          </form>
        )}

        {/* Right Column: Creator's Own Games Only */}
        <section style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "1.5rem" }}>
          <h2 style={{ margin: "0 0 1rem", fontSize: "1.2rem" }}>My Published Games ({myGames.length})</h2>

          {myGames.length === 0 ? (
            <p style={{ color: "#64748b", fontSize: 14, margin: 0 }}>
              You haven&apos;t published any games yet. Only games created by your account appear here for editing or deletion.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              {myGames.map((g) => (
                <div key={g.id} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: "0.9rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {g.title}{" "}
                      <span style={{ fontSize: 11, background: "#eef2ff", color: "#3730a3", padding: "1px 6px", borderRadius: 999 }}>
                        {g.dimension.toUpperCase()}
                      </span>
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                      /{g.slug} &bull; {new Date(g.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <Link href={`/play/${g.slug}`} style={{ background: "#10b981", color: "#fff", padding: "0.45rem 0.8rem", borderRadius: 8, textDecoration: "none", fontSize: 12, fontWeight: 700 }}>
                      Play
                    </Link>
                    <button onClick={() => startEdit(g)} style={{ background: "#eff6ff", color: "#1d4ed8", border: "1px solid #bfdbfe", padding: "0.45rem 0.75rem", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                      Edit / Update
                    </button>
                    <button onClick={() => handleDeleteGame(g)} style={{ background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca", padding: "0.45rem 0.75rem", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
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
