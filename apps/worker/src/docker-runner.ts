import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { compareOutput } from './compare.ts';
import type { Judge, JudgeInput, JudgeResult } from './judge.ts';

const IMAGE = process.env.SANDBOX_IMAGE ?? 'judgecraft-sandbox';
const MAX_OUT = 4 * 1024 * 1024;

type Run = { code: number | null; stdout: string; stderr: string; timedOut: boolean; truncated: boolean; ms: number };
const run = (args: string[], o: { input?: string; killMs: number; name?: string }) => new Promise<Run>((resolve) => {
  const t0 = Date.now();
  const p = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'] });
  let stdout = '', stderr = '', timedOut = false, truncated = false;
  const kill = () => { if (o.name) spawn('docker', ['kill', o.name]); p.kill('SIGKILL'); };
  const timer = setTimeout(() => { timedOut = true; kill(); }, o.killMs);
  p.stdout.on('data', (d) => { if (stdout.length < MAX_OUT) stdout += d; else if (!truncated) { truncated = true; kill(); } });
  p.stderr.on('data', (d) => { if (stderr.length < 8192) stderr += d; });
  p.stdin.on('error', () => {});
  p.stdin.end(o.input ?? '');
  p.on('close', (code) => { clearTimeout(timer); resolve({ code, stdout, stderr, timedOut, truncated, ms: Date.now() - t0 }); });
});

// Every container: no network, no capabilities, read-only root, non-root user, bounded processes and CPU.
const sandbox = (name: string, mem: number, volume: string, mode: 'rw' | 'ro') => [
  'run', '--name', name, '-i', '--network', 'none', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
  '--read-only', '--tmpfs', '/tmp:rw,noexec,nosuid,size=32m', '--user', '65534:65534', '--pids-limit', '64', '--cpus', '1',
  '--memory', `${mem}m`, '--memory-swap', `${mem}m`, '-v', `${volume}:/w:${mode}`, IMAGE,
];

const LANGS: Record<string, { file: string; compile?: string[]; run: (mem: number) => string[]; slackMs: number }> = {
  cpp: { file: 'main.cpp', compile: ['g++', '-O2', '-std=c++17', '-o', '/w/a.out', '/w/main.cpp'], run: () => ['/w/a.out'], slackMs: 0 },
  c: { file: 'main.c', compile: ['gcc', '-O2', '-std=c11', '-o', '/w/a.out', '/w/main.c', '-lm'], run: () => ['/w/a.out'], slackMs: 0 },
  python: { file: 'main.py', run: () => ['python3', '/w/main.py'], slackMs: 100 },
  java: { file: 'Main.java', compile: ['javac', '-d', '/w', '/w/Main.java'], run: (m) => ['java', `-Xmx${Math.max(32, m - 64)}m`, '-XX:+UseSerialGC', '-Xss64m', '-cp', '/w', 'Main'], slackMs: 800 },
};

export class DockerJudge implements Judge {
  async judge({ language, code, problem, tests }: JudgeInput): Promise<JudgeResult> {
    const lang = LANGS[language];
    if (!lang) return { verdict: 'CE', compileOutput: `Language "${language}" is not supported yet` };
    const id = randomBytes(6).toString('hex');
    const volume = `jc-vol-${id}`;
    const names: string[] = [];
    const name = () => { const n = `jc-${id}-${names.length}`; names.push(n); return n; };
    try {
      await run(['volume', 'create', volume], { killMs: 10_000 });
      const w = name();
      const wrote = await run([...sandbox(w, 64, volume, 'rw'), 'sh', '-c', `cat > /w/${lang.file}`], { input: code, killMs: 15_000, name: w });
      if (wrote.code !== 0) throw new Error(`could not stage the source: ${wrote.stderr}`);

      if (lang.compile) {
        const c = name();
        const r = await run([...sandbox(c, 768, volume, 'rw'), ...lang.compile], { killMs: 40_000, name: c });
        if (r.code !== 0) return { verdict: 'CE', compileOutput: (r.stderr || r.stdout).slice(0, 2000) };
      }

      // container start-up cost is measured once and removed from the reported time
      const b = name();
      const base = await run([...sandbox(b, 64, volume, 'ro'), 'true'], { killMs: 15_000, name: b });
      const startup = base.ms;
      const limit = problem.timeLimitMs + lang.slackMs;
      let maxMs = 0;

      for (const t of tests) {
        const n = name();
        const r = await run([...sandbox(n, problem.memoryLimitMb, volume, 'ro'), ...lang.run(problem.memoryLimitMb)],
          { input: t.input, killMs: limit + startup + 1000, name: n });
        const ms = Math.max(0, r.ms - startup);
        maxMs = Math.max(maxMs, ms);
        const oom = (await run(['inspect', '-f', '{{.State.OOMKilled}}', n], { killMs: 10_000 })).stdout.trim() === 'true';
        const fail = (verdict: JudgeResult['verdict']): JudgeResult => ({ verdict, timeMs: Math.min(ms, limit), failedTestIdx: t.idx });
        if (oom) return fail('MLE');
        if (r.timedOut || ms > limit) return fail('TLE');
        if (r.truncated) return fail('WA');
        if (r.code !== 0) return fail('RE');
        if (!compareOutput(problem.checker, r.stdout, t.expectedOutput, problem.floatEpsilon ?? undefined)) return fail('WA');
      }
      return { verdict: 'AC', timeMs: maxMs };
    } finally {
      // cleanup must never hide the verdict
      await run(['rm', '-f', ...names], { killMs: 20_000 }).catch(() => {});
      await run(['volume', 'rm', '-f', volume], { killMs: 20_000 }).catch(() => {});
    }
  }
}
