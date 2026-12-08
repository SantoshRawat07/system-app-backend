// Development helper: starts the local project database if it is not already running.
// Only acts when MONGODB_URI points at this project's own local port (27018).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const PORT = 27018;

const isUp = () => new Promise((resolve) => {
  const socket = net.connect({ port: PORT, host: '127.0.0.1' });
  socket.once('connect', () => { socket.destroy(); resolve(true); });
  socket.once('error', () => resolve(false));
});

function findMongod() {
  if (process.platform !== 'win32') return 'mongod';
  const root = path.join(process.env.ProgramFiles || 'C:/Program Files', 'MongoDB', 'Server');
  if (!fs.existsSync(root)) return null;
  return fs.readdirSync(root).sort((a, b) => Number(b) - Number(a))
    .map((v) => path.join(root, v, 'bin', 'mongod.exe')).find((p) => fs.existsSync(p));
}

export async function ensureLocalDb(uri) {
  if (new RegExp(`(127[.]0[.]0[.]1|localhost):${PORT}`).test(uri) && !(await isUp())) {
    const mongod = findMongod();
    if (!mongod) console.error('[db] MongoDB is not installed, so the database cannot be started.');
    else {
      const data = path.join(os.homedir(), 'nrk-mongo-data');
      fs.mkdirSync(data, { recursive: true });
      console.log(`[db] Starting local database (data: ${data})`);
      const child = spawn(mongod, ['--dbpath', data, '--port', String(PORT), '--bind_ip', '127.0.0.1', '--logpath', `${data}.log`, '--logappend'],
        { detached: true, stdio: 'ignore', windowsHide: true });
      child.on('error', (e) => console.error('[db] Could not start MongoDB:', e.message));
      child.unref();
      for (let i = 0; i < 60 && !(await isUp()); i++) await new Promise((r) => setTimeout(r, 500));
      console.log((await isUp()) ? '[db] Database is ready' : `[db] Database did not start. See ${data}.log`);
    }
  }
}
