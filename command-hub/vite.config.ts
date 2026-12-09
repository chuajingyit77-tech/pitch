import react from "@vitejs/plugin-react";
import type { ProxyOptions } from "vite";
import { defineConfig } from "vite";

/** Rewrite Set-Cookie so HDJ SSO works through the Hub origin. */
function cookieRewriteProxy(target: string): ProxyOptions {
  return {
    target,
    changeOrigin: true,
    configure: (proxy) => {
      proxy.on("proxyRes", (proxyRes) => {
        const raw = proxyRes.headers["set-cookie"];
        if (!raw) return;
        const list = Array.isArray(raw) ? raw : [raw];
        proxyRes.headers["set-cookie"] = list.map((c) =>
          c
            .replace(/;\s*Domain=[^;]*/gi, "")
            .replace(/;\s*Secure/gi, "")
            .replace(/;\s*SameSite=[^;]*/gi, "; SameSite=Lax"),
        );
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5175,
    // Cloudflare quick tunnel / Papu reverse-proxy Host headers
    allowedHosts: true,
    proxy: {
      // Same-origin federation: Hub → SoR APIs (keeps databases separate)
      "/sor/prospek": {
        ...cookieRewriteProxy("http://127.0.0.1:18080"),
        rewrite: (p) => p.replace(/^\/sor\/prospek/, ""),
      },
      "/sor/hdj": {
        ...cookieRewriteProxy("http://127.0.0.1:18081"),
        rewrite: (p) => p.replace(/^\/sor\/hdj/, ""),
      },
      // Optional OS UI decks (when booted)
      "/ui/prospek": {
        target: "http://127.0.0.1:18180",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/ui\/prospek/, ""),
      },
      "/ui/hdj": {
        target: "http://127.0.0.1:18181",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/ui\/hdj/, ""),
      },
    },
  },
});
