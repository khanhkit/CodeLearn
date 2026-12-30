import assert from 'node:assert/strict';
import {readFileSync, readdirSync, statSync} from 'node:fs';
import {join} from 'node:path';

const root = process.cwd();
const read = path => readFileSync(join(root, path), 'utf8');
const pkg = JSON.parse(read('package.json'));

assert(pkg.dependencies?.pg, 'The runtime must use node-postgres.');
for (const name of Object.keys(pkg.dependencies || {})) {
  assert(!/(sqlite|redis|embedded-postgres)/i.test(name), `Forbidden second runtime store: ${name}`);
}
assert(pkg.devDependencies?.['embedded-postgres'], 'Embedded PostgreSQL is permitted only as a disposable test fixture.');
assert(!pkg.dependencies?.['embedded-postgres'], 'Embedded PostgreSQL must never be a production dependency.');

const compose = read('compose.yaml');
const servicesBlock = compose.split(/^networks:\s*$/m, 1)[0].replace(/^services:\s*$/m, '');
const services = [...servicesBlock.matchAll(/^  ([a-z][a-z0-9_-]*):\s*$/gm)].map(match => match[1]);
assert.deepEqual(services, ['postgres', 'app'], 'Compose must contain exactly one PostgreSQL service and one app service.');
assert.match(compose, /DATABASE_URL:\s*postgresql:\/\/clab_app:/i, 'App must use the shared PostgreSQL cluster.');
assert.match(compose, /POSTGRES_USER:\s*postgres/, 'PostgreSQL service must own the database server.');
assert.match(compose, /CLAB_PG_BIND_ADDRESS:-127\.0\.0\.1/, 'PostgreSQL host binding must default to loopback.');
assert.match(read('tools/ci/isolate-host-runner.sh'), /PGSSLMODE.*verify-full/, 'Remote PostgreSQL connections must verify the server certificate and hostname.');
assert.match(read('tools/ci/isolate-host-runner.sh'), /PGSSLROOTCERT/, 'Remote PostgreSQL connections must provide a trusted CA file.');
const splitCompose = read('compose.split-host.yaml');
assert.match(splitCompose, /ssl=on/, 'Split-host PostgreSQL override must enable TLS.');
assert.match(splitCompose, /server\.crt/, 'Split-host PostgreSQL override must mount a server certificate.');
assert.match(splitCompose, /server\.key/, 'Split-host PostgreSQL override must mount a private server key.');
assert.doesNotMatch(read('Dockerfile'), /^FROM\s+postgres\b/im, 'The app image must not embed a database server.');

function sourceFiles(directory) {
  return readdirSync(join(root, directory)).flatMap(name => {
    const path = join(directory, name);
    return statSync(join(root, path)).isDirectory() ? sourceFiles(path) : [path];
  });
}
const runtimeFiles = [
  ...sourceFiles('apps'),
  ...sourceFiles('db'),
  'tools/ci/judge0-isolate-adapter.py',
].filter(path => /\.(?:ts|tsx|js|mjs|py|sql)$/.test(path));
for (const path of runtimeFiles) {
  const source = read(path);
  assert.doesNotMatch(source, /\b(?:sqlite|better-sqlite3|redis)\b/i, `Second database/cache implementation found in runtime file: ${path}`);
}
assert.match(read('apps/api/src/start.ts'), /DATABASE_URL_MUST_BE_POSTGRESQL/);
assert.match(read('tools/ci/judge0-isolate-adapter.py'), /psycopg\.connect\(DATABASE_URL/);
console.log('PASS: PostgreSQL is the sole runtime database; embedded PostgreSQL is test-only.');
