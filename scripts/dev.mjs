import { spawn } from 'node:child_process';
import path from 'node:path';

const rootDir = process.cwd();
const nodeBin = process.execPath;

function launch(name, args, cwd) {
  const child = spawn(nodeBin, args, {
    cwd,
    stdio: 'inherit',
    shell: false,
  });

  child.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });

  return child;
}

const serverProc = launch(
  'server',
  ['--watch', 'index.js'],
  path.join(rootDir, 'server')
);

const clientProc = launch(
  'client',
  [path.join(rootDir, 'client', 'node_modules', 'vite', 'bin', 'vite.js')],
  path.join(rootDir, 'client')
);

function shutdown() {
  serverProc.kill();
  clientProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
