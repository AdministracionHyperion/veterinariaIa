import * as fs from 'fs';
import * as path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

const PROJECT_ID = 'vetia-storage-rules-test';
const RULES_PATH = path.resolve(__dirname, '../../../storage.rules');
const hayEmulador = !!process.env.FIREBASE_STORAGE_EMULATOR_HOST;

const describeIf = hayEmulador ? describe : describe.skip;

describeIf('storage.rules - fotos de pacientes', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      storage: { rules: fs.readFileSync(RULES_PATH, 'utf8') },
    });
  });

  afterAll(async () => {
    if (testEnv) await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearStorage();
  });

  function ctxOrg(uid: string, orgId: string, rol: string) {
    return testEnv.authenticatedContext(uid, { orgId, rol });
  }

  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

  it('org-scoped: miembro de la org puede subir y leer', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac1/foto.png');
    await assertSucceeds(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
    await assertSucceeds(getBytes(objectRef));
  });

  it('org-scoped: otro tenant no puede subir', async () => {
    const storage = ctxOrg('vetB', 'orgB', 'admin').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac1/foto.png');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });

  it('legacy uid: dueño puede subir en ruta de dos segmentos', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'fotos-pacientes/vetA/pac1');
    await assertSucceeds(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });

  it('ruta no permitida: denegada', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'otros/vetA/secret.png');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });
});
