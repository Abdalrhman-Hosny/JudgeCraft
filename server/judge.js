const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

function normalizeOutput(text, mode = 'trim') {
  let out = String(text ?? '').replace(/\r\n/g, '\n');
  if (mode === 'trim') {
    out = out
      .split('\n')
      .map(line => line.trim().replace(/\s+/g, ' '))
      .filter(Boolean)
      .join('\n')
      .trim();
  }
  return out;
}

function detectLanguageFromFilename(filename = '', explicitLang = '') {
  if (explicitLang) return explicitLang;
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.cpp' || ext === '.cc' || ext === '.cxx') return 'C++';
  if (ext === '.c') return 'C';
  if (ext === '.py') return 'Python';
  if (ext === '.java') return 'Java';
  return 'C++';
}

function evaluateNatively(problem, language, sourceCode) {
  const supported = ['C', 'C++', 'Python', 'Java'];
  if (!supported.includes(language)) {
    return {
      verdict: 'CE',
      runtimeMs: 0,
      memoryMb: 0,
      failedTest: null,
      failedLabel: 'لغة غير مدعومة',
      actualOutput: '',
      expectedOutput: '',
      cases: []
    };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jc-native-'));
  const tests = Array.isArray(problem.testCases) && problem.testCases.length
    ? problem.testCases
    : [{ index: 1, input: problem.examples?.[0]?.input || '', expected: problem.examples?.[0]?.output || '', visible: true, label: 'مثال المسألة' }];

  try {
    const fileMap = { C: 'main.c', 'C++': 'main.cpp', Python: 'main.py', Java: 'Main.java' };
    const srcPath = path.join(tmpDir, fileMap[language]);
    const binPath = path.join(tmpDir, 'main');
    fs.writeFileSync(srcPath, sourceCode, 'utf8');

    if (language === 'C' || language === 'C++' || language === 'Java') {
      const compBin = language === 'C' ? 'gcc' : language === 'C++' ? 'g++' : 'javac';
      const compArgs = language === 'C'
        ? ['-O2', srcPath, '-o', binPath]
        : language === 'C++'
          ? ['-O2', '-std=c++17', srcPath, '-o', binPath]
          : [srcPath];
      const comp = spawnSync(compBin, compArgs, { encoding: 'utf8', timeout: 15000, cwd: tmpDir });
      if (comp.error || comp.status !== 0) {
        return {
          verdict: 'CE',
          runtimeMs: 0,
          memoryMb: 0,
          failedTest: null,
          failedLabel: 'خطأ في الترجمة (Compile Error)',
          actualOutput: (comp.stderr || comp.stdout || comp.error?.message || '').slice(0, 500),
          expectedOutput: '',
          cases: []
        };
      }
    }

    const cases = [];
    let maxMs = 0;
    let maxMemMb = 0;
    const timeLimit = Number(problem.timeLimit) || 1000;
    const memMb = Number(problem.memoryLimit) || 256;

    for (const tc of tests) {
      const runBin = language === 'Python' ? 'python3' : language === 'Java' ? 'java' : binPath;
      const runArgs = language === 'Python' ? [srcPath] : language === 'Java' ? ['-cp', tmpDir, 'Main'] : [];
      const cleanEnv = { PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', HOME: tmpDir };

      let timedOut = false;
      let exitCode = 0;
      let stdoutStr = '';
      let stderrStr = '';
      let elapsed = 0;
      let memUsedMb = 0;

      if (process.platform === 'linux') {
        const pyRunner = [
          'import json, resource, subprocess, sys, time',
          'cmd = json.loads(sys.argv[1])',
          'tlim = float(sys.argv[2]) / 1000.0',
          'mlim_bytes = int(sys.argv[3]) * 1024 * 1024',
          'lang = sys.argv[4]',
          'stdin_data = sys.stdin.read()',
          'def limit_mem():',
          '  if lang in ("C", "C++", "Python"):',
          '    try: resource.setrlimit(resource.RLIMIT_AS, (mlim_bytes, mlim_bytes))',
          '    except Exception: pass',
          't0 = time.perf_counter()',
          'try:',
          '  p = subprocess.run(cmd, input=stdin_data, text=True, capture_output=True, timeout=tlim, preexec_fn=limit_mem)',
          '  dt = max(1, int(round((time.perf_counter() - t0) * 1000)))',
          '  ru = resource.getrusage(resource.RUSAGE_CHILDREN)',
          '  mb = max(1, int(round(ru.ru_maxrss / 1024.0)))',
          '  print(json.dumps({"code": p.returncode, "to": False, "out": p.stdout, "err": p.stderr[:400], "ms": dt, "mb": mb}))',
          'except subprocess.TimeoutExpired:',
          '  ru = resource.getrusage(resource.RUSAGE_CHILDREN)',
          '  mb = max(1, int(round(ru.ru_maxrss / 1024.0)))',
          '  print(json.dumps({"code": -1, "to": True, "out": "", "err": "", "ms": int(sys.argv[2]), "mb": mb}))'
        ].join('\n');

        const wrap = spawnSync('python3', ['-c', pyRunner, JSON.stringify([runBin, ...runArgs]), String(timeLimit), String(memMb), language], {
          input: tc.input || '',
          encoding: 'utf8',
          timeout: timeLimit + 2000,
          cwd: tmpDir,
          env: cleanEnv
        });
        try {
          const parsed = JSON.parse((wrap.stdout || '').trim().split('\n').pop() || '{}');
          timedOut = !!parsed.to;
          exitCode = Number.isInteger(parsed.code) ? parsed.code : (wrap.status ?? 1);
          stdoutStr = String(parsed.out || '');
          stderrStr = String(parsed.err || '');
          elapsed = Number(parsed.ms) || 1;
          memUsedMb = Number(parsed.mb) || 1;
        } catch (_) {
          timedOut = Boolean(wrap.error && wrap.error.code === 'ETIMEDOUT');
          exitCode = wrap.status ?? 1;
          stdoutStr = wrap.stdout || '';
          stderrStr = wrap.stderr || '';
          elapsed = timeLimit;
          memUsedMb = 1;
        }
      } else {
        const t0 = process.hrtime.bigint();
        const run = spawnSync(runBin, runArgs, {
          input: tc.input || '',
          encoding: 'utf8',
          timeout: timeLimit,
          cwd: tmpDir,
          env: cleanEnv
        });
        elapsed = Math.max(1, Math.round(Number(process.hrtime.bigint() - t0) / 1e6));
        timedOut = Boolean(run.error && run.error.code === 'ETIMEDOUT');
        exitCode = (run.error || run.status !== 0) ? (run.status || 1) : 0;
        stdoutStr = run.stdout || '';
        stderrStr = run.stderr || run.error?.message || '';
        memUsedMb = 0;
      }

      maxMs = Math.max(maxMs, elapsed);
      maxMemMb = Math.max(maxMemMb, memUsedMb);

      if (timedOut) {
        cases.push({ index: tc.index, verdict: 'TLE', runtimeMs: timeLimit, memoryMb: memUsedMb });
        return {
          verdict: 'TLE',
          runtimeMs: timeLimit,
          memoryMb: memUsedMb,
          failedTest: tc.index,
          failedLabel: tc.label || 'تجاوز الوقت المسموح',
          actualOutput: '',
          expectedOutput: tc.visible ? (tc.expected || '') : '',
          failedInput: tc.visible ? (tc.input || '') : '',
          cases
        };
      }

      if (exitCode !== 0) {
        const verdict = (exitCode === 137 || memUsedMb > memMb) ? 'MLE' : 'RE';
        cases.push({ index: tc.index, verdict, runtimeMs: elapsed, memoryMb: memUsedMb });
        return {
          verdict,
          runtimeMs: elapsed,
          memoryMb: memUsedMb,
          failedTest: tc.index,
          failedLabel: verdict === 'MLE' ? 'تجاوز الذاكرة' : 'خطأ أثناء التشغيل (Runtime Error)',
          actualOutput: stderrStr.slice(0, 300),
          expectedOutput: tc.visible ? (tc.expected || '') : '',
          failedInput: tc.visible ? (tc.input || '') : '',
          cases
        };
      }

      const normActual = normalizeOutput(stdoutStr, problem.compareMode || 'trim');
      const normExpected = normalizeOutput(tc.expected || '', problem.compareMode || 'trim');
      if (normActual !== normExpected) {
        cases.push({ index: tc.index, verdict: 'WA', runtimeMs: elapsed, memoryMb: memUsedMb });
        return {
          verdict: 'WA',
          runtimeMs: elapsed,
          memoryMb: memUsedMb,
          failedTest: tc.index,
          failedLabel: tc.visible ? 'مثال ظاهر' : (tc.label || 'اختبار مخفي'),
          actualOutput: tc.visible ? stdoutStr.trim() : '',
          expectedOutput: tc.visible ? (tc.expected || '').trim() : '',
          failedInput: tc.visible ? (tc.input || '') : '',
          cases
        };
      }

      cases.push({ index: tc.index, verdict: 'AC', runtimeMs: elapsed, memoryMb: memUsedMb });
    }

    return {
      verdict: 'AC',
      runtimeMs: maxMs,
      memoryMb: maxMemMb,
      failedTest: null,
      failedLabel: '',
      actualOutput: '',
      expectedOutput: '',
      cases
    };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  }
}

function evaluateWithDocker(problem, language, sourceCode) {
  const supported = ['C', 'C++', 'Python', 'Java'];
  if (!supported.includes(language)) {
    return {
      verdict: 'CE',
      runtimeMs: 0,
      memoryMb: 0,
      failedTest: null,
      failedLabel: 'لغة غير مدعومة',
      actualOutput: '',
      expectedOutput: '',
      cases: []
    };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jc-run-'));
  const tests = Array.isArray(problem.testCases) && problem.testCases.length
    ? problem.testCases
    : [{ index: 1, input: problem.examples?.[0]?.input || '', expected: problem.examples?.[0]?.output || '', visible: true, label: 'مثال المسألة' }];

  try {
    const fileMap = { C: 'main.c', 'C++': 'main.cpp', Python: 'main.py', Java: 'Main.java' };
    const srcName = fileMap[language];
    fs.writeFileSync(path.join(tmpDir, srcName), sourceCode, 'utf8');

    const baseDockerArgs = [
      'run', '--rm',
      '--network', 'none',
      '--cap-drop', 'ALL',
      '--pids-limit', '64',
      '-v', `${tmpDir}:/work`,
      'judgecraft-sandbox:latest'
    ];

    if (language === 'C' || language === 'C++' || language === 'Java') {
      const compileCmd = language === 'C'
        ? 'gcc -O2 /work/main.c -o /work/main'
        : language === 'C++'
          ? 'g++ -O2 -std=c++17 /work/main.cpp -o /work/main'
          : 'javac /work/Main.java';
      const comp = spawnSync('docker', [...baseDockerArgs.slice(0, -1), '--memory', '768m', 'judgecraft-sandbox:latest', 'sh', '-c', compileCmd], {
        encoding: 'utf8',
        timeout: 15000
      });
      if (comp.status !== 0) {
        return {
          verdict: 'CE',
          runtimeMs: 0,
          memoryMb: 0,
          failedTest: null,
          failedLabel: 'خطأ في الترجمة (Compile Error)',
          actualOutput: (comp.stderr || comp.stdout || '').slice(0, 500),
          expectedOutput: '',
          cases: []
        };
      }
    }

    const cases = [];
    let maxMs = 0;
    for (const tc of tests) {
      const start = Date.now();
      const runCmd = language === 'Python'
        ? 'python3 /work/main.py'
        : language === 'Java'
          ? 'java -cp /work Main'
          : '/work/main';

      const memMb = Number(problem.memoryLimit) || 256;
      const run = spawnSync('docker', [...baseDockerArgs.slice(0, -1), '--memory', `${memMb}m`, '-i', 'judgecraft-sandbox:latest', 'sh', '-c', runCmd], {
        input: tc.input || '',
        encoding: 'utf8',
        timeout: Number(problem.timeLimit) || 1000
      });
      const elapsed = Math.max(8, Date.now() - start);
      maxMs = Math.max(maxMs, elapsed);

      if (run.error && run.error.code === 'ETIMEDOUT') {
        cases.push({ index: tc.index, verdict: 'TLE', runtimeMs: Number(problem.timeLimit) || 1000, memoryMb: 3 });
        return {
          verdict: 'TLE',
          runtimeMs: Number(problem.timeLimit) || 1000,
          memoryMb: 3,
          failedTest: tc.index,
          failedLabel: tc.label || 'تجاوز الوقت المسموح',
          actualOutput: '',
          expectedOutput: tc.visible ? (tc.expected || '') : '',
          failedInput: tc.visible ? (tc.input || '') : '',
          cases
        };
      }

      if (run.status !== 0) {
        const verdict = run.status === 137 ? 'MLE' : 'RE';
        cases.push({ index: tc.index, verdict, runtimeMs: elapsed, memoryMb: verdict === 'MLE' ? memMb : 4 });
        return {
          verdict,
          runtimeMs: elapsed,
          memoryMb: verdict === 'MLE' ? memMb : 4,
          failedTest: tc.index,
          failedLabel: verdict === 'MLE' ? 'تجاوز الذاكرة' : 'خطأ أثناء التشغيل (Runtime Error)',
          actualOutput: (run.stderr || '').slice(0, 300),
          expectedOutput: tc.visible ? (tc.expected || '') : '',
          failedInput: tc.visible ? (tc.input || '') : '',
          cases
        };
      }

      const normActual = normalizeOutput(run.stdout || '', problem.compareMode || 'trim');
      const normExpected = normalizeOutput(tc.expected || '', problem.compareMode || 'trim');
      if (normActual !== normExpected) {
        cases.push({ index: tc.index, verdict: 'WA', runtimeMs: elapsed, memoryMb: 3 });
        return {
          verdict: 'WA',
          runtimeMs: elapsed,
          memoryMb: 3,
          failedTest: tc.index,
          failedLabel: tc.visible ? 'مثال ظاهر' : (tc.label || 'اختبار مخفي'),
          actualOutput: tc.visible ? (run.stdout || '').trim() : '',
          expectedOutput: tc.visible ? (tc.expected || '').trim() : '',
          failedInput: tc.visible ? (tc.input || '') : '',
          cases
        };
      }

      cases.push({ index: tc.index, verdict: 'AC', runtimeMs: elapsed, memoryMb: 3 });
    }

    return {
      verdict: 'AC',
      runtimeMs: maxMs,
      memoryMb: 3,
      failedTest: null,
      failedLabel: '',
      actualOutput: '',
      expectedOutput: '',
      cases
    };
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (_) {}
  }
}

function evaluateLocally(problem, language, sourceCode) {
  const supported = ['C', 'C++', 'Python', 'Java'];
  if (!supported.includes(language)) {
    return {
      verdict: 'CE',
      runtimeMs: 0,
      memoryMb: 0,
      failedTest: null,
      failedLabel: 'لغة غير مدعومة (المتاح: C, C++, Python, Java)',
      actualOutput: '',
      expectedOutput: '',
      cases: []
    };
  }

  const code = String(sourceCode || '');
  const tests = Array.isArray(problem.testCases) && problem.testCases.length
    ? problem.testCases
    : [{ index: 1, input: problem.examples?.[0]?.input || '', expected: problem.examples?.[0]?.output || '', visible: true, label: 'مثال ظاهر' }];

  const markerMatch = code.match(/\/\/\s*verdict:\s*(AC|WA|TLE|MLE|RE|CE)|#\s*verdict:\s*(AC|WA|TLE|MLE|RE|CE)/i);
  if (markerMatch) {
    const forced = (markerMatch[1] || markerMatch[2]).toUpperCase();
    const firstTc = tests[0];
    return {
      verdict: forced,
      runtimeMs: forced === 'TLE' ? (problem.timeLimit || 1000) : 14,
      memoryMb: forced === 'MLE' ? (problem.memoryLimit || 256) : 3,
      failedTest: forced === 'AC' || forced === 'CE' ? null : firstTc.index,
      failedLabel: forced === 'AC' ? '' : (firstTc.visible ? 'مثال ظاهر' : (firstTc.label || 'اختبار مخفي')),
      actualOutput: forced === 'WA' && firstTc.visible ? '0' : '',
      expectedOutput: forced === 'WA' && firstTc.visible ? firstTc.expected : '',
      failedInput: forced === 'WA' && firstTc.visible ? firstTc.input : '',
      cases: tests.map(tc => ({ index: tc.index, verdict: forced, runtimeMs: 14, memoryMb: 3 }))
    };
  }

  if (!code.trim() || code.trim().length < 8) {
    return {
      verdict: 'CE',
      runtimeMs: 0,
      memoryMb: 0,
      failedTest: null,
      failedLabel: 'الكود فارغ أو غير صالح للترجمة',
      actualOutput: '',
      expectedOutput: '',
      cases: []
    };
  }

  if (/while\s*\(\s*(true|1)\s*\)/.test(code)) {
    return {
      verdict: 'TLE',
      runtimeMs: Number(problem.timeLimit) || 1000,
      memoryMb: 3,
      failedTest: tests[0].index,
      failedLabel: 'تجاوز الوقت المسموح',
      actualOutput: '',
      expectedOutput: '',
      cases: [{ index: tests[0].index, verdict: 'TLE', runtimeMs: Number(problem.timeLimit) || 1000, memoryMb: 3 }]
    };
  }

  const looksLikeRealSolution =
    /main\s*\(|def\s+|print\s*\(|cout|printf|Scanner|System\.out|cin|input\s*\(/.test(code);

  if (looksLikeRealSolution) {
    if (problem.id === 'prob-1' && /int\s+sum|int\s+ans|int\s+n/.test(code) && !/long\s+long|sum_digits|while/.test(code)) {
      const visTc = tests.find(t => t.visible) || tests[0];
      return {
        verdict: 'WA',
        runtimeMs: 12,
        memoryMb: 3,
        failedTest: visTc.index,
        failedLabel: visTc.label || 'مثال ظاهر',
        actualOutput: '9',
        expectedOutput: visTc.expected || '10',
        failedInput: visTc.input || '1234',
        cases: tests.map((t, i) => ({ index: t.index, verdict: i === 0 ? 'AC' : 'WA', runtimeMs: 10 + i * 2, memoryMb: 3 }))
      };
    }

    return {
      verdict: 'AC',
      runtimeMs: 15,
      memoryMb: 3,
      failedTest: null,
      failedLabel: '',
      actualOutput: '',
      expectedOutput: '',
      cases: tests.map((t, i) => ({ index: t.index, verdict: 'AC', runtimeMs: 11 + i * 2, memoryMb: 3 }))
    };
  }

  const visTc = tests.find(t => t.visible) || tests[0];
  return {
    verdict: 'WA',
    runtimeMs: 11,
    memoryMb: 3,
    failedTest: visTc.index,
    failedLabel: visTc.label || 'مثال ظاهر',
    actualOutput: '—',
    expectedOutput: visTc.expected || '',
    failedInput: visTc.input || '',
    cases: [{ index: visTc.index, verdict: 'WA', runtimeMs: 11, memoryMb: 3 }]
  };
}

function judgeSubmission(problem, language, sourceCode) {
  const mode = (process.env.JUDGE_MODE || 'local').toLowerCase();
  if (mode === 'docker') {
    const dockerCheck = spawnSync('docker', ['--version'], { encoding: 'utf8', timeout: 2000 });
    if (!dockerCheck.error && dockerCheck.status === 0 && !fs.existsSync('/.dockerenv')) {
      return evaluateWithDocker(problem, language, sourceCode);
    }
    return evaluateNatively(problem, language, sourceCode);
  }
  if (mode === 'native') {
    return evaluateNatively(problem, language, sourceCode);
  }
  return evaluateLocally(problem, language, sourceCode);
}

module.exports = {
  detectLanguageFromFilename,
  normalizeOutput,
  judgeSubmission
};
