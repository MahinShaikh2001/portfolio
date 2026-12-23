import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mohamad Mahin Shaikh — AI & ML Engineer",
    short_name: "Mahin",
    start_url: "/",
    display: "standalone",
    background_color: "#0c1423",
    theme_color: "#0c1423",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
