import { defineConfig } from 'vite';
import { resolve, normalize } from 'path';

const SRC_DIR = normalize(resolve(__dirname, 'js'));

function stripBomPlugin() {
  return {
    name: 'strip-bom',
    enforce: 'pre',
    transform(code, id) {
      if (!normalize(id).startsWith(SRC_DIR)) return null;
      if (code.charCodeAt(0) === 0xFEFF) {
        return { code: code.replace(/^\uFEFF+/, ''), map: null };
      }
      return null;
    },
  };
}

export default defineConfig({
  resolve: {
    alias: {
      preact: resolve(__dirname, 'node_modules/preact'),
    },
  },
  plugins: [stripBomPlugin()],
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/proxy/deepseek': {
        target: 'https://api.deepseek.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/deepseek/, ''),
      },
      '/proxy/glm': {
        target: 'https://open.bigmodel.cn/api/paas',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/glm/, ''),
      },
      '/proxy/qwen': {
        target: 'https://dashscope.aliyuncs.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/qwen/, ''),
      },
      '/proxy/openai': {
        target: 'https://api.openai.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/openai/, ''),
      },
      '/proxy/minimax': {
        target: 'https://api.minimaxi.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/minimax/, ''),
      },
      '/proxy/moonshot': {
        target: 'https://api.moonshot.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/moonshot/, ''),
      },
      '/proxy/runninghub': {
        target: 'https://www.runninghub.ai',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/runninghub/, ''),
      },
      '/proxy/llm': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/proxy\/llm/, ''),
        bypass: (req, res, options) => {
          const referer = req.headers.referer || '';
          const url = new URL(req.url, referer || 'http://localhost:3000');
          const target = url.searchParams.get('target');
          if (target) {
            try {
              const parsed = new URL(target);
              const allowed = ['https://api.deepseek.com', 'https://open.bigmodel.cn', 'https://dashscope.aliyuncs.com', 'https://api.openai.com', 'https://api.minimaxi.com', 'https://api.moonshot.cn'];
              if (!allowed.some(base => target.startsWith(base))) {
                res.statusCode = 403;
                res.end('SSRF: target not allowed');
                return false;
              }
              if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1' || parsed.hostname.startsWith('192.168.') || parsed.hostname.startsWith('10.') || parsed.hostname.startsWith('172.')) {
                res.statusCode = 403;
                res.end('SSRF: private IP not allowed');
                return false;
              }
            } catch {
              res.statusCode = 400;
              res.end('Invalid target URL');
              return false;
            }
            options.target = target;
            return path.replace(/^\/proxy\/llm/, '');
          }
        },
      },
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.info', 'console.debug'],
        passes: 1,
      },
      mangle: {
        safari10: true,
      },
      format: {
        comments: false,
      },
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('/preact/') || id.includes('/htm/') || id.includes('@preact/')) return 'vendor-preact';
            if (id.includes('jspdf')) return 'vendor-jspdf';
            if (id.includes('html2canvas')) return 'vendor-html2canvas';
            if (id.includes('purify') || id.includes('dompurify')) return 'vendor-purify';
            if (id.includes('bcryptjs')) return 'vendor-bcrypt';
            if (id.includes('jsonwebtoken')) return 'vendor-jwt';
            if (id.includes('stripe')) return 'vendor-stripe';
            return 'vendor';
          }
          if (id.includes('/js/render/renderUtils.js')) return 'app-utils-core';
          if (id.includes('/js/components/PipelineProgressBar') || 
              id.includes('/js/components/AppearanceConsistencyChecker') ||
              id.includes('/js/components/PipelinePanel') ||
              id.includes('/js/components/CharacterCard') ||
              id.includes('/js/components/CharacterBible')) return 'app-components-ui';
          if (id.includes('/js/render/renderShortDramaAgent.js')) return 'app-agent-ui';
          
          if (id.includes('/js/pipeline/') ||
              id.includes('/js/agents/') ||
              id.includes('/js/automation.js')) return 'app-pipeline';
          if (id.includes('/js/store/')) return 'app-store';
          // llm/compose/ai chunk — imported by both app-render and app-pipeline
          if (id.includes('/js/llm.js') ||
              id.includes('/js/compose.js') ||
              id.includes('/js/ai/')) return 'app-ai-media';
          if (id.includes('/js/comic/comicExport.js')) return 'app-comic-export';
          if (id.includes('/js/comic/')) return 'app-comic';
          if (id.includes('/js/handlers/handlersSeries.js')) return 'app-series';
          if (id.includes('/js/render/renderProductImages.js')) return 'app-render-product';
          if (id.includes('/js/render/')) return 'app-render';
          // handlers that are imported by both app-render and app-pipeline
          if (id.includes('/js/handlers/')) return 'app-handlers';
          if (id.includes('/js/utils/eventEmitter') || 
              id.includes('/js/utils/errorHandler') || 
              id.includes('/js/utils/characterTemplate') ||
              id.includes('/js/utils/taskFactory')) return 'app-utils-core';
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        entryFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]',
      },
    },
    chunkSizeWarningLimit: 500,
    reportCompressed: true,
  },
  envPrefix: 'VITE_',
});
