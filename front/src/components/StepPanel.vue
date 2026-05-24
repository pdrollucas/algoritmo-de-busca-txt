<script setup>
import { ref, computed } from "vue";
import { api } from "../composables/useApi.js";
import { getMeta, ALGO_KEYS } from "../utils/algoMeta.js";

const text = ref("abababcabababcabc");
const pattern = ref("ababc");
const selectedAlgo = ref("kmp");

const loading = ref(false);
const error = ref("");
const steps = ref([]);
const currentStep = ref(-1);
const playing = ref(false);
let playInterval = null;

const meta = computed(() => getMeta(selectedAlgo.value));
const step = computed(() => steps.value[currentStep.value] ?? null);

const progress = computed(() => {
  if (!steps.value.length) return 0;
  return Math.round(((currentStep.value + 1) / steps.value.length) * 100);
});

async function loadSteps() {
  if (!text.value || !pattern.value) return;
  error.value = "";
  loading.value = true;
  stopPlay();
  steps.value = [];
  currentStep.value = -1;
  try {
    const res = await api.step(text.value, pattern.value, selectedAlgo.value);
    steps.value = res.steps;
  } catch (e) {
    error.value = e.message;
  } finally {
    loading.value = false;
  }
}

function next() {
  if (currentStep.value < steps.value.length - 1) currentStep.value++;
}
function prev() {
  if (currentStep.value > 0) currentStep.value--;
}
function reset() {
  currentStep.value = -1;
  stopPlay();
}

function startPlay() {
  if (playing.value) return;
  if (currentStep.value === -1) currentStep.value = 0;
  playing.value = true;
  playInterval = setInterval(() => {
    if (currentStep.value >= steps.value.length - 1) {
      stopPlay();
      return;
    }
    currentStep.value++;
  }, 120);
}
function stopPlay() {
  playing.value = false;
  clearInterval(playInterval);
}

// Highlight: mostra o texto com a janela atual marcada
const displayText = computed(() => {
  if (!step.value || !text.value) return text.value;
  const ws = step.value.windowStart ?? step.value.i;
  const m = pattern.value.length;
  return { before: text.value.slice(0, ws), window: text.value.slice(ws, ws + m), after: text.value.slice(ws + m) };
});

const matchCount = computed(() => {
  return steps.value.filter((s) => s.match && s.j === pattern.value.length - 1).length;
});
</script>

