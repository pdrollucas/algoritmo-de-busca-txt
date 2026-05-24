<script setup>
import { computed } from "vue";
import { useTelemetry } from "../composables/useTelemetry.js";
import { getMeta, ALGO_KEYS } from "../utils/algoMeta.js";

const { history, stats, byAlgorithm, clear } = useTelemetry();

const totalExecutions = computed(() => history.value.length);
const hasData = computed(() => totalExecutions.value > 0);

function fmt(n) { return Number(n || 0).toLocaleString("pt-BR"); }
function fmtTime(n) { return Number(n || 0).toFixed(3); }

// Timeline dos últimos 30 registros
const timeline = computed(() => history.value.slice(-30).reverse());

// Sparkline: largura relativa a barras do timeline
const maxTimeInTimeline = computed(() =>
  Math.max(...timeline.value.map((e) => e.time), 0.001)
);

function timelinePct(t) {
  return Math.max(3, (t / maxTimeInTimeline.value) * 100);
}
</script>

<template>
  <div class="dashboard">
    <div class="panel-header">
      <div class="header-row">
        <div>
          <h2 class="panel-title">Dashboard de Observabilidade</h2>
          <p class="panel-desc">Métricas e traces coletados em tempo real durante a sessão.</p>
        </div>
        <button v-if="hasData" class="btn btn-danger-ghost" @click="clear">🗑 Limpar histórico</button>
      </div>
    </div>

    <!-- Empty state -->
    <div v-if="!hasData" class="empty-dashboard">
      <div class="empty-icon">📊</div>
      <h3>Nenhum dado coletado ainda</h3>
      <p>Execute buscas ou benchmarks nas outras abas para popular o dashboard.</p>
    </div>

    <template v-else>
      <!-- KPI cards -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Total de Execuções</span>
          <span class="kpi-value">{{ fmt(totalExecutions) }}</span>
        </div>
        <div v-for="key in ALGO_KEYS" :key="key" class="kpi-card" :style="{ borderTopColor: getMeta(key).color }">
          <span class="kpi-label" :style="{ color: getMeta(key).color }">{{ getMeta(key).label }}</span>
          <span class="kpi-value">{{ stats[key]?.count ?? 0 }}</span>
          <span class="kpi-sub">execuções</span>
          <div v-if="stats[key]" class="kpi-detail">
            <span>⏱ {{ fmtTime(stats[key].avgTime) }}ms avg</span>
            <span>🔁 {{ fmt(stats[key].avgComparisons) }} comp avg</span>
          </div>
        </div>
      </div>

      <!-- Tabela de stats por algoritmo -->
      <div class="card">
        <h3 class="card-title">📈 Estatísticas por Algoritmo</h3>
        <div class="table-wrapper">
          <table class="stats-table">
            <thead>
              <tr>
                <th>Algoritmo</th>
                <th>Execuções</th>
                <th>Tempo Médio</th>
                <th>Tempo Mín.</th>
                <th>Tempo Máx.</th>
                <th>Comp. Médias</th>
                <th>Total Matches</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="key in ALGO_KEYS" :key="key">
                <td>
                  <span class="dot" :style="{ background: getMeta(key).color }" />
                  <span :style="{ color: getMeta(key).color }">{{ getMeta(key).label }}</span>
                </td>
                <td class="mono">{{ stats[key]?.count ?? "-" }}</td>
                <td class="mono accent-blue">{{ stats[key] ? fmtTime(stats[key].avgTime) + "ms" : "-" }}</td>
                <td class="mono accent-green">{{ stats[key] ? fmtTime(stats[key].minTime) + "ms" : "-" }}</td>
                <td class="mono accent-red">{{ stats[key] ? fmtTime(stats[key].maxTime) + "ms" : "-" }}</td>
                <td class="mono">{{ stats[key] ? fmt(stats[key].avgComparisons) : "-" }}</td>
                <td class="mono accent-green">{{ stats[key] ? fmt(stats[key].totalMatches) : "-" }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Timeline -->
      <div class="card">
        <h3 class="card-title">🕐 Timeline — Últimas 30 Execuções</h3>
        <p class="card-sub">Barras ordenadas do mais recente ao mais antigo. Cada cor representa um algoritmo.</p>
        <div class="timeline">
          <div v-for="entry in timeline" :key="entry.id" class="timeline-item">
            <div class="timeline-bar-wrap">
              <div
                class="timeline-bar"
                :style="{
                  width: timelinePct(entry.time) + '%',
                  background: getMeta(entry.algorithm).color,
                }"
                :title="`${getMeta(entry.algorithm).label}: ${fmtTime(entry.time)}ms | ${fmt(entry.comparisons)} comp`"
              />
            </div>
            <div class="timeline-meta">
              <span class="tl-algo" :style="{ color: getMeta(entry.algorithm).color }">{{ getMeta(entry.algorithm).label }}</span>
              <span class="tl-time">{{ fmtTime(entry.time) }}ms</span>
              <span class="tl-comp">{{ fmt(entry.comparisons) }} comp</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Distribuição de comparações como barras -->
      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">📊 Comparações por Algoritmo</h3>
          <div class="bar-chart-v">
            <div v-for="key in ALGO_KEYS" :key="key" class="bar-group" :class="{ empty: !stats[key] }">
              <div class="bar-col-wrap">
                <div
                  class="bar-col"
                  :style="{
                    height: stats[key] ? Math.max(4, (stats[key].avgComparisons / Math.max(...ALGO_KEYS.map(k => stats[k]?.avgComparisons || 0), 1)) * 140) + 'px' : '4px',
                    background: getMeta(key).color,
                  }"
                />
              </div>
              <span class="bar-v-label" :style="{ color: getMeta(key).color }">{{ getMeta(key).label }}</span>
              <span class="bar-v-val">{{ stats[key] ? fmt(stats[key].avgComparisons) : "-" }}</span>
            </div>
          </div>
        </div>

        <div class="card">
          <h3 class="card-title">⏱ Tempo Médio por Algoritmo</h3>
          <div class="bar-chart-v">
            <div v-for="key in ALGO_KEYS" :key="key" class="bar-group" :class="{ empty: !stats[key] }">
              <div class="bar-col-wrap">
                <div
                  class="bar-col"
                  :style="{
                    height: stats[key] ? Math.max(4, (stats[key].avgTime / Math.max(...ALGO_KEYS.map(k => stats[k]?.avgTime || 0), 0.001)) * 140) + 'px' : '4px',
                    background: getMeta(key).color,
                  }"
                />
              </div>
              <span class="bar-v-label" :style="{ color: getMeta(key).color }">{{ getMeta(key).label }}</span>
              <span class="bar-v-val">{{ stats[key] ? fmtTime(stats[key].avgTime) + "ms" : "-" }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Log de execuções -->
      <div class="card">
        <h3 class="card-title">🗂 Log de Execuções</h3>
        <div class="log-wrapper">
          <div v-for="entry in history.slice().reverse()" :key="entry.id" class="log-row">
            <span class="log-ts">{{ entry.timestamp.toLocaleTimeString("pt-BR") }}</span>
            <span class="log-dot" :style="{ background: getMeta(entry.algorithm).color }" />
            <span class="log-algo" :style="{ color: getMeta(entry.algorithm).color }">{{ getMeta(entry.algorithm).label }}</span>
            <span class="log-time">{{ fmtTime(entry.time) }}ms</span>
            <span class="log-comp">{{ fmt(entry.comparisons) }} comp</span>
            <span class="log-match accent-green">{{ entry.matches }} matches</span>
            <span class="log-sz dim">{{ fmt(entry.textLength) }}ch</span>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.dashboard { display: flex; flex-direction: column; gap: 24px; }
.panel-title { font-size: 1.4rem; font-weight: 700; }
.panel-desc { color: var(--text-secondary); font-size: 0.9rem; margin-top: 4px; }
.header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }

