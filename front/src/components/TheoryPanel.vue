<script setup>
import { ref } from "vue";
import { ALGO_META, ALGO_KEYS } from "../utils/algoMeta.js";

const selected = ref("naive");

const meta = (key) => ALGO_META[key];

// Dados teóricos de crescimento para visualização
function theoreticalComparisons(algo, n, m = 5) {
  switch (algo) {
    case "naive": return n * m;
    case "kmp": return n + m;
    case "boyerMoore": return Math.max(1, Math.floor(n / m));
    case "rabinKarp": return n + m;
    default: return n;
  }
}

const sizes = [100, 500, 1000, 5000, 10000, 50000, 100000];

function fmt(n) { return Number(n).toLocaleString("pt-BR"); }

const maxTheoretical = Math.max(
  ...sizes.map((n) => Math.max(...ALGO_KEYS.map((k) => theoreticalComparisons(k, n))))
);

function barPct(val) {
  return Math.max(1, (val / maxTheoretical) * 100);
}
</script>

<template>
  <div class="theory-panel">
    <div class="panel-header">
      <h2 class="panel-title">Análise Teórica</h2>
      <p class="panel-desc">Complexidade assintótica e comparação de crescimento entre os algoritmos.</p>
    </div>

    <!-- Seletor de algoritmo -->
    <div class="algo-tabs">
      <button
        v-for="key in ALGO_KEYS"
        :key="key"
        class="algo-tab"
        :class="{ active: selected === key }"
        :style="selected === key ? { borderColor: meta(key).color, color: meta(key).color, background: meta(key).colorAlpha } : {}"
        @click="selected = key"
      >
        {{ meta(key).label }}
      </button>
    </div>

    <!-- Detalhe do algoritmo selecionado -->
    <div class="algo-detail" :style="{ borderColor: meta(selected).color + '44' }">
      <div class="detail-header" :style="{ borderBottomColor: meta(selected).color + '33' }">
        <h3 class="detail-name" :style="{ color: meta(selected).color }">{{ meta(selected).label }}</h3>
        <p class="detail-desc">{{ meta(selected).description }}</p>
      </div>

      <div class="detail-body">
        <div class="complexity-cards">
          <div class="cpx-card">
            <span class="cpx-label">Melhor Caso</span>
            <code class="cpx-val cpx-green">{{ meta(selected).bestCase }}</code>
          </div>
          <div class="cpx-card">
            <span class="cpx-label">Caso Médio</span>
            <code class="cpx-val cpx-blue">{{ meta(selected).averageCase }}</code>
          </div>
          <div class="cpx-card">
            <span class="cpx-label">Pior Caso</span>
            <code class="cpx-val cpx-red">{{ meta(selected).worstCase }}</code>
          </div>
          <div class="cpx-card">
            <span class="cpx-label">Espaço</span>
            <code class="cpx-val cpx-purple">{{ meta(selected).spaceComplexity }}</code>
          </div>
        </div>

        <div class="pros-cons">
          <div class="pros">
            <h4 class="pros-title">✅ Vantagens</h4>
            <ul>
              <li v-for="p in meta(selected).pros" :key="p">{{ p }}</li>
            </ul>
          </div>
          <div class="cons">
            <h4 class="cons-title">❌ Desvantagens</h4>
            <ul>
              <li v-for="c in meta(selected).cons" :key="c">{{ c }}</li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- Tabela de crescimento teórico -->
    <div class="card">
      <h3 class="card-title">📐 Crescimento Teórico de Comparações (padrão m=5)</h3>
      <p class="card-sub">Valores estimados pela fórmula de cada complexidade. Demonstra o comportamento assintótico.</p>

      <div class="growth-grid">
        <div v-for="n in sizes" :key="n" class="growth-col">
          <div class="growth-bars">
            <div
              v-for="key in ALGO_KEYS"
              :key="key"
              class="growth-bar"
              :style="{
                height: barPct(theoreticalComparisons(key, n)) + '%',
                background: meta(key).color,
              }"
              :title="`${meta(key).label}: ${fmt(theoreticalComparisons(key, n))} comparações para n=${fmt(n)}`"
            />
          </div>
          <span class="growth-label">{{ n >= 1000 ? (n / 1000) + 'k' : n }}</span>
        </div>
      </div>

      <!-- Legenda -->
      <div class="legend">
        <div v-for="key in ALGO_KEYS" :key="key" class="legend-item">
          <span class="legend-dot" :style="{ background: meta(key).color }" />
          <span :style="{ color: meta(key).color }">{{ meta(key).label }}</span>
          <code class="legend-cpx">{{ meta(key).worstCase }}</code>
        </div>
      </div>
    </div>

    <!-- Tabela comparativa de complexidades -->
    <div class="card">
      <h3 class="card-title">📋 Comparação Geral de Complexidades</h3>
      <div class="table-wrapper">
        <table class="cpx-table">
          <thead>
            <tr>
              <th>Algoritmo</th>
              <th>Melhor Caso</th>
              <th>Caso Médio</th>
              <th>Pior Caso</th>
              <th>Espaço</th>
              <th>Pré-proc.</th>
              <th>Ideal para</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><span class="dot" style="background: var(--color-naive)" />Naive</td>
              <td class="mono cpx-green">O(n)</td>
              <td class="mono cpx-red">O(n × m)</td>
              <td class="mono cpx-red">O(n × m)</td>
              <td class="mono cpx-green">O(1)</td>
              <td class="mono dim">Nenhum</td>
              <td class="dim">Textos muito curtos, didático</td>
            </tr>
            <tr>
              <td><span class="dot" style="background: var(--color-kmp)" />KMP</td>
              <td class="mono cpx-green">O(n)</td>
              <td class="mono cpx-green">O(n + m)</td>
              <td class="mono cpx-green">O(n + m)</td>
              <td class="mono cpx-blue">O(m)</td>
              <td class="mono dim">Tabela LPS</td>
              <td class="dim">Textos repetitivos, streaming</td>
            </tr>
            <tr>
              <td><span class="dot" style="background: var(--color-boyer)" />Boyer-Moore</td>
              <td class="mono cpx-green">O(n/m)</td>
              <td class="mono cpx-green">O(n)</td>
              <td class="mono cpx-red">O(n × m)</td>
              <td class="mono cpx-blue">O(σ)</td>
              <td class="mono dim">Bad char table</td>
              <td class="dim">Textos grandes, alfabeto amplo</td>
            </tr>
            <tr>
              <td><span class="dot" style="background: var(--color-rabin)" />Rabin-Karp</td>
              <td class="mono cpx-green">O(n + m)</td>
              <td class="mono cpx-green">O(n + m)</td>
              <td class="mono cpx-red">O(n × m)</td>
              <td class="mono cpx-green">O(1)</td>
              <td class="mono dim">Hash inicial</td>
              <td class="dim">Múltiplos padrões, DNA</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="table-note">n = tamanho do texto, m = tamanho do padrão, σ = tamanho do alfabeto</p>
    </div>

    <!-- Notas sobre prática vs teoria -->
    <div class="card insight-card">
      <h3 class="card-title">💡 Teoria vs. Prática</h3>
      <div class="insights">
        <div class="insight">
          <span class="insight-icon">⚡</span>
          <div>
            <strong>Boyer-Moore é frequentemente o mais rápido na prática</strong>, mesmo tendo pior caso O(n×m), porque os saltos do bad character evitam a maior parte do texto em textos naturais com alfabeto grande (texto em inglês/português).
          </div>
        </div>
        <div class="insight">
          <span class="insight-icon">📐</span>
          <div>
            <strong>KMP garante O(n+m) no pior caso</strong> e é excelente para textos com muitas repetições (ex: DNA binário "AABABAB..."), onde Boyer-Moore pode degenerar.
          </div>
        </div>
        <div class="insight">
          <span class="insight-icon">🔢</span>
          <div>
            <strong>Rabin-Karp brilha com múltiplos padrões</strong>: pode buscar k padrões ao mesmo tempo em O(n+m) amortizado usando um conjunto de hashes, algo que os outros algoritmos não fazem nativamente.
          </div>
        </div>
        <div class="insight">
          <span class="insight-icon">🔬</span>
          <div>
            <strong>Naive supera os outros em textos muito curtos</strong> (n &lt; ~20 chars) porque o overhead de pré-processamento dos algoritmos sofisticados supera o custo das comparações extras.
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.theory-panel { display: flex; flex-direction: column; gap: 24px; }
.panel-title { font-size: 1.4rem; font-weight: 700; }
.panel-desc { color: var(--text-secondary); font-size: 0.9rem; margin-top: 4px; }

