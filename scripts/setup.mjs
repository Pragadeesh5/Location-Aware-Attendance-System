import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
for (const folder of ['', 'server', 'client']) {
  const destination = resolve(root, folder, '.env');
  if (existsSync(destination)) { console.log('Kept existing ' + folder + '/.env'); continue; }
  let text = readFileSync(resolve(root, folder, '.env.example'), 'utf8');
  text = text.replace(/^((?:JWT_SECRET|ADMIN_INVITE|RATE_LIMIT_SECRET)=).+$/gm, (_, key) => key + randomBytes(32).toString('hex'));
  writeFileSync(destination, text, { mode: 0o600 });
  console.log('Created ' + folder + '/.env');
}
console.log('Docker uses root .env. Local Node uses server/.env. Read ADMIN_INVITE from the matching file to register your admin.');
