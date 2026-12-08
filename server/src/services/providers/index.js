import { env } from '../../config/env.js';
import { anthropicProvider } from './anthropicVision.js';
import { geminiProvider } from './geminiVision.js';
import { unavailableProvider } from './unavailable.js';

// RecognitionProvider interface:  { name, analyze({ imageBuffer, mediaType, knownSigns }) -> result }
// Swap or add providers here without touching the pipeline.
// Gemini (free tier) is used when GEMINI_API_KEY is set; Anthropic when only ANTHROPIC_API_KEY is set.
export const getProvider = () => (env.GEMINI_API_KEY ? geminiProvider : env.ANTHROPIC_API_KEY ? anthropicProvider : unavailableProvider);
