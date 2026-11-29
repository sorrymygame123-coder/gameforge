import React from "react";
import { Navbar } from "../components/Navbar";

export const metadata = {
  title: "GameForge - 2D & 3D Web Gaming Platform",
  description: "Play and build 2D and 3D browser games powered by Supabase.",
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
