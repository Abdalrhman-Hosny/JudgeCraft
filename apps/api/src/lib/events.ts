import pg from 'pg';
import type { ServerResponse } from 'node:http';

/**
 * One LISTEN connection per API process; fans out to SSE connections.
 * The worker (separate process) publishes with pg_notify('jc_events', json) inside its transaction,
 * so events are only delivered after COMMIT.
 */
type Conn = { userId: number; collegeId: number | null; level: number | null; res: ServerResponse };
const conns = new Set<Conn>();

export function addConn(c: Conn) {
  conns.add(c);
  return () => conns.delete(c);
}

function dispatch(raw: string) {
  let ev: any;
  try { ev = JSON.parse(raw); } catch { return; }
  for (const c of conns) {
    const toUser = ev.userId != null && ev.userId === c.userId;
    const toLevel = ev.userId == null && ev.collegeId === c.collegeId && (ev.level == null || ev.level === c.level);
    if (toUser || toLevel) c.res.write(`event: ${ev.t}\ndata: ${raw}\n\n`);
  }
}

export async function startListener(url: string) {
  let stopped = false;
  let client: pg.Client | undefined;
  const connect = async () => {
    client = new pg.Client({ connectionString: url });
    client.on('error', () => {});
    client.on('end', () => { if (!stopped) setTimeout(() => connect().catch(() => {}), 2000); });
    client.on('notification', (m) => m.payload && dispatch(m.payload));
    await client.connect();
    await client.query('LISTEN jc_events');
  };
  await connect();
  return async () => { stopped = true; await client?.end().catch(() => {}); };
}

export const heartbeat = () => { for (const c of conns) c.res.write(': ping\n\n'); };
