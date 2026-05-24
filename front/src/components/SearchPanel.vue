<script setup>
import { ref, computed } from "vue";
import { api } from "../composables/useApi.js";
import { useTelemetry } from "../composables/useTelemetry.js";
import { getMeta, ALGO_KEYS } from "../utils/algoMeta.js";

const { record } = useTelemetry();

const text = ref("");
const pattern = ref("");
const selectedAlgo = ref("kmp");
const file = ref(null);
const fileName = ref("");
const loading = ref(false);
const error = ref("");
const result = ref(null);

const meta = computed(() => getMeta(selectedAlgo.value));

function onFileChange(e) {
  const f = e.target.files[0];
  if (!f) return;
  file.value = f;
  fileName.value = f.name;
  const reader = new FileReader();
  reader.onload = (ev) => (text.value = ev.target.result);
  reader.readAsText(f);
}

function clearFile() {
  file.value = null;
  fileName.value = "";
  text.value = "";
}

async function execute() {
  if (!text.value.trim() || !pattern.value.trim()) {
    error.value = "Preencha o texto e o padrão antes de executar.";
    return;
  }
  error.value = "";
  loading.value = true;
  result.value = null;
  try {
    const res = await api.search(text.value, pattern.value, selectedAlgo.value);
    result.value = res.result;
    record(res.result, selectedAlgo.value);
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

function fmt(n) {
  return Number(n).toLocaleString("pt-BR");
}
function fmtTime(n) {
  return Number(n).toFixed(4);
}
</script>

<template>
  <div class="search-panel">
    <div class="panel-header">
      <h2 class="panel-title">Busca Individual</h2>
      <p class="panel-desc">Execute um algoritmo específico e inspecione os resultados.</p>
    </div>

    <div class="grid-2">
      <!-- Entrada -->
      <div class="card">
        <h3 class="card-title">Entrada</h3>

        <!-- Upload -->
        <div class="field">
          <label class="label">Arquivo de texto (.txt)</label>
          <div class="file-row">
            <label class="btn btn-ghost file-btn">
              📂 Escolher arquivo
              <input type="file" accept=".txt" @change="onFileChange" hidden />
            </label>
            <span class="file-name">{{ fileName || "Nenhum arquivo" }}</span>
            <button v-if="fileName" class="btn btn-icon" @click="clearFile" title="Remover">✕</button>
          </div>
        </div>

        <!-- Textarea -->
        <div class="field">
          <label class="label">Ou cole o texto diretamente</label>
          <textarea v-model="text" class="textarea" placeholder="Cole o conteúdo aqui..." rows="6" />
          <span class="hint">{{ fmt(text.length) }} caracteres</span>
        </div>

        <!-- Pattern -->
        <div class="field">
          <label class="label">Padrão a buscar</label>
          <input v-model="pattern" type="text" class="input" placeholder="Ex: algorithm" />
        </div>

        <!-- Algoritmo -->
        <div class="field">
          <label class="label">Algoritmo</label>
          <div class="algo-grid">
            <button
              v-for="key in ALGO_KEYS"
              :key="key"
              class="algo-btn"
              :class="{ active: selectedAlgo === key }"
              :style="selectedAlgo === key ? { borderColor: getMeta(key).color, background: getMeta(key).colorAlpha } : {}"
              @click="selectedAlgo = key"
            >
              <span class="algo-dot" :style="{ background: getMeta(key).color }" />
              {{ getMeta(key).label }}
            </button>
          </div>
        </div>

        <button class="btn btn-primary" :disabled="loading" @click="execute">
          <span v-if="loading" class="spinner" />
          {{ loading ? "Executando..." : "▶ Executar" }}
        </button>

        <div v-if="error" class="error-box">⚠ {{ error }}</div>
      </div>

      <!-- Resultado -->
      <div class="card result-card">
        <h3 class="card-title">Resultado</h3>

        <div v-if="!result && !loading" class="empty-state">
          <span class="empty-icon">🔍</span>
          <p>Execute uma busca para ver os resultados</p>
        </div>

        <div v-if="loading" class="empty-state">
          <span class="spinner-lg" />
          <p>Processando...</p>
        </div>

        <div v-if="result" class="result-content">
          <div class="result-badge" :style="{ borderColor: meta.color, color: meta.color }">
            {{ result.algorithm }}
          </div>

          <div class="metrics-grid">
            <div class="metric">
              <span class="metric-label">⏱ Tempo</span>
              <span class="metric-value">{{ fmtTime(result.time) }}<small>ms</small></span>
            </div>
            <div class="metric">
              <span class="metric-label">🔁 Comparações</span>
              <span class="metric-value">{{ fmt(result.comparisons) }}</span>
            </div>
            <div class="metric">
              <span class="metric-label">✅ Ocorrências</span>
              <span class="metric-value accent-green">{{ result.matches.length }}</span>
            </div>
            <div class="metric">
              <span class="metric-label">📐 Texto</span>
              <span class="metric-value">{{ fmt(result.textLength) }}<small>ch</small></span>
            </div>
          </div>

          <div class="complexity-row">
            <span class="badge">Pior caso: {{ result.complexity }}</span>
          </div>

          <div v-if="result.matches.length > 0" class="matches-box">
            <p class="matches-title">Posições das ocorrências:</p>
            <div class="matches-list">
              <span
                v-for="pos in result.matches.slice(0, 50)"
                :key="pos"
                class="match-chip"
              >{{ pos }}</span>
              <span v-if="result.matches.length > 50" class="match-chip more">
                +{{ result.matches.length - 50 }} mais
              </span>
            </div>
          </div>

          <div v-else class="no-matches">
            <span>Padrão não encontrado no texto.</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.search-panel { display: flex; flex-direction: column; gap: 24px; }

.panel-header {}
.panel-title { font-size: 1.4rem; font-weight: 700; color: var(--text-primary); }
.panel-desc { color: var(--text-secondary); font-size: 0.9rem; margin-top: 4px; }

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 900px) { .grid-2 { grid-template-columns: 1fr; } }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.card-title { font-size: 1rem; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }

.field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 0.8rem; font-weight: 500; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; }

