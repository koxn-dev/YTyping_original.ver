import type { MetadataRoute } from "next";

// biome-ignore lint/style/noDefaultExport: Required by Next.js route handler conventions.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FORGE TYPE",
    short_name: "FORGE",
    description: "Industrial typing system",
    start_url: "/",
    display: "standalone",
    background_color: "#151b1e",
    theme_color: "#ff963f",
    icons: [
      {
        src: "/images/logo-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/images/logo-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
