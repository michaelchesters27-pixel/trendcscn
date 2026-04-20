import { runScan } from './lib/scanner-engine.js';
import { json } from './lib/helpers.js';

export async function handler(event) {
  try {
    const force = event.queryStringParameters?.force === '1';
    const payload = await runScan({ force });
    return json(200, payload);
  } catch (error) {
    return json(500, { ok: false, error: error.message || 'Manual scan failed' });
  }
}
