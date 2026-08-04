import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Thumbnail video diambil langsung dari CDN YouTube, tidak disimpan di
    // repo. Pola dipersempit sampai ke bentuk berkasnya supaya host ini tidak
    // berubah menjadi proxy gambar untuk sembarang URL.
    remotePatterns: [new URL("https://i.ytimg.com/vi/*/mqdefault.jpg")],
  },
};

export default nextConfig;
