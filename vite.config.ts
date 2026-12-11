import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Dev-only middleware that mounts /api/extract inside Vite's Node dev server
 * so local testing works with both `npm run dev` and `vercel dev`.
 * GEMINI_API_KEY stays strictly on the server side and is never bundled.
 */
function localApiPlugin(mode: string): Plugin {
  return {
    name: 'aduanadoc-local-api',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '');
      if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
      }
      if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
        process.env.GEMINI_MODEL = env.GEMINI_MODEL;
      }

      server.middlewares.use('/api/extract', async (req, res, next) => {
        if (!req.url || (req.url !== '/' && !req.url.startsWith('/?'))) {
          next();
          return;
        }

        try {
          const chunks: Uint8Array[] = [];
          await new Promise<void>((resolve, reject) => {
            req.on('data', (chunk: Uint8Array) => chunks.push(chunk));
            req.on('end', () => resolve());
            req.on('error', reject);
          });

          const rawBody = Buffer.concat(chunks).toString('utf-8');
          const parsedBody = rawBody ? JSON.parse(rawBody) : undefined;

          const mod = await server.ssrLoadModule('/api/extract.ts');
          const handler = mod.default as (
            apiReq: { method?: string; body?: unknown },
            apiRes: {
              status: (code: number) => unknown;
              json: (payload: unknown) => void;
              setHeader: (name: string, value: string) => void;
            }
          ) => Promise<void>;

          const apiRes = {
            setHeader(name: string, value: string) {
              res.setHeader(name, value);
            },
            status(code: number) {
              res.statusCode = code;
              return apiRes;
            },
            json(payload: unknown) {
              if (!res.getHeader('Content-Type')) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(payload));
            },
          };

          await handler({ method: req.method, body: parsedBody }, apiRes);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Error interno en /api/extract.',
            })
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApiPlugin(mode)],
}));
