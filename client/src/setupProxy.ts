import { Application } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

export default function setupProxy(app: Application) {
  app.use(
    '/api', // all React requests starting with /api
    createProxyMiddleware({
      target: 'http://localhost:5000', // backend server
      changeOrigin: true,
    })
  );
}
