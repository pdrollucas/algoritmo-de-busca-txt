import SearchStrategy from "./SearchStrategy.js";

export default class BoyerMooreSearch extends SearchStrategy {
  get name() { return "Boyer-Moore"; }
  get complexity() { return "O(n × m)"; }
  get bestCase() { return "O(n / m)"; }
  get averageCase() { return "O(n)"; }

  /**
   * Tabela de Bad Character: último índice de cada caractere no padrão.
   */
  _buildBadChar(pattern) {
    const table = new Map();
    for (let i = 0; i < pattern.length; i++) {
      table.set(pattern[i], i);
    }
    return table;
  }

  search(text, pattern) {
    const n = text.length;
    const m = pattern.length;
    const badChar = this._buildBadChar(pattern);
    let s = 0;
    let comparisons = 0;
    const matches = [];

    const start = performance.now();

    while (s <= n - m) {
      let j = m - 1;

      while (j >= 0 && pattern[j] === text[s + j]) {
        comparisons++;
        j--;
      }

      if (j < 0) {
        matches.push(s);
        s += m - (badChar.has(text[s + m]) ? badChar.get(text[s + m]) : -1);
      } else {
        comparisons++;
        const shift = j - (badChar.has(text[s + j]) ? badChar.get(text[s + j]) : -1);
        s += Math.max(1, shift);
      }
    }

    return this._buildResult(text, pattern, {
      matches,
      comparisons,
      time: performance.now() - start,
      extra: { badChar: Object.fromEntries(badChar) },
    });
  }

  *searchStepByStep(text, pattern) {
    const n = text.length;
    const m = pattern.length;
    const badChar = this._buildBadChar(pattern);
    let s = 0;

    while (s <= n - m) {
      let j = m - 1;

      while (j >= 0) {
        const match = pattern[j] === text[s + j];
        yield { i: s + j, j, textChar: text[s + j], patternChar: pattern[j], match, windowStart: s };
        if (!match) break;
        j--;
      }

      if (j < 0) {
        s += m - (badChar.has(text[s + m]) ? badChar.get(text[s + m]) : -1);
      } else {
        const shift = j - (badChar.has(text[s + j]) ? badChar.get(text[s + j]) : -1);
        s += Math.max(1, shift);
      }
    }
  }
}