<template>
  <div class="step-panel">
    <div class="panel-header">
      <h2 class="panel-title">Visualização Passo a Passo</h2>
      <p class="panel-desc">Acompanhe cada comparação do algoritmo em tempo real. Limitado a textos com até 5.000 caracteres.</p>
    </div>

    <div class="grid-2">
      <!-- Config -->
      <div class="card">
        <h3 class="card-title">Configuração</h3>

        <div class="field">
          <label class="label">Texto</label>
          <textarea v-model="text" class="textarea" rows="4" placeholder="Texto para busca..." />
          <span class="hint">{{ text.length }}/5000 caracteres</span>
        </div>

        <div class="field">
          <label class="label">Padrão</label>
          <input v-model="pattern" type="text" class="input" placeholder="Padrão a buscar..." />
        </div>

        <div class="field">
          <label class="label">Algoritmo</label>
          <div class="algo-row">
            <button
              v-for="key in ALGO_KEYS"
              :key="key"
              class="algo-btn"
              :class="{ active: selectedAlgo === key }"
              :style="selectedAlgo === key ? { borderColor: getMeta(key).color, background: getMeta(key).colorAlpha, color: getMeta(key).color } : {}"
              @click="selectedAlgo = key"
            >
              {{ getMeta(key).label }}
            </button>
          </div>
        </div>

        <button class="btn btn-primary" :disabled="loading || !text || !pattern" @click="loadSteps">
          <span v-if="loading" class="spinner" />
          {{ loading ? "Carregando..." : "🔄 Carregar passos" }}
        </button>

        <div v-if="error" class="error-box">⚠ {{ error }}</div>

        <div v-if="steps.length" class="step-stats">
          <span class="stat">Total de passos: <b>{{ steps.length.toLocaleString() }}</b></span>
          <span class="stat">Passo atual: <b>{{ currentStep + 1 }}</b></span>
        </div>
      </div>

      <!-- Visualizador -->
      <div class="card vis-card">
        <h3 class="card-title">Visualizador</h3>

        <div v-if="!steps.length" class="empty-vis">
          <span>Carregue os passos para começar</span>
        </div>

        <template v-if="steps.length">
          <!-- Barra de progresso -->
          <div class="progress-bar">
            <div class="progress-fill" :style="{ width: progress + '%', background: meta.color }" />
          </div>
          <span class="progress-label">{{ progress }}% — passo {{ Math.max(0, currentStep + 1) }} / {{ steps.length }}</span>

          <!-- Texto com destaque -->
          <div class="text-display">
            <label class="label">Texto</label>
            <div class="text-visual mono">
              <span v-if="typeof displayText === 'string'">{{ displayText }}</span>
              <template v-else>
                <span class="t-before">{{ displayText.before }}</span>
                <span class="t-window" :style="{ background: meta.color + '33', borderColor: meta.color }">{{ displayText.window }}</span>
                <span class="t-after">{{ displayText.after }}</span>
              </template>
            </div>
          </div>

          <!-- Step info -->
          <div v-if="step" class="step-info">
            <div class="step-card" :class="step.match ? 'match' : 'mismatch'">
              <div class="step-row">
                <span class="step-lbl">Posição no texto (i)</span>
                <code>{{ step.i }}</code>
              </div>
              <div class="step-row">
                <span class="step-lbl">Posição no padrão (j)</span>
                <code>{{ step.j }}</code>
              </div>
              <div class="step-row">
                <span class="step-lbl">Caractere do texto</span>
                <code class="char-box" :class="step.match ? 'match' : 'mismatch'">{{ step.textChar }}</code>
              </div>
              <div class="step-row">
                <span class="step-lbl">Caractere do padrão</span>
                <code class="char-box neutral">{{ step.patternChar }}</code>
              </div>
              <div class="step-result" :class="step.match ? 'match' : 'mismatch'">
                {{ step.match ? "✅ Coincidência" : "❌ Divergência" }}
              </div>
            </div>

            <div v-if="step.lps" class="extra-info">
              <span class="extra-lbl">Tabela LPS:</span>
              <code>[ {{ step.lps.join(", ") }} ]</code>
            </div>
            <div v-if="step.hashMatch !== undefined" class="extra-info">
              <span class="extra-lbl">Hash match:</span>
              <code :class="step.hashMatch ? 'match' : 'mismatch'">{{ step.hashMatch ? "SIM" : "NÃO" }}</code>
            </div>
          </div>

          <!-- Controles -->
          <div class="controls">
            <button class="ctrl-btn" :disabled="currentStep <= 0" @click="reset">⏮</button>
            <button class="ctrl-btn" :disabled="currentStep <= 0" @click="prev">⏪</button>
            <button class="ctrl-btn play" :style="{ borderColor: meta.color }" @click="playing ? stopPlay() : startPlay()">
              {{ playing ? "⏸" : "▶" }}
            </button>
            <button class="ctrl-btn" :disabled="currentStep >= steps.length - 1" @click="next">⏩</button>
            <button class="ctrl-btn" :disabled="currentStep >= steps.length - 1" @click="currentStep = steps.length - 1">⏭</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.step-panel { display: flex; flex-direction: column; gap: 24px; }
.panel-title { font-size: 1.4rem; font-weight: 700; }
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
  gap: 16px;
}
.card-title { font-size: 1rem; font-weight: 600; }

.field { display: flex; flex-direction: column; gap: 6px; }
.label { font-size: 0.78rem; font-weight: 500; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.05em; }
.hint { color: var(--text-muted); font-size: 0.75rem; text-align: right; }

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

