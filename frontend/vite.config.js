import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

const interactiveSpaFallback = () => {
  const rewriteInteractiveRoute = (req, _res, next) => {
    if (req.method !== 'GET') {
      next();
      return;
    }

    const acceptsHtml = req.headers.accept?.includes('text/html');
    const pathname = req.url?.split('?')[0] || '';
    const isInteractiveRoute =
      pathname === '/interactive' ||
      pathname === '/interactive/' ||
      pathname.startsWith('/interactive/');
    const hasFileExtension = /\.[a-z0-9]+$/i.test(pathname);

    if (acceptsHtml && isInteractiveRoute && !hasFileExtension) {
      req.url = '/interactive/index.html';
    }

    next();
  };

  return {
    name: 'interactive-spa-fallback',
    configureServer(server) {
      server.middlewares.use(rewriteInteractiveRoute);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewriteInteractiveRoute);
    }
  };
};

export default defineConfig({
  plugins: [react(), interactiveSpaFallback()],
  server: {
    port: 5173,
    host: true,
    open: true,
    cors: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
        timeout: 10000
      },
      '/health': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      }
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'esbuild',
    target: 'es2020',
    rollupOptions: {
      input: {
        main: path.resolve(rootDir, 'index.html'),
        interactive: path.resolve(rootDir, 'interactive', 'index.html')
      },
      output: {
        chunkFileNames: 'js/[name]-[hash].js',
        entryFileNames: 'js/[name]-[hash].js',
        assetFileNames: (assetInfo) => {
          const info = assetInfo.name.split('.');
          const ext = info[info.length - 1];
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `images/[name]-[hash][extname]`;
          }
          if (/css/i.test(ext)) {
            return `css/[name]-[hash][extname]`;
          }
          return `assets/[name]-[hash][extname]`;
        }
      }
    },
    chunkSizeWarningLimit: 1000
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, 'src'),
      '@components': path.resolve(rootDir, 'src/components'),
      '@hooks': path.resolve(rootDir, 'src/hooks'),
      '@services': path.resolve(rootDir, 'src/services'),
      '@utils': path.resolve(rootDir, 'src/utils'),
      '@public': path.resolve(rootDir, 'public')
    }
  },
  publicDir: 'public',
  css: {
    devSourcemap: false,
    modules: {
      localsConvention: 'camelCaseOnly'
    }
  },
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || '1.1.0'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development')
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'lucide-react', 'three'],
    esbuildOptions: {
      loader: {
        '.js': 'jsx'
      }
    }
  },
  preview: {
    port: 4173,
    host: true,
    open: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      },
      '/health': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false
      }
    }
  },
  esbuild: {
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : []
  },
  assetsInclude: ['**/*.woff', '**/*.woff2', '**/*.ttf'],
  worker: {
    format: 'es'
  },
  base: '/'
});
