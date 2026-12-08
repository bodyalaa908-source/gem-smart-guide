// Honest fallback: no recogniser is configured, so nothing is detected and nothing is invented.
export const unavailableProvider = {
  name: 'unavailable',
  async analyze() {
    return {
      available: false, regionBbox: null, direction: 'unknown', symbols: [], transliteration: null,
      translationEn: null, translationAr: null, contextEn: null, contextAr: null,
      overallConfidence: 0, qualityWarning: 'recognition_unavailable',
    };
  },
};
