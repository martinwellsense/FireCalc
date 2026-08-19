import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');
const app = express();
const port = Number(process.env.PORT) || 3000;

app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.use(express.static(distDir));
// SPA 回退：非 API 的 GET 请求返回 index.html（兼容 Express 4/5 写法）
app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    res.sendFile(path.join(distDir, 'index.html'));
  } else {
    next();
  }
});

app.listen(port, () => {
  console.log(`FIRE 计算器已启动：http://localhost:${port}（需先执行 pnpm build）`);
});
