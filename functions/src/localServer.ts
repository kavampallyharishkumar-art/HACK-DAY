import { createAiGatewayApp } from './aiGateway';
import * as fs from 'fs';
import * as path from 'path';

// Load local .env if present without extra dependencies
const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex > 0) {
      const key = trimmed.slice(0, eqIndex).trim();
      const val = trimmed.slice(eqIndex + 1).trim();
      if (!(key in process.env)) {
        process.env[key] = val;
      }
    }
  }
}

const port = Number(process.env.PORT || 8080);
const app = createAiGatewayApp();

app.listen(port, () => {
  console.log(`[Mumble AI Gateway] Listening on http://127.0.0.1:${port}`);
  console.log(
    `[Mumble AI Gateway] GEMINI_API_KEY: ${process.env.GEMINI_API_KEY ? 'configured' : 'missing'}`
  );
  console.log(
    `[Mumble AI Gateway] ALLOW_DEMO_AUTH: ${process.env.ALLOW_DEMO_AUTH === 'true' ? 'enabled' : 'disabled'}`
  );
});
