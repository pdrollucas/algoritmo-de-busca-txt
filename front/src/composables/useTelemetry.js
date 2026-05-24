import { ref, computed } from "vue";

const history = ref([]);

export function useTelemetry() {
  function record(result, algorithm) {
    history.value.push({
      id: Date.now() + Math.random(),
      algorithm,
      time: result.time,
      comparisons: result.comparisons,
      matches: result.matches.length,
      textLength: result.textLength,
      patternLength: result.patternLength,
      timestamp: new Date(),
    });
    // Keep last 500 entries
    if (history.value.length > 500) history.value.shift();
  }

  function recordBenchmark(results) {
    Object.entries(results).forEach(([key, result]) => record(result, key));
  }

  const byAlgorithm = computed(() => {
    const map = {};
    for (const entry of history.value) {
      if (!map[entry.algorithm]) map[entry.algorithm] = [];
      map[entry.algorithm].push(entry);
    }
    return map;
  });

  const stats = computed(() => {
    const result = {};
    for (const [algo, entries] of Object.entries(byAlgorithm.value)) {
      const times = entries.map((e) => e.time);
      const comps = entries.map((e) => e.comparisons);
      result[algo] = {
        count: entries.length,
        avgTime: times.reduce((a, b) => a + b, 0) / times.length,
        minTime: Math.min(...times),
        maxTime: Math.max(...times),
        avgComparisons: comps.reduce((a, b) => a + b, 0) / comps.length,
        totalMatches: entries.reduce((a, e) => a + e.matches, 0),
      };
    }
    return result;
  });

  function clear() {
    history.value = [];
  }

  return { history, byAlgorithm, stats, record, recordBenchmark, clear };
}