.algo-tabs { display: flex; gap: 10px; flex-wrap: wrap; }
.algo-tab {
  padding: 9px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  cursor: pointer;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.15s;
}
.algo-tab:hover { color: var(--text-primary); }
.algo-tab.active { font-weight: 700; }

.algo-detail {
  background: var(--bg-card);
  border: 1px solid;
  border-radius: var(--radius-lg);
  overflow: hidden;
}
.detail-header {
  padding: 24px;
  border-bottom: 1px solid;
}
.detail-name { font-size: 1.2rem; font-weight: 700; margin-bottom: 8px; }
.detail-desc { color: var(--text-secondary); font-size: 0.9rem; line-height: 1.6; }
.detail-body { padding: 24px; display: flex; flex-direction: column; gap: 24px; }

.complexity-cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
@media (max-width: 700px) { .complexity-cards { grid-template-columns: 1fr 1fr; } }

.cpx-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.cpx-label { font-size: 0.72rem; font-weight: 600; text-transform: uppercase; color: var(--text-muted); letter-spacing: 0.05em; }
.cpx-val { font-family: "JetBrains Mono", monospace; font-size: 1rem; font-weight: 700; }
.cpx-green { color: var(--accent-green); }
.cpx-blue { color: var(--accent-blue); }
.cpx-red { color: var(--accent-red); }
.cpx-purple { color: var(--accent-purple); }

