import { startBoss, closePool } from '@jc/db';
import { config } from './config.ts';
import { buildApp } from './app.ts';
import { heartbeat, startListener } from './lib/events.ts';

const boss = await startBoss();
const stopListener = await startListener(config.DATABASE_URL);
const app = await buildApp(boss);
const hb = setInterval(heartbeat, 25_000);

await app.listen({ port: config.PORT, host: '0.0.0.0' });
console.log(`api listening on :${config.PORT}`);

for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, async () => {
    clearInterval(hb);
    await app.close(); await stopListener(); await boss.stop(); await closePool();
    process.exit(0);
  });
}
