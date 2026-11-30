import { supabase } from "./supabase";

export interface GameCatalogItem {
  id?: string;
  slug: string;
  title: string;
  dimension: "2D" | "3D";
  description: string;
  version: string;
  downloadSizeMB: number;
  entryUrl: string;
  assets: string[];
  isCommunity?: boolean;
  creatorId?: string | null;
  storagePath?: string | null;
}

export const BUILTIN_GAMES: GameCatalogItem[] = [
  {
    slug: "cyber-drift-3d",
    title: "Cyber Drift 3D",
    dimension: "3D",
    description: "High-speed neon synthwave obstacle racer built with Three.js WebGL.",
    version: "1.2.0",
    downloadSizeMB: 4.8,
    entryUrl: "/games/cyber-drift-3d/index.html",
    assets: ["/games/cyber-drift-3d/index.html"],
  },
  {
    slug: "pixel-runner-2d",
    title: "Pixel Runner 2D",
    dimension: "2D",
    description: "Fast-paced retro arcade jumper with double-jump physics and synth audio.",
    version: "1.1.0",
    downloadSizeMB: 1.4,
    entryUrl: "/games/pixel-runner-2d/index.html",
    assets: ["/games/pixel-runner-2d/index.html"],
  },
];

export const GAME_CATALOG = BUILTIN_GAMES;

export async function fetchAllGames(): Promise<GameCatalogItem[]> {
  const { data, error } = await supabase
    .from("games")
    .select("id, slug, title, dimension, description, storage_path, download_size_mb, creator_id")
    .order("created_at", { ascending: false });

  if (error || !data) return BUILTIN_GAMES;

  const builtInSlugs = new Set(BUILTIN_GAMES.map((g) => g.slug));
  const communityGames: GameCatalogItem[] = [];

  for (const row of data) {
    if (builtInSlugs.has(row.slug) || !row.storage_path) continue;
    const { data: pub } = supabase.storage.from("game-builds").getPublicUrl(row.storage_path);
    if (!pub?.publicUrl) continue;

    communityGames.push({
      id: row.id,
      slug: row.slug,
      title: row.title,
      dimension: (row.dimension || "2D").toUpperCase() === "3D" ? "3D" : "2D",
      description: row.description || "Community-created web game on GameForge.",
      version: "1.0.0",
      downloadSizeMB: Number(row.download_size_mb) || 1.2,
      entryUrl: pub.publicUrl,
      assets: [pub.publicUrl],
      isCommunity: true,
      creatorId: row.creator_id ?? null,
      storagePath: row.storage_path,
    });
  }

  return [...BUILTIN_GAMES, ...communityGames];
}

export async function getGameBySlug(slug: string): Promise<GameCatalogItem | null> {
  const all = await fetchAllGames();
  return all.find((g) => g.slug === slug) ?? null;
}