.algo-row { display: flex; gap: 8px; flex-wrap: wrap; }
.algo-btn {
  padding: 7px 13px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  cursor: pointer;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 500;
}
.algo-btn:hover { color: var(--text-primary); }
.algo-btn.active { font-weight: 700; }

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
.btn-primary { background: linear-gradient(135deg, var(--accent-blue), #6366f1); color: #fff; }
.btn-primary:hover:not(:disabled) { transform: translateY(-1px); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

.spinner {
  width: 14px; height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }

.error-box {
  background: rgba(248,113,113,0.1);
  border: 1px solid rgba(248,113,113,0.3);
  border-radius: var(--radius-sm);
  color: var(--accent-red);
  font-size: 0.85rem;
  padding: 10px 14px;
}

.step-stats { display: flex; gap: 16px; flex-wrap: wrap; }
.stat { font-size: 0.82rem; color: var(--text-secondary); }
.stat b { color: var(--text-primary); }

.vis-card {}
.empty-vis {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-muted);
  min-height: 200px;
  font-size: 0.9rem;
}

.progress-bar { height: 4px; background: var(--bg-surface); border-radius: 2px; overflow: hidden; }
.progress-fill { height: 100%; border-radius: 2px; transition: width 0.2s ease; }
.progress-label { font-size: 0.75rem; color: var(--text-muted); }

.text-display { display: flex; flex-direction: column; gap: 6px; }
.text-visual {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-family: "JetBrains Mono", monospace;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  padding: 10px 12px;
  word-break: break-all;
  line-height: 1.8;
}
.mono { font-family: "JetBrains Mono", monospace; }
.t-before { color: var(--text-muted); }
.t-window {
  border: 1px solid;
  border-radius: 3px;
  padding: 0 1px;
  color: var(--text-primary);
}
.t-after { color: var(--text-muted); }

.step-info { display: flex; flex-direction: column; gap: 10px; }
.step-card {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: border-color 0.2s;
}
.step-card.match { border-color: rgba(52,211,153,0.4); }
.step-card.mismatch { border-color: rgba(248,113,113,0.3); }

.step-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.83rem; }
.step-lbl { color: var(--text-secondary); }
.step-row code { font-family: monospace; font-size: 0.9rem; color: var(--text-primary); }

.char-box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  font-family: monospace;
  font-size: 1rem;
  font-weight: 700;
  border: 1px solid;
}
.char-box.match { background: rgba(52,211,153,0.15); border-color: rgba(52,211,153,0.4); color: var(--accent-green); }
.char-box.mismatch { background: rgba(248,113,113,0.12); border-color: rgba(248,113,113,0.3); color: var(--accent-red); }
.char-box.neutral { background: var(--bg-card); border-color: var(--border); color: var(--text-primary); }

.step-result {
  text-align: center;
  font-size: 0.9rem;
  font-weight: 700;
  padding: 6px;
  border-radius: var(--radius-sm);
}
.step-result.match { background: rgba(52,211,153,0.1); color: var(--accent-green); }
.step-result.mismatch { background: rgba(248,113,113,0.08); color: var(--accent-red); }

.extra-info {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-sm);
  padding: 8px 12px;
  overflow-x: auto;
}
.extra-lbl { color: var(--text-muted); flex-shrink: 0; }
.extra-info code { font-family: monospace; color: var(--accent-purple); }
.extra-info code.match { color: var(--accent-green); }
.extra-info code.mismatch { color: var(--accent-red); }

.controls { display: flex; gap: 8px; justify-content: center; }
.ctrl-btn {
  width: 44px;
  height: 44px;
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  color: var(--text-primary);
  cursor: pointer;
  font-size: 1rem;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s;
}
.ctrl-btn:hover:not(:disabled) { background: var(--bg-card-hover); border-color: var(--accent-blue); }
.ctrl-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.ctrl-btn.play { width: 52px; height: 52px; font-size: 1.2rem; }
</style>
