import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../.env') });
import express from 'express';
import cors from 'cors';
import compileRouter from './routes/compile.js';
import leanRouter from './routes/lean.js';
import nudgeRouter from './routes/nudge.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/compile', compileRouter);
app.use('/api/lean', leanRouter);
app.use('/api/nudge', nudgeRouter);

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log(`Semantic Bridge server running on :${PORT}`));
