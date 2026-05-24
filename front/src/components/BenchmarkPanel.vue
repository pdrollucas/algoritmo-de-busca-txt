<script setup>
import { ref, computed } from "vue";
import { api } from "../composables/useApi.js";
import { useTelemetry } from "../composables/useTelemetry.js";
import { getMeta, ALGO_KEYS } from "../utils/algoMeta.js";

const { recordBenchmark } = useTelemetry();

const text = ref("");
const pattern = ref("");
const file = ref(null);
const fileName = ref("");
const loading = ref(false);
const error = ref("");
const results = ref(null);
const textLength = ref(0);

function onFileChange(e) {
  const f = e.target.files[0];
  if (!f) return;
  file.value = f;
  fileName.value = f.name;
  const reader = new FileReader();
  reader.onload = (ev) => {
    text.value = ev.target.result;
  };
  reader.readAsText(f);
}

function clearFile() {
  file.value = null;
  fileName.value = "";
  text.value = "";
}

async function runBenchmark() {
  if (!text.value.trim() || !pattern.value.trim()) {
    error.value = "Preencha o texto e o padrão.";
    return;
  }
  error.value = "";
  loading.value = true;
  results.value = null;
  try {
    let res;
    if (file.value && text.value.length > 50000) {
      res = await api.benchmarkFile(file.value, pattern.value);
    } else {
      res = await api.benchmark(text.value, pattern.value);
    }
    results.value = res.results;
    textLength.value = res.textLength;
    recordBenchmark(res.results);
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

// Classifica por tempo
const ranked = computed(() => {
  if (!results.value) return [];
  return Object.entries(results.value)
    .map(([key, r]) => ({ key, ...r, meta: getMeta(key) }))
    .sort((a, b) => a.time - b.time);
});

const fastest = computed(() => ranked.value[0]?.key);

function fmtTime(n) { return Number(n).toFixed(4); }
function fmt(n) { return Number(n).toLocaleString("pt-BR"); }
function pct(val, max) { return Math.max(4, (val / max) * 100); }

const maxTime = computed(() => Math.max(...(ranked.value.map((r) => r.time) || [1])));
const maxComp = computed(() => Math.max(...(ranked.value.map((r) => r.comparisons) || [1])));
</script>

<template>
  <div class="benchmark-panel">
    <div class="panel-header">
      <h2 class="panel-title">Benchmark Comparativo</h2>
      <p class="panel-desc">Execute todos os algoritmos sobre o mesmo texto e compare desempenho real.</p>
    </div>

    <!-- Controles -->
    <div class="card controls-card">
      <div class="controls-grid">
        <div class="field">
          <label class="label">Arquivo de texto (.txt)</label>
          <div class="file-row">
            <label class="btn btn-ghost file-btn">
              📂 Escolher arquivo
              <input type="file" accept=".txt" @change="onFileChange" hidden />
            </label>
            <span class="file-name">{{ fileName || "Nenhum arquivo" }}</span>
            <button v-if="fileName" class="btn btn-icon" @click="clearFile">✕</button>
          </div>
          <span v-if="text" class="hint">{{ fmt(text.length) }} caracteres carregados</span>
        </div>

        <div class="field">
          <label class="label">Ou cole o texto</label>
          <textarea v-model="text" class="textarea" rows="4" placeholder="Cole o texto aqui..." />
        </div>

        <div class="field">
          <label class="label">Padrão a buscar</label>
          <input v-model="pattern" type="text" class="input" placeholder="Ex: the" />
        </div>

        <div class="run-area">
          <button class="btn btn-primary" :disabled="loading" @click="runBenchmark">
            <span v-if="loading" class="spinner" />
            {{ loading ? "Executando benchmark..." : "⚡ Executar Benchmark" }}
          </button>
          <p class="run-hint">Todos os 4 algoritmos serão executados simultaneamente</p>
        </div>
      </div>

      <div v-if="error" class="error-box">⚠ {{ error }}</div>
    </div>

    <!-- Resultados -->
    <div v-if="results" class="results-section">
      <div class="results-meta">
        <span class="meta-chip">📄 {{ fmt(textLength) }} caracteres</span>
        <span class="meta-chip">🔍 Padrão: "{{ pattern }}"</span>
        <span class="meta-chip winner">🏆 Mais rápido: {{ getMeta(fastest).label }}</span>
      </div>

      <!-- Cards de ranking -->
      <div class="ranking-grid">
        <div
          v-for="(item, idx) in ranked"
          :key="item.key"
          class="rank-card"
          :class="{ winner: idx === 0 }"
          :style="idx === 0 ? { borderColor: item.meta.color } : {}"
        >
          <div class="rank-pos" :style="idx === 0 ? { color: item.meta.color } : {}">
            {{ idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : `#${idx + 1}` }}
          </div>
          <div class="rank-name" :style="{ color: item.meta.color }">{{ item.meta.label }}</div>
          <div class="rank-time">{{ fmtTime(item.time) }}<span>ms</span></div>
          <div class="rank-comps">{{ fmt(item.comparisons) }} comparações</div>
          <div class="rank-matches">{{ fmt(item.matches.length) }} ocorrências</div>
        </div>
      </div>

      <!-- Barras comparativas - Tempo -->
      <div class="card chart-card">
        <h3 class="card-title">⏱ Tempo de Execução</h3>
        <div class="bar-chart">
          <div v-for="item in ranked" :key="item.key + 't'" class="bar-row">
            <span class="bar-label" :style="{ color: item.meta.color }">{{ item.meta.label }}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{ width: pct(item.time, maxTime) + '%', background: item.meta.color }"
              />
            </div>
            <span class="bar-value">{{ fmtTime(item.time) }}ms</span>
          </div>
        </div>
      </div>

      <!-- Barras comparativas - Comparações -->
      <div class="card chart-card">
        <h3 class="card-title">🔁 Número de Comparações</h3>
        <div class="bar-chart">
          <div v-for="item in ranked" :key="item.key + 'c'" class="bar-row">
            <span class="bar-label" :style="{ color: item.meta.color }">{{ item.meta.label }}</span>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{ width: pct(item.comparisons, maxComp) + '%', background: item.meta.color + 'cc' }"
              />
            </div>
            <span class="bar-value">{{ fmt(item.comparisons) }}</span>
          </div>
        </div>
      </div>

      <!-- Tabela completa -->
      <div class="card">
        <h3 class="card-title">📊 Tabela Completa</h3>
        <div class="table-wrapper">
          <table class="results-table">
            <thead>
              <tr>
                <th>Algoritmo</th>
                <th>Tempo (ms)</th>
                <th>Comparações</th>
                <th>Ocorrências</th>
                <th>Complexidade</th>
                <th>Eficiência*</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(item, idx) in ranked" :key="item.key">
                <td>
                  <span class="algo-dot-sm" :style="{ background: item.meta.color }" />
                  {{ item.meta.label }}
                  <span v-if="idx === 0" class="winner-tag">MAIS RÁPIDO</span>
                </td>
                <td class="mono">{{ fmtTime(item.time) }}</td>
                <td class="mono">{{ fmt(item.comparisons) }}</td>
                <td class="mono accent-green">{{ fmt(item.matches.length) }}</td>
                <td class="mono dim">{{ item.complexity }}</td>
                <td class="mono">
                  <span class="eff-bar">
                    <span
                      class="eff-fill"
                      :style="{ width: (100 - pct(item.comparisons, maxComp)) + '%', background: item.meta.color }"
                    />
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="table-note">* Eficiência: inversamente proporcional ao número de comparações</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.benchmark-panel { display: flex; flex-direction: column; gap: 24px; }
.panel-title { font-size: 1.4rem; font-weight: 700; }
.panel-desc { color: var(--text-secondary); font-size: 0.9rem; margin-top: 4px; }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 24px;
}
.card-title { font-size: 1rem; font-weight: 600; margin-bottom: 16px; }

.controls-card {}
.controls-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 800px) { .controls-grid { grid-template-columns: 1fr; } }

