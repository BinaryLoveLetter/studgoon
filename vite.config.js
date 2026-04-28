import { defineConfig } from 'vite';

export default defineConfig({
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
        target: 'https://www.runninghub.cn',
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
  },
  envPrefix: 'VITE_',
});
