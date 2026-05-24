import SearchStrategy from "./SearchStrategy.js";

export default class NaiveSearch extends SearchStrategy {
  get name() { return "Naive"; }
  get complexity() { return "O(n × m)"; }
  get bestCase() { return "O(n)"; }
  get averageCase() { return "O(n × m)"; }

  search(text, pattern) {
    const n = text.length;
    const m = pattern.length;
    let comparisons = 0;
    const matches = [];

    const start = performance.now();

    for (let i = 0; i <= n - m; i++) {
      let j = 0;
      while (j < m) {
        comparisons++;
        if (text[i + j] !== pattern[j]) break;
        j++;
      }
      if (j === m) matches.push(i);
    }

    return this._buildResult(text, pattern, {
      matches,
      comparisons,
      time: performance.now() - start,
    });
  }

  *searchStepByStep(text, pattern) {
    const n = text.length;
    const m = pattern.length;

    for (let i = 0; i <= n - m; i++) {
      let j = 0;
      while (j < m) {
        const match = text[i + j] === pattern[j];
        yield { i, j, textChar: text[i + j], patternChar: pattern[j], match, windowStart: i };
        if (!match) break;
        j++;
      }
    }
  }
}
