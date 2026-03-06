const APP_ID = import.meta.env.VITE_PIE_APP_ID;
const APP_SECRET = import.meta.env.VITE_PIE_APP_SECRET;
const API_PATH = '/v1/extra/chat/completions';

async function hmacSha256(secret, message) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomNonce() {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function buildHeaders() {
  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = randomNonce();
  const signStr = `POST\n${API_PATH}\n${timestamp}\n${nonce}\n${APP_ID}`;
  const signature = await hmacSha256(APP_SECRET, signStr);
  return {
    'Content-Type': 'application/json',
    'X-App-Id': APP_ID,
    'X-Timestamp': timestamp.toString(),
    'X-Nonce': nonce,
    'Authorization': `HMAC-SHA256 ${signature}`,
  };
}

export async function chatCompletion(messages, options = {}) {
  const headers = await buildHeaders();
  const res = await fetch('/api/llm', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: options.model || 'gemini-2.5-flash-lite',
      messages,
      temperature: options.temperature ?? 0.9,
      max_tokens: options.maxTokens ?? 300,
    }),
  });

  if (!res.ok) {
    const err = await res.text().catch(() => res.statusText);
    throw new Error(`LLM request failed: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}
