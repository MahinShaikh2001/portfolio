import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mohamad Mahin Shaikh — Applied AI Engineer",
    short_name: "Mahin",
    start_url: "/",
    display: "standalone",
    background_color: "#151211",
    theme_color: "#151211",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
