import React from "react";
import type { Metadata, Viewport } from "next";
import { Navbar } from "../components/Navbar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "GameForge — 2D & 3D Web Gaming Platform",
  description: "Install and play 2D and 3D games powered by Supabase.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "GameForge",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f8fafc", color: "#0f172a", fontFamily: "system-ui, sans-serif" }}>
        <Navbar />
        {children}
      </body>
    </html>
  );
}
