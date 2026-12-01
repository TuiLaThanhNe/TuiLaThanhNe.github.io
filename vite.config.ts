import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * Phục vụ dev.html ở đường dẫn gốc khi chạy `vite dev` và xuất bản
 * `index.html` hoàn chỉnh (1 file duy nhất) ra thư mục gốc sau khi build.
 */
function singleRootHtmlPlugin(): Plugin {
  return {
    name: 'single-root-html',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/dev.html';
        }
        next();
      });
    },
    closeBundle() {
      const distDir = path.resolve(rootDir, 'dist');
      const builtDevHtml = path.join(distDir, 'dev.html');
      const distIndexHtml = path.join(distDir, 'index.html');
      const rootIndexHtml = path.resolve(rootDir, 'index.html');

      if (fs.existsSync(builtDevHtml)) {
        fs.renameSync(builtDevHtml, distIndexHtml);
      }
      if (fs.existsSync(distIndexHtml)) {
        const html = fs
          .readFileSync(distIndexHtml, 'utf8')
          .replace(/\.\/manifest-[A-Za-z0-9_-]+\.webmanifest/g, './manifest.webmanifest');
        fs.writeFileSync(distIndexHtml, html, 'utf8');
        fs.copyFileSync(distIndexHtml, rootIndexHtml);
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), viteSingleFile(), singleRootHtmlPlugin()],
  build: {
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      input: path.resolve(rootDir, 'dev.html'),
    },
  },
});
