import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { createAiGatewayApp } from './aiGateway';

const geminiApiKey = defineSecret('GEMINI_API_KEY');

const app = createAiGatewayApp({
  getGeminiKey: () => geminiApiKey.value() || process.env.GEMINI_API_KEY,
});

export const api = onRequest(
  {
    region: 'us-central1',
    secrets: [geminiApiKey],
    cors: true,
    timeoutSeconds: 60,
    memory: '256MiB',
  },
  app
);
