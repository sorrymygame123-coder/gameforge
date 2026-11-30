"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function Navbar() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [username, setUsername] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsStandalone(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setInstallPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setInstallPrompt(null);
      }
    } else {
      alert(
        "To install GameForge as an app:\n\n• Chrome / Edge (PC): Click the Install icon in the right side of the address bar.\n• iPhone / iPad (Safari): Tap Share → Add to Home Screen.\n• Android (Chrome): Tap Menu (⋮) → Install app."
      );
    }
  };

  const loadProfile = async (userId: string, fallbackEmail?: string) => {
    setUserEmail(fallbackEmail ?? null);
    const { data } = await supabase
      .from("profiles")
      .select("username")
      .eq("id", userId)
      .single();
    setUsername(data?.username ?? fallbackEmail?.split("@")[0] ?? "Player");
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) loadProfile(session.user.id, session.user.email);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        loadProfile(session.user.id, session.user.email);
      } else {
        setUserEmail(null);
        setUsername(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg(null);

    if (isSignUp) {
      const cleanUser = newUsername.trim();
      if (cleanUser.length < 3 || cleanUser.length > 24) {
        setStatusMsg("Username must be 3-24 characters.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username: cleanUser } },
      });

      if (error) {
        setStatusMsg(error.message);
      } else if (data.session) {
        setShowModal(false);
      } else {
        setStatusMsg("Account created! Check your email to confirm, or sign in.");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setStatusMsg(error.message);
      } else {
        setShowModal(false);
      }
    }

    setLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "1rem 2rem",
          background: "#0f172a",
          color: "#f8fafc",
          borderBottom: "1px solid #1e293b",
          flexWrap: "wrap",
          gap: "0.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <Link href="/" style={{ fontSize: "1.5rem", fontWeight: 800, color: "#fff", textDecoration: "none" }}>
            GameForge
          </Link>
          <nav style={{ display: "flex", alignItems: "center", gap: "1rem", fontSize: 14 }}>
            <Link href="/" style={{ color: "#cbd5e1", textDecoration: "none", fontWeight: 600 }}>
              Store
            </Link>
            <Link href="/profile" style={{ color: "#cbd5e1", textDecoration: "none", fontWeight: 600 }}>
              Profile
            </Link>
            <Link href="/studio" style={{ color: "#cbd5e1", textDecoration: "none", fontWeight: 600 }}>
              Studio
            </Link>
          </nav>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          {!isStandalone && (
            <button
              onClick={handleInstallApp}
              style={{
                background: installPrompt ? "#10b981" : "#1e293b",
                color: installPrompt ? "#042f2e" : "#38bdf8",
                border: "1px solid #38bdf8",
                padding: "0.45rem 0.9rem",
                borderRadius: 8,
                cursor: "pointer",
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              &#11015; Install App
            </button>
          )}

          {userEmail ? (
            <>
              <Link
                href="/profile"
                style={{
                  fontSize: 14,
                  color: "#cbd5e1",
                  textDecoration: "none",
                  background: "#1e293b",
                  padding: "0.45rem 0.85rem",
                  borderRadius: 8,
                }}
              >
                <strong style={{ color: "#38bdf8" }}>{username}</strong>
              </Link>
              <button
                onClick={handleSignOut}
                style={{
                  background: "#334155",
                  color: "#fff",
                  border: "none",
                  padding: "0.45rem 0.9rem",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Sign Out
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setStatusMsg(null);
                setShowModal(true);
              }}
              style={{
                background: "#2563eb",
                color: "#fff",
                border: "none",
                padding: "0.5rem 1rem",
                borderRadius: 8,
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Sign In / Sign Up
            </button>
          )}
        </div>
      </header>

      {showModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(2, 6, 23, 0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
        >
          <form
            onSubmit={handleAuth}
            style={{
              background: "#0f172a",
              color: "#f8fafc",
              border: "1px solid #334155",
              borderRadius: 12,
              padding: "1.5rem",
              width: "100%",
              maxWidth: 380,
              display: "flex",
              flexDirection: "column",
              gap: "0.85rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: "1.25rem" }}>{isSignUp ? "Create GameForge Account" : "Sign In"}</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                style={{ background: "transparent", color: "#94a3b8", border: "none", fontSize: 18, cursor: "pointer" }}
              >
                X
              </button>
            </div>

            {isSignUp && (
              <input
                type="text"
                placeholder="Username (3-24 chars)"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                required
                style={{ padding: "0.6rem", borderRadius: 8, border: "1px solid #334155", background: "#1e293b", color: "#fff" }}
              />
            )}

            <input
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              style={{ padding: "0.6rem", borderRadius: 8, border: "1px solid #334155", background: "#1e293b", color: "#fff" }}
            />

            <input
              type="password"
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              style={{ padding: "0.6rem", borderRadius: 8, border: "1px solid #334155", background: "#1e293b", color: "#fff" }}
            />

            {statusMsg && (
              <div style={{ fontSize: 13, color: "#fbbf24", background: "#1e293b", padding: "0.5rem", borderRadius: 6 }}>
                {statusMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                background: "#2563eb",
                color: "#fff",
                border: "none",
                padding: "0.65rem",
                borderRadius: 8,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {loading ? "Please wait..." : isSignUp ? "Create Account" : "Sign In"}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsSignUp(!isSignUp);
                setStatusMsg(null);
              }}
              style={{ background: "transparent", color: "#38bdf8", border: "none", fontSize: 13, cursor: "pointer" }}
            >
              {isSignUp ? "Already have an account? Sign in" : "New to GameForge? Create an account"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}

