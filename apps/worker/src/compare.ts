/** Output comparison for the three built-in checkers. 'custom' arrives with the Judge step. */
export type CheckerKind = 'exact' | 'tokens' | 'float';

export function compareOutput(kind: CheckerKind, actual: string, expected: string, epsilon = 1e-6): boolean {
  switch (kind) {
    case 'exact':
      return actual === expected;
    case 'tokens':
      return norm(actual) === norm(expected);
    case 'float': {
      const a = tokens(actual), b = tokens(expected);
      if (a.length !== b.length) return false;
      return a.every((x, i) => {
        const nx = Number(x), ny = Number(b[i]);
        if (Number.isFinite(nx) && Number.isFinite(ny)) {
          return Math.abs(nx - ny) <= epsilon * Math.max(1, Math.abs(ny));
        }
        return x === b[i];
      });
    }
  }
}
const tokens = (s: string) => s.split(/\s+/).filter(Boolean);
const norm = (s: string) => tokens(s).join(' ');