.pros-cons { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 700px) { .pros-cons { grid-template-columns: 1fr; } }

.pros-title { color: var(--accent-green); font-size: 0.9rem; margin-bottom: 10px; }
.cons-title { color: var(--accent-red); font-size: 0.9rem; margin-bottom: 10px; }
.pros ul, .cons ul { list-style: none; display: flex; flex-direction: column; gap: 6px; }
.pros li, .cons li { color: var(--text-secondary); font-size: 0.85rem; padding-left: 14px; position: relative; }
.pros li::before { content: "•"; position: absolute; left: 0; color: var(--accent-green); }
.cons li::before { content: "•"; position: absolute; left: 0; color: var(--accent-red); }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 24px;
}
.card-title { font-size: 1rem; font-weight: 600; margin-bottom: 6px; }
.card-sub { color: var(--text-muted); font-size: 0.8rem; margin-bottom: 20px; }

/* Growth chart */
.growth-grid {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  height: 180px;
  padding: 0 4px;
  margin-bottom: 20px;
}
.growth-col { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; }
.growth-bars {
  flex: 1;
  width: 100%;
  display: flex;
  align-items: flex-end;
  gap: 2px;
}
.growth-bar {
  flex: 1;
  border-radius: 3px 3px 0 0;
  min-height: 2px;
  transition: height 0.5s ease;
  cursor: help;
}
.growth-bar:hover { opacity: 0.8; }
.growth-label { font-size: 0.72rem; color: var(--text-muted); margin-top: 6px; }

.legend { display: flex; gap: 20px; flex-wrap: wrap; margin-top: 4px; }
.legend-item { display: flex; align-items: center; gap: 6px; font-size: 0.82rem; }
.legend-dot { width: 10px; height: 10px; border-radius: 2px; }
.legend-cpx { font-family: monospace; font-size: 0.75rem; color: var(--text-muted); margin-left: 4px; }

/* Complexity table */
.table-wrapper { overflow-x: auto; }
.cpx-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.cpx-table th {
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 10px 14px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
.cpx-table td { padding: 12px 14px; border-bottom: 1px solid var(--border-subtle); }
.cpx-table tr:last-child td { border-bottom: none; }
.cpx-table tr:hover td { background: var(--bg-card-hover); }

.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 8px; vertical-align: middle; }
.mono { font-family: "JetBrains Mono", monospace; }
.dim { color: var(--text-muted); }
.table-note { color: var(--text-muted); font-size: 0.75rem; margin-top: 12px; }

/* Insights */
.insight-card {}
.insights { display: flex; flex-direction: column; gap: 16px; margin-top: 4px; }
.insight {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 14px;
  font-size: 0.88rem;
  color: var(--text-secondary);
  line-height: 1.6;
}
.insight strong { color: var(--text-primary); }
.insight-icon { font-size: 1.2rem; flex-shrink: 0; margin-top: 1px; }
</style>
