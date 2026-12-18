import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Best Kebab",
    short_name: "Best Kebab",
    start_url: "/",
    display: "browser",
    background_color: "#06080e",
    theme_color: "#06080e",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
