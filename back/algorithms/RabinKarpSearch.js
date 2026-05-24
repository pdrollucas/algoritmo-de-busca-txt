import SearchStrategy from "./SearchStrategy.js";

const BASE = 256;
const PRIME = 101;

export default class RabinKarpSearch extends SearchStrategy {
  get name() { return "Rabin-Karp"; }
  get complexity() { return "O(n × m)"; }
  get bestCase() { return "O(n + m)"; }
  get averageCase() { return "O(n + m)"; }

  search(text, pattern) {
    const n = text.length;
    const m = pattern.length;
    let comparisons = 0;
    const matches = [];

    // Pré-calcula h = BASE^(m-1) % PRIME
    let h = 1;
    for (let i = 0; i < m - 1; i++) h = (h * BASE) % PRIME;

    // Hashes iniciais do padrão e da janela
    let pHash = 0;
    let tHash = 0;
    for (let i = 0; i < m; i++) {
      pHash = (BASE * pHash + pattern.charCodeAt(i)) % PRIME;
      tHash = (BASE * tHash + text.charCodeAt(i)) % PRIME;
    }

    const start = performance.now();

    for (let i = 0; i <= n - m; i++) {
      if (pHash === tHash) {
        // Hash match: verificação caractere a caractere (evita falsos positivos)
        let j = 0;
        while (j < m) {
          comparisons++;
          if (text[i + j] !== pattern[j]) break;
          j++;
        }
        if (j === m) matches.push(i);
      }

      // Desliza a janela (rolling hash)
      if (i < n - m) {
        tHash = (BASE * (tHash - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % PRIME;
        if (tHash < 0) tHash += PRIME;
      }
    }

    return this._buildResult(text, pattern, {
      matches,
      comparisons,
      time: performance.now() - start,
      extra: { base: BASE, prime: PRIME },
    });
  }

  *searchStepByStep(text, pattern) {
    const n = text.length;
    const m = pattern.length;

    let h = 1;
    for (let i = 0; i < m - 1; i++) h = (h * BASE) % PRIME;

    let pHash = 0;
    let tHash = 0;
    for (let i = 0; i < m; i++) {
      pHash = (BASE * pHash + pattern.charCodeAt(i)) % PRIME;
      tHash = (BASE * tHash + text.charCodeAt(i)) % PRIME;
    }

    for (let i = 0; i <= n - m; i++) {
      if (pHash === tHash) {
        for (let j = 0; j < m; j++) {
          const match = text[i + j] === pattern[j];
          yield { i: i + j, j, textChar: text[i + j], patternChar: pattern[j], match, windowStart: i, hashMatch: true };
          if (!match) break;
        }
      } else {
        yield { i, j: 0, textChar: text[i], patternChar: pattern[0], match: false, windowStart: i, hashMatch: false };
      }

      if (i < n - m) {
        tHash = (BASE * (tHash - text.charCodeAt(i) * h) + text.charCodeAt(i + m)) % PRIME;
        if (tHash < 0) tHash += PRIME;
      }
    }
  }
}
