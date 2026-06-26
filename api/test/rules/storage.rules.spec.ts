import * as fs from 'fs';
import * as path from 'path';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getBytes } from 'firebase/storage';

jest.setTimeout(30000);

const PROJECT_ID = 'vetia-rules-test';
const RULES_PATH = path.resolve(__dirname, '../../../storage.rules');
const hayEmulador =
  !!process.env.FIREBASE_STORAGE_EMULATOR_HOST && !!process.env.FIRESTORE_EMULATOR_HOST;

const describeIf = hayEmulador ? describe : describe.skip;

describeIf('storage.rules - aislamiento por tenant', () => {
  let testEnv: RulesTestEnvironment;

  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: `
          rules_version = '2';
          service cloud.firestore {
            match /databases/{database}/documents {
              match /pacientes/{id} {
                allow read: if request.auth != null;
                allow write: if false;
              }
              match /{document=**} {
                allow read, write: if false;
              }
            }
          }
        `,
      },
      storage: { rules: fs.readFileSync(RULES_PATH, 'utf8') },
    });
  });

  afterAll(async () => {
    if (testEnv) await testEnv.cleanup();
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.clearStorage();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      const storage = ctx.storage();
      await setDoc(doc(db, 'pacientes/pac1'), {
        orgId: 'orgA',
        veterinarioId: 'vetA',
      });
      await uploadBytes(
        ref(storage, 'historiales/orgA/consulta-1.pdf'),
        new Uint8Array([37, 80, 68, 70]),
        { contentType: 'application/pdf' },
      );
      await uploadBytes(
        ref(storage, 'fotos-pacientes/orgA/pac1/foto-seed.png'),
        png,
        { contentType: 'image/png' },
      );
    });
  });

  function ctxOrg(uid: string, orgId: string, rol: string) {
    return testEnv.authenticatedContext(uid, { orgId, rol });
  }

  function ctxClaims(uid: string, claims: Record<string, unknown>) {
    return testEnv.authenticatedContext(uid, claims);
  }

  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const pdf = new Uint8Array([37, 80, 68, 70]);

  it('historiales: miembro de la org puede leer su PDF', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'historiales/orgA/consulta-1.pdf');
    await assertSucceeds(getBytes(objectRef));
  });

  it('historiales: otro tenant no puede leer PDF ajeno', async () => {
    const storage = ctxOrg('vetB', 'orgB', 'admin').storage();
    const objectRef = ref(storage, 'historiales/orgA/consulta-1.pdf');
    await assertFails(getBytes(objectRef));
  });

  it('historiales: cliente no puede escribir ni en su propia org', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'historiales/orgA/consulta-2.pdf');
    await assertFails(uploadBytes(objectRef, pdf, { contentType: 'application/pdf' }));
  });

  it('historiales legacy plano: lectura denegada aunque este autenticado', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'historiales/consulta-legacy.pdf');
    await assertFails(getBytes(objectRef));
  });

  it('org-scoped: miembro de la org puede subir y leer', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac1/foto.png');
    await assertSucceeds(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
    await assertSucceeds(getBytes(objectRef));
  });

  it('org-scoped: otro tenant no puede leer foto ajena', async () => {
    const storage = ctxOrg('vetB', 'orgB', 'admin').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac1/foto-seed.png');
    await assertFails(getBytes(objectRef));
  });

  it('org-scoped: otro tenant no puede subir', async () => {
    const storage = ctxOrg('vetB', 'orgB', 'admin').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac1/foto.png');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });

  it('org-scoped: no permite subir foto si el paciente no existe en la org', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac-inexistente/foto.png');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });

  it('org-scoped: no permite nombres arbitrarios ni svg', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'fotos-pacientes/orgA/pac1/avatar.svg');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/svg+xml' }),
    );
  });

  it('legacy uid: no permite nuevas escrituras en ruta de dos segmentos', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'fotos-pacientes/vetA/pac1');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });

  it('logos entidad: admin_entidad puede subir logo de su entidad', async () => {
    const storage = ctxClaims('adminEnt', { role: 'admin_entidad', entidadId: 'entA', orgId: 'orgA' }).storage();
    const objectRef = ref(storage, 'logos/entidades/entA/logo.png');
    await assertSucceeds(uploadBytes(objectRef, png, { contentType: 'image/png' }));
  });

  it('logos entidad: admin_entidad no puede subir logo de otra entidad', async () => {
    const storage = ctxClaims('adminEnt', { role: 'admin_entidad', entidadId: 'entA', orgId: 'orgA' }).storage();
    const objectRef = ref(storage, 'logos/entidades/entB/logo.png');
    await assertFails(uploadBytes(objectRef, png, { contentType: 'image/png' }));
  });

  it('logos veterinaria: admin_veterinaria puede subir logo de su veterinaria', async () => {
    const storage = ctxClaims('adminVet', { role: 'admin_veterinaria', veterinariaId: 'vetA', orgId: 'orgA' }).storage();
    const objectRef = ref(storage, 'logos/veterinarias/vetA/logo.webp');
    await assertSucceeds(uploadBytes(objectRef, png, { contentType: 'image/webp' }));
  });

  it('logos: superadmin puede subir logo de cualquier cuenta', async () => {
    const storage = ctxClaims('root', { role: 'superadmin' }).storage();
    const objectRef = ref(storage, 'logos/veterinarias/vetB/logo.svg');
    await assertSucceeds(uploadBytes(objectRef, png, { contentType: 'image/svg+xml' }));
  });

  it('logos: rechaza archivos que no son imagen', async () => {
    const storage = ctxClaims('adminEnt', { role: 'admin_entidad', entidadId: 'entA', orgId: 'orgA' }).storage();
    const objectRef = ref(storage, 'logos/entidades/entA/logo.pdf');
    await assertFails(uploadBytes(objectRef, pdf, { contentType: 'application/pdf' }));
  });

  it('ruta no permitida: denegada', async () => {
    const storage = ctxOrg('vetA', 'orgA', 'vet').storage();
    const objectRef = ref(storage, 'otros/vetA/secret.png');
    await assertFails(
      uploadBytes(objectRef, png, { contentType: 'image/png' }),
    );
  });
});
