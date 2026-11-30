export interface GameCatalogItem {
  slug: string;
  title: string;
  description: string;
  dimension: "2D" | "3D";
  engine: string;
  bundleUrl: string;
  downloadSizeMB: number;
  version: string;
}

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    slug: "cyber-drift-3d",
    title: "Cyber Drift 3D",
    description: "High-speed neon grid hover-racer powered by Three.js with synthesized audio.",
    dimension: "3D",
    engine: "Three.js",
    bundleUrl: "/games/cyber-drift-3d/index.html",
    downloadSizeMB: 14.2,
    version: "1.2.0",
  },
  {
    slug: "pixel-runner-2d",
    title: "Pixel Runner 2D",
    description: "Fast-paced cyberpunk rooftop runner with double-jump, slide, and combos.",
    dimension: "2D",
    engine: "HTML5 Canvas",
    bundleUrl: "/games/pixel-runner-2d/index.html",
    downloadSizeMB: 4.8,
    version: "1.1.0",
  },
];

export function getGameBySlug(slug: string): GameCatalogItem | undefined {
  return GAME_CATALOG.find((g) => g.slug === slug);
}