.btn {
  padding: 9px 16px;
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 600;
}
.btn-danger-ghost {
  background: rgba(248,113,113,0.08);
  border: 1px solid rgba(248,113,113,0.25);
  color: var(--accent-red);
}
.btn-danger-ghost:hover { background: rgba(248,113,113,0.15); }

.empty-dashboard {
  background: var(--bg-card);
  border: 1px dashed var(--border);
  border-radius: var(--radius-lg);
  padding: 60px;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}
.empty-icon { font-size: 3rem; }
.empty-dashboard h3 { color: var(--text-secondary); font-weight: 600; }
.empty-dashboard p { color: var(--text-muted); font-size: 0.9rem; }

.kpi-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; }
@media (max-width: 1000px) { .kpi-grid { grid-template-columns: repeat(3, 1fr); } }
@media (max-width: 600px) { .kpi-grid { grid-template-columns: 1fr 1fr; } }

.kpi-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-top: 3px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.kpi-label { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-secondary); }
.kpi-value { font-family: "JetBrains Mono", monospace; font-size: 1.8rem; font-weight: 700; color: var(--text-primary); }
.kpi-sub { font-size: 0.75rem; color: var(--text-muted); }
.kpi-detail { display: flex; flex-direction: column; gap: 2px; margin-top: 6px; }
.kpi-detail span { font-size: 0.73rem; color: var(--text-muted); font-family: monospace; }

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 24px;
}
.card-title { font-size: 1rem; font-weight: 600; margin-bottom: 6px; }
.card-sub { color: var(--text-muted); font-size: 0.8rem; margin-bottom: 16px; }

