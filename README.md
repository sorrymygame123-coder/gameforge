# GameForge — 2D & 3D Web Gaming Platform

A full-stack monorepo starter for **GameForge**, powered by **Supabase**, **GitHub Actions**, **Next.js**, **Three.js (3D)**, and **Phaser/Canvas (2D)**.

## Folder Structure
- `supabase/migrations/001_init_schema.sql`: Complete PostgreSQL schema, indexes, and Row-Level Security (RLS) policies.
- `supabase/functions/submit-score/index.ts`: Authoritative Edge Function to validate and submit game scores securely.
- `packages/gameforge-sdk/`: Client SDK (`postMessage` bridge) for games to authenticate, save progress, and submit scores.
- `apps/web/`: Next.js portal storefront, game launcher iframe host, and leaderboard viewer.
- `games/cyber-drift-3d/`: Starter Three.js 3D game integrated with the GameForge SDK.
- `games/pixel-runner-2d/`: Starter HTML5 Canvas 2D arcade game integrated with the GameForge SDK.
- `.github/workflows/`: Automated CI/CD pipelines for GitHub Actions.
