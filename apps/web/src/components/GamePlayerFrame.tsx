"use client";

import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";

interface GamePlayerFrameProps {
  gameId: string | null;
  gameSlug: string;
  title: string;
  bundleUrl: string;
  onScoreSubmitted?: () => void;
}

export function GamePlayerFrame({
  gameId,
  gameSlug,
  title,
  bundleUrl,
  onScoreSubmitted,
}: GamePlayerFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [srcDocHtml, setSrcDocHtml] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const isExternalUrl = bundleUrl.startsWith("http://") || bundleUrl.startsWith("https://");

  useEffect(() => {
    setSrcDocHtml(null);
    setLoadError(null);
    if (!isExternalUrl) return;

    let cancelled = false;
    fetch(bundleUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load game bundle (${res.status})`);
        return res.text();
      })
      .then((html) => {
        if (!cancelled) setSrcDocHtml(html);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || "Failed to load game.");
      });

    return () => {
      cancelled = true;
    };
  }, [bundleUrl, isExternalUrl]);

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      const msg = event.data;
      if (!msg) return;

      // Support simple { type: "GAMEFORGE_SCORE", score } format as well as full SDK bridge
      if (msg.type === "GAMEFORGE_SCORE" && typeof msg.score === "number") {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          await supabase.functions.invoke("submit-score", {
            body: { gameSlug, score: msg.score },
          });
          onScoreSubmitted?.();
        }
        return;
      }

      if (msg.source !== "GAMEFORGE_GAME" || !msg.requestId) return;

      const reply = (payload: unknown, error?: string) => {
        iframeRef.current?.contentWindow?.postMessage(
          { requestId: msg.requestId, payload, error },
          "*"
        );
      };

      try {
        const { data: { session } } = await supabase.auth.getSession();

        switch (msg.type) {
          case "GET_PLAYER": {
            if (!session?.user) return reply(null);
            const { data: profile } = await supabase
              .from("profiles")
              .select("id, username")
              .eq("id", session.user.id)
              .single();
            return reply(profile);
          }

          case "SAVE_CLOUD": {
            if (!session?.user) return reply(null, "Not authenticated");
            if (!gameId) return reply(null, "Game not registered in database");
            const { error } = await supabase.from("game_saves").upsert({
              user_id: session.user.id,
              game_id: gameId,
              save_blob: msg.data?.saveBlob ?? {},
              updated_at: new Date().toISOString(),
            });
            if (error) return reply(null, error.message);
            return reply({ success: true });
          }

          case "LOAD_CLOUD": {
            if (!session?.user || !gameId) return reply(null);
            const { data } = await supabase
              .from("game_saves")
              .select("save_blob")
              .eq("user_id", session.user.id)
              .eq("game_id", gameId)
              .single();
            return reply(data?.save_blob ?? null);
          }

          case "SUBMIT_SCORE": {
            if (!session?.access_token) return reply(null, "Sign in to submit scores!");
            const { data, error } = await supabase.functions.invoke("submit-score", {
              body: {
                gameSlug,
                score: msg.data?.score,
                metadata: msg.data?.metadata,
              },
            });
            if (error) return reply(null, error.message);
            onScoreSubmitted?.();
            return reply(data);
          }

          default:
            return reply(null, `Unknown SDK command: ${msg.type}`);
        }
      } catch (err: any) {
        reply(null, err?.message || "Portal bridge error");
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [gameId, gameSlug, onScoreSubmitted]);

  if (loadError) {
    return (
      <div style={{ width: "100%", aspectRatio: "16 / 9", background: "#090d16", color: "#f87171", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem" }}>
        {loadError}
      </div>
    );
  }

  if (isExternalUrl && !srcDocHtml) {
    return (
      <div style={{ width: "100%", aspectRatio: "16 / 9", background: "#090d16", color: "#38bdf8", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
        Loading WebGL / HTML5 engine...
      </div>
    );
  }

  return (
    <div style={{ width: "100%", aspectRatio: "16 / 9", background: "#090d16", borderRadius: 12, overflow: "hidden" }}>
      <iframe
        ref={iframeRef}
        src={isExternalUrl ? undefined : bundleUrl}
        srcDoc={isExternalUrl ? srcDocHtml ?? undefined : undefined}
        title={title}
        sandbox="allow-scripts allow-same-origin allow-pointer-lock"
        style={{ width: "100%", height: "100%", border: "none" }}
      />
    </div>
  );
}
