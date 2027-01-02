import { evaluateRulesDAG, type RuleIR } from 'sovana-solver';
import { getKbRules, getInvariantNonZiweiKbRules, getKbRuleMap } from './data.js';

type RuleWithOptionalDefeaters = RuleIR & {
  readonly defeaters?: unknown;
};

// Only immutable, process-wide catalogs are cached. No birth or chart data.
const compiled = new WeakMap<readonly RuleIR[], RuleWithOptionalDefeaters[]>();

export function evaluateChartRules(
  chart: Parameters<typeof evaluateRulesDAG>[0],
  filter: Parameters<typeof evaluateRulesDAG>[2],
  invariant = false,
) {
  const catalog = invariant ? getInvariantNonZiweiKbRules() : getKbRules();
  let predicates = compiled.get(catalog);
  if (!predicates) {
    predicates = catalog.map((rule) => {
      const {
        id,
        silo,
        stratum,
        domain,
        polarity,
        when,
        careerCategory,
        careerCategories,
        setting,
        settings,
      } = rule;
      const defeaters = (rule as RuleWithOptionalDefeaters).defeaters;
      return {
        id,
        silo,
        stratum,
        domain,
        polarity,
        when,
        careerCategory,
        careerCategories,
        setting,
        settings,
        ...(defeaters !== undefined ? { defeaters } : {}),
        claimVi: '',
        classicalSource: '',
      };
    });
    compiled.set(catalog, predicates);
  }
  // Rust copies text verbatim only on a match. Restore before hashing,
  // intersecting candidate hours or generating any interpretation.
  const result = evaluateRulesDAG(chart, predicates, filter);
  const sources = getKbRuleMap();
  for (const node of result.nodes) {
    const rule = sources.get(node.nodeId);
    if (!rule) throw new Error('Missing provenance for ' + node.nodeId);
    node.claimVi = rule.claimVi;
    node.classicalSource = rule.classicalSource;
    node.actionableAdviceVi = rule.actionableAdviceVi ?? null;
  }
  return result;
}
