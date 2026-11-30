import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Prepquill",
    short_name: "Prepquill",
    description: "Prepare smarter. Interview better.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#111C32",
    theme_color: "#111C32",
    icons: [
      {
        src: "/prepquill-symbol.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/prepquill-symbol.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
