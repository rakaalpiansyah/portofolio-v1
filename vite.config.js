import { createServer, defineConfig } from 'vite';
import { firstPaint, initialLanguage, playEntrance } from './src/firstPaint.js';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Reuse the React components and translations for both first screens. Templates
// keep the unselected language inert and leave the noscript fallback intact.
function firstScreenPlugin() {
  return {
    name: 'portfolio-first-screen',
    apply: 'build',
    async transformIndexHtml(html, { bundle }) {
      const server = await createServer({
        configFile: false,
        server: { middlewareMode: true, hmr: false, watch: null },
        optimizeDeps: { noDiscovery: true },
        ssr: { noExternal: ['gsap'] },
      });
      try {
        const { render } = await server.ssrLoadModule('/src/entry-server.jsx');
        const screens = ['id', 'en'].map(lang =>
          `<template id="screen-${lang}">${render(lang)}</template>`
        ).join('');
        const styled = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/g, (tag, file) =>
          bundle[file] ? `<style>${bundle[file].source.replaceAll('url(../', 'url(./')}</style>` : tag
        );
        return styled.replace('<div id="root"></div>', root =>
          `${screens}${root}<script>(${firstPaint})(document.getElementById('root'), (${initialLanguage})(), ${playEntrance})</script>`
        );
      } finally {
        await server.close();
      }
    },
  };
}

function agenticAndSeoStaticPlugin() {
  const attachMiddleware = (middlewares) => {
    middlewares.use((req, res, next) => {
      const urlPath = (req.url || '').split('?')[0];

      // Add CORS headers for agentic & SEO discovery files
      if (/\.(json|webmanifest|txt|xml)$/i.test(urlPath) || urlPath.startsWith('/.well-known/')) {
        res.setHeader('Access-Control-Allow-Origin', '*');
        if (urlPath.endsWith('.webmanifest')) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        }

        const publicFile = path.join(process.cwd(), 'public', urlPath);
        if (!fs.existsSync(publicFile)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          res.end('Not Found');
          return;
        }
      }

      next();
    });
  };

  return {
    name: 'agentic-and-seo-static-plugin',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), agenticAndSeoStaticPlugin(), firstScreenPlugin()],
  base: './', // Ensures relative asset paths work anywhere including InfinityFree htdocs
  build: {
    cssCodeSplit: false,
    minify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-gsap': ['gsap'],
        },
      },
    },
  },
});