.field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 0.78rem; font-weight: 500; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; }
.hint { color: var(--text-muted); font-size: 0.78rem; }

.file-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.file-name { color: var(--text-secondary); font-size: 0.85rem; flex: 1; }

.input, .textarea {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  font-family: inherit;
  font-size: 0.9rem;
  padding: 10px 12px;
  width: 100%;
  resize: vertical;
}
.input:focus, .textarea:focus { border-color: var(--accent-blue); outline: none; }

.run-area { display: flex; flex-direction: column; gap: 8px; justify-content: flex-end; }
.run-hint { color: var(--text-muted); font-size: 0.78rem; }

.btn {
  padding: 11px 20px;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn-primary {
  background: linear-gradient(135deg, #6366f1, var(--accent-purple));
  color: #fff;
}
.btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(167,139,250,0.4); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-ghost { background: var(--bg-surface); border: 1px solid var(--border); color: var(--text-secondary); padding: 8px 14px; font-size: 0.85rem; }
.btn-ghost:hover { color: var(--text-primary); border-color: var(--accent-blue); }
.btn-icon { background: transparent; border: 1px solid var(--border); color: var(--text-muted); padding: 6px 10px; font-size: 0.75rem; }
.btn-icon:hover { color: var(--accent-red); border-color: var(--accent-red); }
.file-btn { cursor: pointer; }

.error-box {
  background: rgba(248,113,113,0.1);
  border: 1px solid rgba(248,113,113,0.3);
  border-radius: var(--radius-sm);
  color: var(--accent-red);
  font-size: 0.85rem;
  padding: 10px 14px;
  margin-top: 12px;
}

.spinner {
  width: 14px; height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.results-section { display: flex; flex-direction: column; gap: 20px; }

.results-meta { display: flex; flex-wrap: wrap; gap: 10px; }
.meta-chip {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 0.82rem;
  color: var(--text-secondary);
  padding: 5px 14px;
}
.meta-chip.winner {
  background: rgba(52,211,153,0.1);
  border-color: rgba(52,211,153,0.3);
  color: var(--accent-green);
  font-weight: 600;
}

.ranking-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
@media (max-width: 900px) { .ranking-grid { grid-template-columns: 1fr 1fr; } }

.rank-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: center;
  transition: transform 0.2s;
}
.rank-card:hover { transform: translateY(-2px); }
.rank-card.winner { background: var(--bg-card-hover); }
.rank-pos { font-size: 1.6rem; }
.rank-name { font-size: 0.95rem; font-weight: 700; }
.rank-time { font-family: monospace; font-size: 1.4rem; font-weight: 700; color: var(--text-primary); }
.rank-time span { font-size: 0.7rem; color: var(--text-muted); margin-left: 2px; }
.rank-comps { font-size: 0.78rem; color: var(--text-secondary); }
.rank-matches { font-size: 0.78rem; color: var(--accent-green); }

.chart-card { }
.bar-chart { display: flex; flex-direction: column; gap: 12px; }
.bar-row { display: grid; grid-template-columns: 110px 1fr 90px; align-items: center; gap: 12px; }
.bar-label { font-size: 0.85rem; font-weight: 600; text-align: right; }
.bar-track { background: var(--bg-surface); border-radius: 4px; height: 24px; overflow: hidden; }
.bar-fill { height: 100%; border-radius: 4px; transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1); }
.bar-value { font-family: monospace; font-size: 0.82rem; color: var(--text-secondary); }

.table-wrapper { overflow-x: auto; }
.results-table { width: 100%; border-collapse: collapse; font-size: 0.88rem; }
.results-table th {
  background: var(--bg-surface);
  color: var(--text-secondary);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  padding: 10px 14px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
.results-table td { padding: 12px 14px; border-bottom: 1px solid var(--border-subtle); vertical-align: middle; }
.results-table tr:last-child td { border-bottom: none; }
.results-table tr:hover td { background: var(--bg-card-hover); }

.algo-dot-sm { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 7px; vertical-align: middle; }
.winner-tag {
  background: rgba(52,211,153,0.15);
  border: 1px solid rgba(52,211,153,0.3);
  border-radius: 999px;
  color: var(--accent-green);
  font-size: 0.65rem;
  font-weight: 700;
  padding: 2px 7px;
  margin-left: 7px;
  vertical-align: middle;
}

.mono { font-family: "JetBrains Mono", monospace; }
.dim { color: var(--text-muted); }
.accent-green { color: var(--accent-green); }

.eff-bar { display: inline-block; width: 80px; height: 8px; background: var(--bg-surface); border-radius: 4px; overflow: hidden; vertical-align: middle; }
.eff-fill { display: block; height: 100%; border-radius: 4px; }

.table-note { color: var(--text-muted); font-size: 0.75rem; margin-top: 12px; }
</style>
