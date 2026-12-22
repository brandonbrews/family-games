// US dollars per million tokens, from Anthropic's price list in December 2026.
export const MODELS = {
  "claude-opus-5-6": { name: "Claude Opus 5.6 (best games)", input: 4, output: 20 },
  "claude-sonnet-5-6": { name: "Claude Sonnet 5.6 (half the price)", input: 2, output: 10 },
};
const HIGHEST = MODELS["claude-opus-5-6"];

/** A model outside the list, such as a fallback, is counted at the highest listed price or above. */
const priceOf = (model) => MODELS[model] || { input: HIGHEST.input * 1.25, output: HIGHEST.output * 1.25 };

export function costOf(model, usage) {
  const attempts = usage.iterations?.length ? usage.iterations : [usage];
  return attempts.reduce((sum, u) => {
    const price = priceOf(u.model || model);
    const input = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) * 1.25 + (u.cache_read_input_tokens || 0) * 0.1;
    return sum + (input * price.input + (u.output_tokens || 0) * price.output) / 1e6;
  }, 0);
}

/** For a build that broke off before its real usage arrived. Leans high. */
export function guessCost(model, inputChars, outputChars) {
  return costOf(model, { input_tokens: inputChars / 3, output_tokens: outputChars / 2.5 + 2000 });
}
