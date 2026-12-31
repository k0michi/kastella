import * as fs from 'fs/promises';

async function main() {
  await fs.rm('dist', { recursive: true, force: true });
  await fs.rm('public', { recursive: true, force: true });
}

main();