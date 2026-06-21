/**
 * Static guard for commercial builds.
 *
 * The frontend may use Firebase Auth, but Firestore, Storage and callable Cloud
 * Functions must not expand beyond the documented legacy allowlist.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import ts from 'typescript';

const SRC_DIR = join(process.cwd(), 'src');
const DOC_PATH = 'docs/qa/FIRESTORE_LEGACY_EXIT_PLAN.md';

const BLOCKED_FIREBASE_MODULES = new Set([
  'firebase/firestore',
  'firebase/functions',
  'firebase/storage',
]);

const LOCAL_FIREBASE_DB = '@vetia/local-firebase-db';
const LOCAL_FIREBASE_STORAGE = '@vetia/local-firebase-storage';

const ALLOWLIST = new Map(
  Object.entries({
    'src/features/auth/hooks.tsx': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
    'src/features/brigadas/api.ts': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
    'src/features/consultas/api.ts': new Set([
      'firebase/functions',
      'firebase/storage',
      LOCAL_FIREBASE_STORAGE,
    ]),
    'src/features/consultas/data.ts': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
    'src/features/consultas/hooks.ts': new Set(['firebase/storage', LOCAL_FIREBASE_STORAGE]),
    'src/features/pacientes/api.ts': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
    'src/lib/firebase.ts': new Set(['firebase/firestore', 'firebase/storage']),
    'src/lib/logoStorage.ts': new Set(['firebase/storage', LOCAL_FIREBASE_STORAGE]),
    'src/lib/mappers.ts': new Set(['firebase/firestore']),
    'src/lib/orgContext.ts': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
    'src/pages/DetalleConsulta.tsx': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
    'src/pages/NuevosPaciente.tsx': new Set(['firebase/storage', LOCAL_FIREBASE_STORAGE]),
    'src/pages/Perfil.tsx': new Set(['firebase/firestore', LOCAL_FIREBASE_DB]),
  }),
);

const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx']);
const TEST_FILE_PATTERN = /(?:^|[\\/])(?:test|__tests__)[\\/]|\.test\.[tj]sx?$|\.spec\.[tj]sx?$/;

function toPosix(path) {
  return path.split(sep).join('/');
}

function collectSourceFiles(dir) {
  if (!existsSync(dir)) return [];

  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(fullPath);
    if (!entry.isFile()) return [];
    if (!SOURCE_EXTENSIONS.has(extname(entry.name))) return [];
    if (TEST_FILE_PATTERN.test(fullPath)) return [];
    return [fullPath];
  });
}

function scriptKindFor(filePath) {
  const ext = extname(filePath);
  if (ext === '.tsx') return ts.ScriptKind.TSX;
  if (ext === '.jsx') return ts.ScriptKind.JSX;
  if (ext === '.js') return ts.ScriptKind.JS;
  return ts.ScriptKind.TS;
}

function isLocalFirebaseModule(source) {
  return source.endsWith('/lib/firebase') || source.endsWith('/services/firebase');
}

function normalizeImportSource(source) {
  return source.replaceAll('\\', '/');
}

function localFirebaseBoundaryImports(node, source) {
  if (!isLocalFirebaseModule(source)) return [];
  if (!node.importClause?.namedBindings || !ts.isNamedImports(node.importClause.namedBindings)) {
    return [];
  }

  return node.importClause.namedBindings.elements.flatMap((element) => {
    const importedName = element.propertyName?.text ?? element.name.text;
    if (importedName === 'db') return [LOCAL_FIREBASE_DB];
    if (importedName === 'storage') return [LOCAL_FIREBASE_STORAGE];
    return [];
  });
}

function collectBoundaryImports(filePath) {
  const sourceText = readFileSync(filePath, 'utf8');
  const sf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, scriptKindFor(filePath));
  const imports = [];

  function visit(node) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const source = normalizeImportSource(node.moduleSpecifier.text);
      if (BLOCKED_FIREBASE_MODULES.has(source)) imports.push(source);
      imports.push(...localFirebaseBoundaryImports(node, source));
    }
    ts.forEachChild(node, visit);
  }

  visit(sf);
  return imports;
}

const files = collectSourceFiles(SRC_DIR);
const violations = [];
const observed = [];

for (const file of files) {
  const rel = toPosix(relative(process.cwd(), file));
  const imports = collectBoundaryImports(file);
  if (imports.length === 0) continue;

  const allowed = ALLOWLIST.get(rel);
  for (const importSource of imports) {
    observed.push({ file: rel, importSource });
    if (!allowed?.has(importSource)) {
      violations.push({ file: rel, importSource });
    }
  }
}

if (violations.length > 0) {
  console.error('[guard-commercial-client-boundaries] Direct Firebase boundary rejected:');
  for (const violation of violations) {
    console.error(`- ${violation.file}: ${violation.importSource}`);
  }
  console.error(`See ${DOC_PATH} before expanding the allowlist.`);
  process.exit(1);
}

console.log(
  `[guard-commercial-client-boundaries] OK - ${observed.length} documented Firebase boundary imports match the legacy allowlist.`,
);
