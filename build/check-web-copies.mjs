// DT-7 (ADR-0040 do budgetplus.api): confere que os arquivos listados em build/web-copies.txt sao iguais, byte a byte,
// aos do budgetplus.web. Sem argumentos, compara com o clone vizinho (../budgetplus.web), que e onde o CI baixa o main
// de la. Com --fix, copia de la para ca os que diferem ou faltam aqui.
//
//   node build/check-web-copies.mjs              # confere
//   node build/check-web-copies.mjs --fix        # traz as copias do budgetplus.web
//   BUDGETPLUS_WEB_DIR=/outro/caminho node build/check-web-copies.mjs
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const web = resolve(process.env.BUDGETPLUS_WEB_DIR ?? join(root, '..', 'budgetplus.web'));
const fix = process.argv.includes('--fix');

const list = readFileSync(join(root, 'build', 'web-copies.txt'), 'utf8')
  .split(/\r?\n/)
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'));

const problems = [];
if (list.length === 0) problems.push('build/web-copies.txt nao lista nenhum arquivo.');
const repeated = list.filter((path, i) => list.indexOf(path) !== i);
if (repeated.length > 0) problems.push(`build/web-copies.txt repete: ${[...new Set(repeated)].join(', ')}.`);
if (!existsSync(join(web, 'src'))) {
  console.error(`::error::budgetplus.web nao encontrado em ${web} (clone ao lado ou BUDGETPLUS_WEB_DIR).`);
  process.exit(1);
}

const fixed = [];
for (const path of new Set(list)) {
  const theirs = join(web, path);
  const ours = join(root, path);
  if (!existsSync(theirs)) {
    problems.push(`${path}: nao existe no budgetplus.web (saiu de la? tire da lista ou traga de volta).`);
    continue;
  }
  if (existsSync(ours) && readFileSync(ours).equals(readFileSync(theirs))) continue;
  if (fix) {
    mkdirSync(dirname(ours), { recursive: true });
    copyFileSync(theirs, ours);
    fixed.push(path);
    continue;
  }
  if (!existsSync(ours)) {
    problems.push(`${path}: falta aqui (rode com --fix para trazer do budgetplus.web).`);
    continue;
  }
  problems.push(`${path}: diferente do budgetplus.web (a mudanca nasce la; depois, --fix traz a copia).`);
  // A diferenca, para quem le o log do CI; sem o diff instalado, fica so o aviso.
  const diff = spawnSync('diff', ['-u', '--label', `budgetplus.web/${path}`, '--label', `budgetplus.account.web/${path}`, theirs, ours], {
    encoding: 'utf8',
  });
  if (diff.stdout) console.log(diff.stdout);
}

for (const path of fixed) console.log(`copiado do budgetplus.web: ${path}`);
if (problems.length > 0) {
  for (const problem of problems) console.error(`::error::${problem}`);
  process.exit(1);
}
console.log(`${list.length} arquivos iguais aos do budgetplus.web (${web}).`);
