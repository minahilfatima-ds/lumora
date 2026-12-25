import mongoose from 'mongoose';
import { app } from './app.js';
import { env } from './config/env.js';

mongoose.connect(env.mongoUri)
  .then(() => app.listen(env.port, () => console.log(`LUMORA API on http://localhost:${env.port}`)))
  .catch((e) => { console.error('Could not connect to MongoDB:', e.message); process.exit(1); });
