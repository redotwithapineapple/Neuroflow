import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Local dev/preview-only mock matching api/publik/status.ts unconfigured mode
 * so testing Sign in with publik against `vite preview` never produces 404s.
 * Has zero effect on production `dist/` builds or Vercel serverless routes.
 */
function publikLocalDevPlugin(): Plugin {
  const mount = (middlewares: {
    use: (path: string, fn: (req: unknown, res: {
      statusCode: number;
      setHeader: (k: string, v: string) => void;
      end: (body: string) => void;
    }) => void) => void;
  }) => {
    middlewares.use("/api/publik/status", (_req, res) => {
      res.statusCode = 200;
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          configured: false,
          state: "unconfigured",
          claimed: false,
          handle: null,
          hasPlan: false,
          remainingPercent: null,
          prepaidRemainingPercent: null,
          resetsAt: null,
          embedUrl: null,
          claimUrl: null,
          planEmbedUrl: null,
          topUpUrl: null,
          message:
            "Sign-in & AI Studio are almost ready — add PUBLIK_APP_TOKEN and PUBLIK_INSTALL_SECRET on Vercel."
        })
      );
    });
    middlewares.use("/api/publik/plan", (_req, res) => {
      res.statusCode = 200;
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          insideUrl: null,
          url: null,
          configured: false
        })
      );
    });
  };

  return {
    name: "publik-local-dev-mock",
    configureServer(server) {
      mount(server.middlewares);
    },
    configurePreviewServer(server) {
      mount(server.middlewares);
    }
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), publikLocalDevPlugin()],
  build: {
    outDir: "dist",
    assetsDir: "assets",
    sourcemap: false,
    emptyOutDir: true
  },
  server: {
    port: 5173,
    strictPort: false
  },
  preview: {
    port: 4173,
    strictPort: false
  }
});
