import { env } from '../../config/env.js';
import { parseModelOutput } from './parseModelOutput.js';

export const SYSTEM = `You help a museum guide read photographs of ancient Egyptian hieroglyphic inscriptions.
Strict rules:
- Report only signs you can actually see. Never guess to complete a text.
- Distinguish sign recognition from transliteration from translation.
- If the image is unclear, partial, weathered, or not an inscription, say so and lower your confidence.
- If you cannot give a reliable translation, set translation_en and translation_ar to null.
- Give each sign a Gardiner sign-list code only if you are sure of it, otherwise null.
- Confidence values are honest probabilities between 0 and 1.
- Respond with ONE JSON object only, no markdown, no commentary.`;

// A concrete example (no comments, no pseudo-types) so the model returns strictly valid JSON.
export const schemaHint = `{
 "inscription_found": true,
 "region": {"x": 0.1, "y": 0.2, "w": 0.6, "h": 0.3},
 "reading_direction": "rtl",
 "symbols": [{"gardiner_code": "G1", "transliteration": "ꜣ", "meaning": null, "confidence": 0.8}],
 "transliteration": null,
 "translation_en": null,
 "translation_ar": null,
 "context_en": null,
 "context_ar": null,
 "overall_confidence": 0.7,
 "quality_warning": null
}
Field notes: region is the inscription's bounding box as fractions (0-1) of the image width/height, or null.
reading_direction is one of "ltr", "rtl", "vertical", "unknown". "symbols" are in reading order; confidence is 0-1.
Use null (not an empty string) for anything you cannot determine. The example values above are placeholders only.`;

export const anthropicProvider = {
  name: 'anthropic-vision-prototype',
  async analyze({ imageBuffer, mediaType, knownSigns = [] }) {
    const known = knownSigns.map((s) => `${s.gardiner_code}=${s.transliteration || '-'}`).join(', ');
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({
        model: env.ANTHROPIC_MODEL,
        max_tokens: 4096,
        system: SYSTEM,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType, data: imageBuffer.toString('base64') } },
            { type: 'text', text: `Analyse this photograph.\nSigns already in our reviewed dictionary (code=transliteration): ${known || 'none'}.\nReturn JSON in exactly this shape:\n${schemaHint}` },
          ],
        }],
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.error('recognition API error', res.status, body.slice(0, 500)); // visible in the server log (bad key, wrong model, quota...)
      throw new Error(res.status === 401 ? 'Recognition API key was rejected (401)' : `Recognition API error ${res.status}`);
    }
    const json = await res.json();
    if (json.stop_reason === 'max_tokens') console.warn('recognition output was cut off (max_tokens)');
    const text = (json.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    return parseModelOutput(text, env.RECOGNITION_MIN_CONFIDENCE);
  },
};
