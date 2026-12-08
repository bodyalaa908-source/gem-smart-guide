import { env } from '../../config/env.js';
import { parseModelOutput } from './parseModelOutput.js';
import { SYSTEM, schemaHint } from './anthropicVision.js';

// Free option: Google Gemini API (free tier, key from https://aistudio.google.com/apikey). Same honesty rules and
// the same parser as the other provider: low confidence => no translation is stored.
export const geminiProvider = {
  name: 'gemini-vision-prototype',
  async analyze({ imageBuffer, mediaType, knownSigns = [] }) {
    const known = knownSigns.map((s) => `${s.gardiner_code}=${s.transliteration || '-'}`).join(', ');
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [
          { inlineData: { mimeType: mediaType, data: imageBuffer.toString('base64') } },
          { text: `Analyse this photograph.\nSigns already in our reviewed dictionary (code=transliteration): ${known || 'none'}.\nReturn JSON in exactly this shape:\n${schemaHint}` },
        ] }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 4096, temperature: 0.2 },
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('gemini API error', res.status, body.slice(0, 500));
      throw new Error(res.status === 429 ? 'Free quota reached, try again in a minute (429)' : res.status === 400 || res.status === 403 ? `Gemini key or model rejected (${res.status})` : `Recognition API error ${res.status}`);
    }
    const json = await res.json();
    const text = (json.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('\n');
    return parseModelOutput(text, env.RECOGNITION_MIN_CONFIDENCE);
  },
};
