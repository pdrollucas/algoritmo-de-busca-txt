import SearchStrategy from "./SearchStrategy.js";

export default class KMPSearch extends SearchStrategy {
  get name() { return "KMP"; }
  get complexity() { return "O(n + m)"; }
  get bestCase() { return "O(n)"; }
  get averageCase() { return "O(n + m)"; }

  /**
   * Constrói a tabela de falha (Longest Proper Prefix which is also Suffix).
   * @param {string} pattern
   * @returns {number[]}
   */
  _buildLPS(pattern) {
    const lps = new Array(pattern.length).fill(0);
    let len = 0;
    let i = 1;

    while (i < pattern.length) {
      if (pattern[i] === pattern[len]) {
        lps[i++] = ++len;
      } else if (len > 0) {
        len = lps[len - 1];
      } else {
        lps[i++] = 0;
      }
    }
    return lps;
  }

  search(text, pattern) {
    const lps = this._buildLPS(pattern);
    let i = 0;
    let j = 0;
    let comparisons = 0;
    const matches = [];

    const start = performance.now();

    while (i < text.length) {
      comparisons++;
      if (pattern[j] === text[i]) {
        i++;
        j++;
      }

      if (j === pattern.length) {
        matches.push(i - j);
        j = lps[j - 1];
      } else if (i < text.length && pattern[j] !== text[i]) {
        j > 0 ? (j = lps[j - 1]) : i++;
      }
    }

    return this._buildResult(text, pattern, {
      matches,
      comparisons,
      time: performance.now() - start,
      extra: { lps },
    });
  }

  *searchStepByStep(text, pattern) {
    const lps = this._buildLPS(pattern);
    let i = 0;
    let j = 0;

    while (i < text.length) {
      const match = pattern[j] === text[i];
      yield { i, j, textChar: text[i], patternChar: pattern[j], match, lps };

      if (match) {
        i++;
        j++;
      }

      if (j === pattern.length) {
        j = lps[j - 1];
      } else if (i < text.length && !match) {
        j > 0 ? (j = lps[j - 1]) : i++;
      }
    }
  }
}
