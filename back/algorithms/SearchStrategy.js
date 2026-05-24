/**
 * @typedef {Object} SearchResult
 * @property {number[]} matches     - Índices onde o padrão foi encontrado
 * @property {number}   comparisons - Número total de comparações realizadas
 * @property {number}   time        - Tempo de execução em milissegundos
 * @property {string}   algorithm   - Nome do algoritmo
 * @property {number}   textLength  - Tamanho do texto
 * @property {number}   patternLength - Tamanho do padrão
 * @property {string}   complexity  - Complexidade teórica
 * @property {Object}   [extra]     - Dados extras específicos do algoritmo (LPS, badChar...)
 */

/**
 * Estratégia abstrata de busca de strings.
 * Todos os algoritmos devem estender esta classe.
 */
export default class SearchStrategy {
  /** @type {string} Nome legível do algoritmo */
  get name() {
    return this.constructor.name;
  }

  /** @type {string} Complexidade teórica no pior caso */
  get complexity() {
    return "O(?)";
  }

  /** @type {string} Complexidade no melhor caso */
  get bestCase() {
    return "O(?)";
  }

  /** @type {string} Complexidade média */
  get averageCase() {
    return "O(?)";
  }

  /**
   * Executa a busca e retorna um SearchResult completo.
   * @param {string} text    - Texto onde buscar
   * @param {string} pattern - Padrão a localizar
   * @returns {SearchResult}
   */
  search(text, pattern) {
    throw new Error(`${this.name}: método search() deve ser implementado`);
  }

  /**
   * Gerador para execução passo a passo (visualização).
   * Yield a cada comparação individual.
   * @param {string} text
   * @param {string} pattern
   * @yields {{ i: number, j: number, textChar: string, patternChar: string, match: boolean }}
   */
  *searchStepByStep(text, pattern) {
    throw new Error(`${this.name}: método searchStepByStep() deve ser implementado`);
  }

  /**
   * Monta o SearchResult padronizado a partir de dados brutos da busca.
   * @protected
   */
  _buildResult(text, pattern, { matches, comparisons, time, extra = {} }) {
    return {
      algorithm: this.name,
      matches,
      comparisons,
      time,
      textLength: text.length,
      patternLength: pattern.length,
      complexity: this.complexity,
      bestCase: this.bestCase,
      averageCase: this.averageCase,
      extra,
    };
  }
}