.table-wrapper { overflow-x: auto; }
.stats-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.stats-table th {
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
.stats-table td { padding: 11px 14px; border-bottom: 1px solid var(--border-subtle); }
.stats-table tr:last-child td { border-bottom: none; }
.stats-table tr:hover td { background: var(--bg-card-hover); }

.dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 8px; vertical-align: middle; }

.mono { font-family: "JetBrains Mono", monospace; }
.accent-blue { color: var(--accent-blue); }
.accent-green { color: var(--accent-green); }
.accent-red { color: var(--accent-red); }
.dim { color: var(--text-muted); }

/* Timeline */
.timeline { display: flex; flex-direction: column; gap: 6px; max-height: 380px; overflow-y: auto; }
.timeline-item { display: grid; grid-template-columns: 1fr 200px; gap: 12px; align-items: center; }
.timeline-bar-wrap { background: var(--bg-surface); border-radius: 4px; height: 18px; overflow: hidden; }
.timeline-bar { height: 100%; border-radius: 4px; min-width: 4px; transition: width 0.3s ease; }
.timeline-meta { display: flex; gap: 10px; align-items: center; font-size: 0.78rem; }
.tl-algo { font-weight: 600; min-width: 70px; }
.tl-time { font-family: monospace; color: var(--text-secondary); }
.tl-comp { color: var(--text-muted); }

/* Bar chart vertical */
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
@media (max-width: 800px) { .grid-2 { grid-template-columns: 1fr; } }

.bar-chart-v { display: flex; align-items: flex-end; gap: 20px; height: 180px; padding: 0 10px; }
.bar-group { display: flex; flex-direction: column; align-items: center; flex: 1; gap: 6px; }
.bar-group.empty .bar-col { opacity: 0.3; }
.bar-col-wrap { flex: 1; display: flex; align-items: flex-end; width: 100%; }
.bar-col { width: 100%; border-radius: 4px 4px 0 0; min-height: 4px; transition: height 0.6s cubic-bezier(0.4,0,0.2,1); }
.bar-v-label { font-size: 0.72rem; font-weight: 600; }
.bar-v-val { font-family: monospace; font-size: 0.7rem; color: var(--text-muted); }

/* Log */
.log-wrapper { max-height: 320px; overflow-y: auto; font-size: 0.8rem; font-family: "JetBrains Mono", monospace; }
.log-row {
  display: grid;
  grid-template-columns: 70px 10px 80px 70px 110px 80px 90px;
  gap: 10px;
  align-items: center;
  padding: 7px 4px;
  border-bottom: 1px solid var(--border-subtle);
}
.log-row:last-child { border-bottom: none; }
.log-row:hover { background: var(--bg-card-hover); }
.log-ts { color: var(--text-muted); font-size: 0.72rem; }
.log-dot { width: 8px; height: 8px; border-radius: 50%; }
.log-algo { font-weight: 700; font-size: 0.75rem; }
.log-time { color: var(--accent-blue); }
.log-comp { color: var(--text-secondary); }
.log-sz { color: var(--text-muted); }
</style>
