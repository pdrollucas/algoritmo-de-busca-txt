<script setup>
import { ref } from "vue";
import SearchPanel from "./components/SearchPanel.vue";
import BenchmarkPanel from "./components/BenchmarkPanel.vue";
import DashboardPanel from "./components/DashboardPanel.vue";
import TheoryPanel from "./components/TheoryPanel.vue";
import StepPanel from "./components/StepPanel.vue";
import { useTelemetry } from "./composables/useTelemetry.js";

const { history } = useTelemetry();

const tabs = [
  { id: "search", label: "Busca", icon: "🔍" },
  { id: "benchmark", label: "Benchmark", icon: "⚡" },
  { id: "step", label: "Passo a Passo", icon: "👣" },
  { id: "theory", label: "Teoria", icon: "📐" },
  { id: "dashboard", label: "Dashboard", icon: "📊" },
];

const activeTab = ref("search");
</script>

<template>
  <div class="app">
    <!-- Header -->
    <header class="app-header">
      <div class="header-inner">
        <div class="brand">
          <span class="brand-icon">⟨/⟩</span>
          <div>
            <h1 class="brand-name">StringSearch</h1>
            <span class="brand-sub">Algoritmos de Busca · Observabilidade · Análise</span>
          </div>
        </div>

        <div class="header-badges">
          <span class="badge otel">OpenTelemetry</span>
          <span class="badge strategy">Strategy Pattern</span>
          <span v-if="history.length" class="badge executions">{{ history.length }} execuções</span>
        </div>
      </div>
    </header>

    <!-- Navigation -->
    <nav class="app-nav">
      <div class="nav-inner">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          class="nav-tab"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          <span class="tab-icon">{{ tab.icon }}</span>
          {{ tab.label }}
        </button>
      </div>
    </nav>

    <!-- Content -->
    <main class="app-main">
      <div class="content">
        <SearchPanel v-if="activeTab === 'search'" />
        <BenchmarkPanel v-else-if="activeTab === 'benchmark'" />
        <StepPanel v-else-if="activeTab === 'step'" />
        <TheoryPanel v-else-if="activeTab === 'theory'" />
        <DashboardPanel v-else-if="activeTab === 'dashboard'" />
      </div>
    </main>

    <!-- Footer -->
    <footer class="app-footer">
      <span>StringSearch · Vue 3 + Express · OpenTelemetry SDK</span>
      <span>Padrão Strategy · Traces · Métricas · Logs</span>
    </footer>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* Header */
.app-header {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 100;
}
.header-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand { display: flex; align-items: center; gap: 14px; }
.brand-icon {
  font-size: 1.6rem;
  font-family: "JetBrains Mono", monospace;
  color: var(--accent-blue);
  font-weight: 700;
}
.brand-name {
  font-size: 1.25rem;
  font-weight: 800;
  color: var(--text-primary);
  letter-spacing: -0.01em;
}
.brand-sub { font-size: 0.72rem; color: var(--text-muted); display: block; margin-top: 1px; }

.header-badges { display: flex; gap: 8px; flex-wrap: wrap; }
.badge {
  border-radius: 999px;
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 12px;
}
.badge.otel { background: rgba(79,142,247,0.12); border: 1px solid rgba(79,142,247,0.3); color: var(--accent-blue); }
.badge.strategy { background: rgba(167,139,250,0.12); border: 1px solid rgba(167,139,250,0.3); color: var(--accent-purple); }
.badge.executions { background: rgba(52,211,153,0.12); border: 1px solid rgba(52,211,153,0.3); color: var(--accent-green); }

/* Nav */
.app-nav {
  background: var(--bg-surface);
  border-bottom: 1px solid var(--border);
}
.nav-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  gap: 4px;
  overflow-x: auto;
}
.nav-tab {
  padding: 12px 18px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  color: var(--text-secondary);
  cursor: pointer;
  font-family: inherit;
  font-size: 0.88rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  transition: all 0.15s;
  margin-bottom: -1px;
}
.nav-tab:hover { color: var(--text-primary); }
.nav-tab.active {
  color: var(--accent-blue);
  border-bottom-color: var(--accent-blue);
  font-weight: 600;
}
.tab-icon { font-size: 1rem; }

/* Main */
.app-main { flex: 1; padding: 32px 24px; }
.content { max-width: 1280px; margin: 0 auto; }

/* Footer */
.app-footer {
  background: var(--bg-surface);
  border-top: 1px solid var(--border);
  padding: 14px 24px;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.75rem;
  color: var(--text-muted);
}
</style>
