import * as fs from 'fs';
import * as path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { setDoc, getDoc, doc } from 'firebase/firestore';

// Tests de firestore.rules contra el emulador. Cubren: mismo tenant OK, otro tenant DENY,
// sin auth DENY, y permisos por rol (asistente no borra).
//
// REQUISITO: emulador de Firestore corriendo. En CI lo levanta el step de firebase emulators.
// En local: firebase emulators:start --only firestore  (y luego npm run test:rules).
// Si no hay emulador, este suite se salta solo (describe.skip) para no romper el typecheck/build.

const PROJECT_ID = 'vetia-rules-test';
const RULES_PATH = path.resolve(__dirname, '../../../firestore.rules');
const hayEmulador = !!process.env.FIRESTORE_EMULATOR_HOST;

const describeIf = hayEmulador ? describe : describe.skip;

describeIf('firestore.rules - aislamiento por tenant', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: { rules: fs.readFileSync(RULES_PATH, 'utf8') },
    });
  });

  afterAll(async () => {
    if (testEnv) await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    // sembramos una consulta de orgA con datos de admin (Admin SDK se salta reglas).
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'consultas/c-orgA'), {
        orgId: 'orgA',
        veterinarioId: 'vetA',
        pacienteId: 'p1',
        estado: 'borrador',
      });
      await setDoc(doc(db, 'pacientes/p-legacy'), {
        veterinarioId: 'vetLegacy',
        nombre: 'Firulais',
      });
    });
  });

  function ctxOrg(uid: string, orgId: string, rol: string) {
    return testEnv.authenticatedContext(uid, { orgId, rol });
  }

  it('mismo tenant: lee su consulta', async () => {
    const db = ctxOrg('vetA', 'orgA', 'vet').firestore();
    await assertSucceeds(getDoc(doc(db, 'consultas/c-orgA')));
  });

  it('otro tenant: NO puede leer la consulta', async () => {
    const db = ctxOrg('vetB', 'orgB', 'admin').firestore();
    await assertFails(getDoc(doc(db, 'consultas/c-orgA')));
  });

  it('sin auth: NO puede leer', async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, 'consultas/c-orgA')));
  });

  it('usuario legacy (sin org) accede a su doc por veterinarioId', async () => {
    const db = testEnv.authenticatedContext('vetLegacy', {}).firestore();
    await assertSucceeds(getDoc(doc(db, 'pacientes/p-legacy')));
  });

  it('el contador HC NO es escribible desde el cliente', async () => {
    const db = ctxOrg('vetA', 'orgA', 'admin').firestore();
    await assertFails(setDoc(doc(db, 'configuracion/contadorHC_orgA'), { ultimo: 999 }));
  });

  it('asistente NO puede borrar una consulta de su org', async () => {
    const { deleteDoc } = await import('firebase/firestore');
    const db = ctxOrg('asisA', 'orgA', 'asistente').firestore();
    await assertFails(deleteDoc(doc(db, 'consultas/c-orgA')));
  });

  it('admin SI puede borrar una consulta de su org', async () => {
    const { deleteDoc } = await import('firebase/firestore');
    const db = ctxOrg('adminA', 'orgA', 'admin').firestore();
    await assertSucceeds(deleteDoc(doc(db, 'consultas/c-orgA')));
  });
});
