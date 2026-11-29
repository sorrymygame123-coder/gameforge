export interface GameCatalogItem {
  slug: string;
  title: string;
  description: string;
  dimension: "2D" | "3D";
  engine: string;
  bundleUrl: string;
}

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    slug: "cyber-drift-3d",
    title: "Cyber Drift 3D",
    description: "High-speed neon grid runner powered by Three.js.",
    dimension: "3D",
    engine: "Three.js",
    bundleUrl: "/games/cyber-drift-3d/index.html",
  },
  {
    slug: "pixel-runner-2d",
    title: "Pixel Runner 2D",
    description: "Fast-paced retro obstacle jumper built on HTML5 Canvas.",
    dimension: "2D",
    engine: "HTML5 Canvas",
    bundleUrl: "/games/pixel-runner-2d/index.html",
  },
];

export function getGameBySlug(slug: string): GameCatalogItem | undefined {
  return GAME_CATALOG.find((g) => g.slug === slug);
}
