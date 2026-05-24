import NaiveSearch from "./algorithms/NaiveSearch.js";
import KMPSearch from "./algorithms/KMPSearch.js";
import BoyerMooreSearch from "./algorithms/BoyerMooreSearch.js";
import RabinKarpSearch from "./algorithms/RabinKarpSearch.js";

/**
 * Registro central de todos os algoritmos disponíveis.
 * Chave = identificador usado na API.
 */
export const ALGORITHMS = {
  naive: new NaiveSearch(),
  kmp: new KMPSearch(),
  boyerMoore: new BoyerMooreSearch(),
  rabinKarp: new RabinKarpSearch(),
};

/**
 * Contexto do padrão Strategy.
 * Desacopla o cliente dos algoritmos concretos.
 */
export class SearchContext {
  #strategy;

  /**
   * @param {import('./algorithms/SearchStrategy.js').default} strategy
   */
  constructor(strategy) {
    if (!strategy || typeof strategy.search !== "function") {
      throw new TypeError("strategy deve implementar SearchStrategy");
    }
    this.#strategy = strategy;
  }

  setStrategy(strategy) {
    if (!strategy || typeof strategy.search !== "function") {
      throw new TypeError("strategy deve implementar SearchStrategy");
    }
    this.#strategy = strategy;
  }

  get currentStrategy() {
    return this.#strategy;
  }

  /**
   * Executa a busca e retorna SearchResult.
   * @param {string} text
   * @param {string} pattern
   * @returns {import('./algorithms/SearchStrategy.js').SearchResult}
   */
  execute(text, pattern) {
    return this.#strategy.search(text, pattern);
  }

  /**
   * Retorna o gerador passo-a-passo do algoritmo atual.
   */
  executeStepByStep(text, pattern) {
    return this.#strategy.searchStepByStep(text, pattern);
  }
}
