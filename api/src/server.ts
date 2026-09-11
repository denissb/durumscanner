import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { validateApiKey } from './middleware/apiKey';
import { errorHandler } from './middleware/errorHandler';
import placesRouter from './routes/places';

const app = express();

app.use(cors());
app.use(express.json());

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', env: config.nodeEnv });
});

app.use('/api/places', validateApiKey, placesRouter);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`DurumScanner API running on port ${config.port}`);
});