.file-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.file-btn { cursor: pointer; }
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
.hint { color: var(--text-muted); font-size: 0.78rem; text-align: right; }

.algo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.algo-btn {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 500;
}
.algo-btn:hover { background: var(--bg-card-hover); color: var(--text-primary); }
.algo-btn.active { color: var(--text-primary); }
.algo-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }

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
  background: linear-gradient(135deg, var(--accent-blue), #6366f1);
  color: #fff;
}
.btn-primary:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(79,142,247,0.4); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-ghost {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  padding: 8px 14px;
  font-size: 0.85rem;
}
.btn-ghost:hover { color: var(--text-primary); border-color: var(--accent-blue); }
.btn-icon {
  background: transparent;
  border: 1px solid var(--border);
  color: var(--text-muted);
  padding: 6px 10px;
  font-size: 0.75rem;
}
.btn-icon:hover { color: var(--accent-red); border-color: var(--accent-red); }

.error-box {
  background: rgba(248,113,113,0.1);
  border: 1px solid rgba(248,113,113,0.3);
  border-radius: var(--radius-sm);
  color: var(--accent-red);
  font-size: 0.85rem;
  padding: 10px 14px;
}

.empty-state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--text-muted);
  min-height: 200px;
}
.empty-icon { font-size: 2.5rem; }

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
.spinner-lg {
  width: 36px;
  height: 36px;
  border: 3px solid var(--border);
  border-top-color: var(--accent-blue);
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.result-content { display: flex; flex-direction: column; gap: 16px; }
.result-badge {
  display: inline-flex;
  align-items: center;
  border: 1px solid;
  border-radius: 999px;
  padding: 4px 14px;
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  align-self: flex-start;
}

.metrics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.metric {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.metric-label { font-size: 0.75rem; color: var(--text-muted); }
.metric-value {
  font-family: "JetBrains Mono", monospace;
  font-size: 1.3rem;
  font-weight: 700;
  color: var(--text-primary);
}
.metric-value small { font-size: 0.65rem; color: var(--text-muted); margin-left: 2px; }
.accent-green { color: var(--accent-green) !important; }

.complexity-row { display: flex; gap: 8px; flex-wrap: wrap; }
.badge {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 999px;
  font-size: 0.75rem;
  color: var(--text-secondary);
  padding: 3px 10px;
}

.matches-box {}
.matches-title { font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 8px; }
.matches-list { display: flex; flex-wrap: wrap; gap: 6px; max-height: 120px; overflow-y: auto; }
.match-chip {
  background: rgba(52,211,153,0.1);
  border: 1px solid rgba(52,211,153,0.25);
  border-radius: 4px;
  color: var(--accent-green);
  font-family: monospace;
  font-size: 0.78rem;
  padding: 2px 7px;
}
.match-chip.more { background: var(--bg-surface); border-color: var(--border); color: var(--text-muted); }

.no-matches {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  color: var(--text-muted);
  font-size: 0.85rem;
  padding: 16px;
  text-align: center;
}
</style>
