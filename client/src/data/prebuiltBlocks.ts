import type { StrategyBlock } from '../types';

export interface ProofProblem {
  id: string;
  title: string;
  statement: string;
  lean4: string;
  hint: string;
}

export const PROOF_PROBLEMS: ProofProblem[] = [
  {
    id: 'limit-def',
    title: 'Limit of a Sequence',
    statement: 'Prove that if aₙ → L and bₙ → M, then aₙ + bₙ → L + M.',
    lean4: 'theorem sum_limit (a b : ℕ → ℝ) (L M : ℝ) (ha : Filter.Tendsto a Filter.atTop (nhds L)) (hb : Filter.Tendsto b Filter.atTop (nhds M)) : Filter.Tendsto (fun n => a n + b n) Filter.atTop (nhds (L + M))',
    hint: 'Use the ε/2 split: for each ε > 0, bound |aₙ − L| < ε/2 and |bₙ − M| < ε/2 separately.',
  },
  {
    id: 'sqrt2-irrational',
    title: '√2 is Irrational',
    statement: 'Prove that √2 is irrational — it cannot be written as p/q with p, q integers.',
    lean4: 'theorem sqrt2_irrational : Irrational (Real.sqrt 2)',
    hint: 'Assume √2 = p/q in lowest terms. Then 2q² = p², so p is even. Write p = 2k, then q is also even — contradiction.',
  },
  {
    id: 'infinitely-many-primes',
    title: 'Infinitely Many Primes',
    statement: 'Prove there are infinitely many prime numbers.',
    lean4: 'theorem infinitely_many_primes : ∀ n : ℕ, ∃ p > n, Nat.Prime p',
    hint: 'Assume finitely many primes p₁…pₙ. Consider N = p₁·p₂·…·pₙ + 1. N has a prime factor not in the list — contradiction.',
  },
  {
    id: 'cauchy-schwarz',
    title: 'Cauchy–Schwarz Inequality',
    statement: 'Prove that |⟨u, v⟩|² ≤ ‖u‖² · ‖v‖² for vectors u, v in an inner product space.',
    lean4: 'theorem inner_mul_le_norm_sq (u v : E) : ‖⟪u, v⟫_ℝ‖^2 ≤ ‖u‖^2 * ‖v‖^2',
    hint: 'Consider the discriminant of ‖u + tv‖² ≥ 0 as a quadratic in t.',
  },
];

export const PREBUILT_BLOCKS: StrategyBlock[] = [
  {
    id: 'preset-bound-epsilon',
    label: 'Bound this term by ε',
    category: 'bound',
    description: 'Marks a quantity to be made arbitrarily small.',
  },
  {
    id: 'preset-contradiction',
    label: 'Assume ¬P → Contradiction',
    category: 'contradiction',
    description: 'Opens a proof-by-contradiction branch.',
  },
  {
    id: 'preset-induction',
    label: 'Induct on n',
    category: 'induction',
    description: 'Sets up a base case and inductive step scaffold.',
  },
  {
    id: 'preset-make-small',
    label: 'Make this small to bypass',
    category: 'bypass',
    description: 'Signals bounding / squeezing intent to eventually bypass.',
  },
  {
    id: 'preset-bypass-contradiction',
    label: 'Use bypass → Contradiction',
    category: 'contradiction',
    description: 'Connects a bounded term to a logical conflict.',
  },
];

export const LEMMA_LIBRARY: Array<{
  id: string;
  name: string;
  description: string;
  icon: string;
}> = [
  {
    id: 'lemma-epsilon-half',
    name: 'ε/2 Split',
    description: 'Split error margin: bound a sum of two terms each by ε/2.',
    icon: 'ε',
  },
  {
    id: 'lemma-zero-add',
    name: 'Zero Addition (+x − x)',
    description: 'Add and subtract the same term to bridge two expressions.',
    icon: '±',
  },
  {
    id: 'lemma-triangle',
    name: 'Triangle Inequality',
    description: '|a + b| ≤ |a| + |b| — spatial constraint for distance proofs.',
    icon: '△',
  },
  {
    id: 'lemma-multiply-one',
    name: 'Multiply by 1 = a/a',
    description: 'Insert a strategic unit factor to rewrite an expression.',
    icon: '×',
  },
  {
    id: 'lemma-squeeze',
    name: 'Squeeze / Sandwich',
    description: 'Set up lower and upper bounding sequences converging to the same limit.',
    icon: '⊏',
  },
];
