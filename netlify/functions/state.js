import { readState } from './lib/scanner-engine.js';
import { json } from './lib/helpers.js';

export async function handler() {
  try {
    const payload = await readState();
    return json(200, payload);
  } catch (error) {
    return json(500, { ok: false, error: error.message || 'State failed' });
  }
}
