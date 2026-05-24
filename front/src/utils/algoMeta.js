export const ALGO_META = {
  naive: {
    label: "Naive",
    color: "#f87171",
    colorAlpha: "rgba(248,113,113,0.15)",
    description: "Compara o padrão com cada posição do texto de forma direta. Simples, porém ineficiente em textos grandes.",
    worstCase: "O(n × m)",
    bestCase: "O(n)",
    averageCase: "O(n × m)",
    spaceComplexity: "O(1)",
    pros: ["Simples de implementar", "Sem pré-processamento", "Bom para padrões curtos"],
    cons: ["Ineficiente no pior caso", "Muitas comparações redundantes"],
  },
  kmp: {
    label: "KMP",
    color: "#34d399",
    colorAlpha: "rgba(52,211,153,0.15)",
    description: "Usa a tabela LPS (Longest Proper Prefix Suffix) para evitar recomparações, garantindo O(n+m) mesmo no pior caso.",
    worstCase: "O(n + m)",
    bestCase: "O(n)",
    averageCase: "O(n + m)",
    spaceComplexity: "O(m)",
    pros: ["Eficiente no pior caso", "Sem retrocesso no texto", "Ótimo para textos repetitivos"],
    cons: ["Pré-processamento da tabela LPS", "Mais complexo de implementar"],
  },
  boyerMoore: {
    label: "Boyer-Moore",
    color: "#4f8ef7",
    colorAlpha: "rgba(79,142,247,0.15)",
    description: "Busca da direita para esquerda usando a heurística Bad Character para pular grandes trechos do texto.",
    worstCase: "O(n × m)",
    bestCase: "O(n / m)",
    averageCase: "O(n)",
    spaceComplexity: "O(σ) — tamanho do alfabeto",
    pros: ["Melhor caso sublinear", "Excelente na prática", "Amplamente usado em editores de texto"],
    cons: ["Pior caso quadrático", "Pré-processamento necessário"],
  },
  rabinKarp: {
    label: "Rabin-Karp",
    color: "#a78bfa",
    colorAlpha: "rgba(167,139,250,0.15)",
    description: "Usa hashing de janela deslizante (rolling hash) para comparar padrão e texto em O(1) por posição. Ideal para múltiplos padrões.",
    worstCase: "O(n × m)",
    bestCase: "O(n + m)",
    averageCase: "O(n + m)",
    spaceComplexity: "O(1)",
    pros: ["Eficiente em média", "Extensível para múltiplos padrões", "Elegante com hashing"],
    cons: ["Colisões de hash exigem verificação extra", "Pior caso ainda quadrático"],
  },
};

export function getMeta(key) {
  return ALGO_META[key] ?? { label: key, color: "#888", colorAlpha: "rgba(136,136,136,0.15)" };
}

export const ALGO_KEYS = Object.keys(ALGO_META);
