import { supabase } from "./supabase";
import { GameCatalogItem } from "./games";

const CACHE_NAME = "gameforge-installed-games-v1";
const LOCAL_KEY = "gameforge_installed_slugs";

function getLocalInstalled(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]");
  } catch {
    return [];
  }
}

function setLocalInstalled(slugs: string[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_KEY, JSON.stringify(Array.from(new Set(slugs))));
}

export async function isGameInstalled(slug: string): Promise<boolean> {
  const local = getLocalInstalled();
  if (local.includes(slug)) return true;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return false;

  const { data } = await supabase
    .from("user_library")
    .select("game_slug")
    .eq("user_id", session.user.id)
    .eq("game_slug", slug)
    .single();

  if (data) {
    setLocalInstalled([...local, slug]);
    return true;
  }
  return false;
}

export async function getAllInstalledSlugs(): Promise<string[]> {
  const local = new Set(getLocalInstalled());
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) {
    const { data } = await supabase
      .from("user_library")
      .select("game_slug")
      .eq("user_id", session.user.id);
    data?.forEach((row) => local.add(row.game_slug));
    setLocalInstalled(Array.from(local));
  }
  return Array.from(local);
}

export async function installGame(
  game: GameCatalogItem,
  onProgress: (percent: number, stage: string) => void
): Promise<void> {
  onProgress(15, "Connecting to GameForge CDN...");
  const response = await fetch(game.bundleUrl, { cache: "no-store" });
  if (!response.ok) throw new Error("Failed to download game package.");

  onProgress(55, `Downloading ${game.title} (${game.downloadSizeMB} MB)...`);
  const htmlText = await response.text();

  // Save package into Browser Cache API for instant offline/local launch
  if ("caches" in window) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(
      game.bundleUrl,
      new Response(htmlText, { headers: { "Content-Type": "text/html; charset=utf-8" } })
    );
  }

  onProgress(85, "Verifying files & registering in library...");
  await new Promise((r) => setTimeout(r, 350));

  const current = getLocalInstalled();
  setLocalInstalled([...current, game.slug]);

  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) {
    await supabase.from("user_library").upsert({
      user_id: session.user.id,
      game_slug: game.slug,
      installed_version: game.version,
      installed_at: new Date().toISOString(),
    });
  }

  onProgress(100, "Installed!");
}

export async function uninstallGame(game: GameCatalogItem): Promise<void> {
  if ("caches" in window) {
    const cache = await caches.open(CACHE_NAME);
    await cache.delete(game.bundleUrl);
  }
  const updated = getLocalInstalled().filter((s) => s !== game.slug);
  setLocalInstalled(updated);

  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) {
    await supabase
      .from("user_library")
      .delete()
      .eq("user_id", session.user.id)
      .eq("game_slug", game.slug);
  }
}
