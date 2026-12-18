import { DockerJudge } from './docker-runner.ts';
import type { FinalVerdict } from '@jc/shared';

export type JudgeResult = {
  verdict: FinalVerdict;
  timeMs?: number;
  memoryKb?: number;
  failedTestIdx?: number;
  compileOutput?: string;
};
export type JudgeInput = {
  language: string;
  code: string;
  problem: { timeLimitMs: number; memoryLimitMb: number; checker: 'exact' | 'tokens' | 'float'; floatEpsilon: number | null };
  tests: { idx: number; input: string; expectedOutput: string }[];
};
/** The Judge step plugs in here (Judge0 or the Docker runner). The rest of the pipeline never changes. */
export interface Judge {
  judge(input: JudgeInput): Promise<JudgeResult>;
}

/**
 * DEV ONLY. Never executes code. The first line may contain `verdict: AC|WA|TLE|...`.
 * Anything else is WA. Refuses to be created in production.
 */
export class MockJudge implements Judge {
  constructor() {
    // temporary demo deployments only: needs an explicit, ugly opt-in. Remove once the real Judge lands.
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_MOCK_JUDGE !== 'i-know-this-is-fake')
      throw new Error('MockJudge is not allowed in production');
  }
  async judge({ code }: JudgeInput): Promise<JudgeResult> {
    const m = /verdict:\s*(AC|WA|TLE|MLE|RE|CE)/i.exec(code.slice(0, 200));
    const verdict = (m?.[1]?.toUpperCase() ?? 'WA') as FinalVerdict;
    return {
      verdict, timeMs: 10, memoryKb: 1024,
      failedTestIdx: verdict === 'AC' || verdict === 'CE' ? undefined : 1,
      compileOutput: verdict === 'CE' ? 'mock compile error' : undefined,
    };
  }
}

export function createJudge(): Judge {
  const mode = process.env.JUDGE_MODE ?? 'docker';
  if (mode === 'mock') return new MockJudge();
  if (mode === 'docker') return new DockerJudge();
  throw new Error(`unknown JUDGE_MODE=${mode}`);
}
