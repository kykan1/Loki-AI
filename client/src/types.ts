export type NodeStatus = 'idle' | 'valid' | 'broken' | 'tagging';

export type BlockCategory =
  | 'bound'
  | 'contradiction'
  | 'induction'
  | 'squeeze'
  | 'bypass'
  | 'custom';

export interface StrategyBlock {
  id: string;
  label: string;
  category: BlockCategory;
  description: string;
  isCustom?: boolean;
}

export interface CompileResult {
  success: boolean;
  skeleton: string;
  brokenBlockId?: string | null;
  leanMessages?: unknown[];
  error?: string;
}

export type CompileStatus = 'idle' | 'compiling' | 'success' | 'error' | 'mismatch';

export interface SanityCheckSnapshot {
  signature: string;
  status: Exclude<CompileStatus, 'idle' | 'compiling'>;
  skeleton: string;
  checkedAt: string;
  progressScore: number | null;
  progressFeedback: string;
}
