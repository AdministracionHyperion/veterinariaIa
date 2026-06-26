/* eslint-disable no-console */
/**
 * Seed minimo para E2E local: usuario Auth + tenant V2 sintetico.
 * SOLO corre contra emuladores (fail-closed sin FIRESTORE_EMULATOR_HOST).
 *
 * Uso (PowerShell, con emuladores arriba):
 *   cd api
 *   npm run seed:e2e-local
 */
import 'dotenv/config';
import * as admin from 'firebase-admin';
import { COLLECTIONS } from '../src/common/firebase/collections';

const E2E_EMAIL = process.env.E2E_EMAIL ?? 'vet@vetia.local';
const E2E_PASSWORD = process.env.E2E_PASSWORD ?? 'VetIA-Local-2026!';
const E2E_DISPLAY = process.env.E2E_DISPLAY ?? 'Vet E2E Local';
const E2E_ORG_ID = process.env.E2E_ORG_ID ?? 'org-e2e-local';
const E2E_VETERINARIA_ID = process.env.E2E_VETERINARIA_ID ?? E2E_ORG_ID;
const E2E_PLAN_OWNER_ID = process.env.E2E_PLAN_OWNER_ID ?? E2E_VETERINARIA_ID;
const E2E_MATRICULA = process.env.E2E_MATRICULA ?? 'TP-E2E-2026';

function init(): admin.app.App {
  if (!process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error('Sin FIRESTORE_EMULATOR_HOST: este seed SOLO corre contra el emulador.');
  }
  if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error('Sin FIREBASE_AUTH_EMULATOR_HOST: este seed SOLO corre contra el emulador.');
  }
  if (admin.apps.length && admin.apps[0]) return admin.apps[0];
  return admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'vethosia-production' });
}

async function main(): Promise<void> {
  const app = init();
  const auth = app.auth();
  const db = app.firestore();
  const now = admin.firestore.FieldValue.serverTimestamp();
  const vigenteHasta = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();

  let user: admin.auth.UserRecord;
  try {
    user = await auth.getUserByEmail(E2E_EMAIL);
    console.log(`[seed:e2e] usuario existente: ${E2E_EMAIL} (${user.uid})`);
  } catch {
    user = await auth.createUser({
      email: E2E_EMAIL,
      password: E2E_PASSWORD,
      displayName: E2E_DISPLAY,
      emailVerified: true,
    });
    console.log(`[seed:e2e] usuario creado: ${E2E_EMAIL} (${user.uid})`);
  }

  // Whitelist vacia = acceso permitido (fail-closed solo si lista con emails y no coincide).
  await db.collection(COLLECTIONS.configuracion).doc('acceso').set(
    { emailsPermitidos: [] },
    { merge: true },
  );
  console.log('[seed:e2e] configuracion/acceso: emailsPermitidos=[] (acceso abierto)');

  await db.collection(COLLECTIONS.veterinarios).doc(user.uid).set(
    {
      uid: user.uid,
      nombre: E2E_DISPLAY,
      email: E2E_EMAIL,
      telefono: '3000000000',
      whatsapp: '3000000000',
      ciudad: 'Bogota',
      sede: 'Clinica E2E Local',
      veterinaria: 'Clinica E2E Local',
      matriculaProfesional: E2E_MATRICULA,
      firmaProfesional: `${E2E_DISPLAY} - ${E2E_MATRICULA}`,
      creadoEn: now,
      actualizadoEn: now,
    },
    { merge: true },
  );
  console.log(`[seed:e2e] veterinarios/${user.uid} listo`);

  await db.collection(COLLECTIONS.organizaciones).doc(E2E_ORG_ID).set(
    {
      nombre: 'Clinica E2E Local',
      plan: 'pro',
      ciudad: 'Bogota',
      estado: 'activa',
      veterinariaId: E2E_VETERINARIA_ID,
      creadoEn: now,
      actualizadoEn: now,
    },
    { merge: true },
  );

  await db.collection(COLLECTIONS.veterinarias).doc(E2E_VETERINARIA_ID).set(
    {
      nombre: 'Clinica E2E Local',
      direccion: 'Calle E2E 123',
      ciudad: 'Bogota',
      pais: 'CO',
      telefono: '3000000000',
      emailContacto: E2E_EMAIL,
      orgId: E2E_ORG_ID,
      legacyOrgId: E2E_ORG_ID,
      planOwnerType: 'veterinaria',
      planOwnerId: E2E_PLAN_OWNER_ID,
      accountType: 'veterinaria',
      accountId: E2E_VETERINARIA_ID,
      estado: 'activa',
      smoke: true,
      createdAt: now,
      updatedAt: now,
    },
    { merge: true },
  );

  await db.collection(COLLECTIONS.miembros).doc(user.uid).set(
    {
      uid: user.uid,
      orgId: E2E_ORG_ID,
      rol: 'vet',
      role: 'veterinario',
      email: E2E_EMAIL,
      accountType: 'veterinaria',
      accountId: E2E_VETERINARIA_ID,
      veterinariaId: E2E_VETERINARIA_ID,
      membershipId: user.uid,
      planOwnerType: 'veterinaria',
      planOwnerId: E2E_PLAN_OWNER_ID,
      vinculoTipo: 'owner',
      estado: 'activo',
      creadoEn: now,
      actualizadoEn: now,
    },
    { merge: true },
  );

  await db.collection(COLLECTIONS.suscripciones).doc(`sub-${E2E_ORG_ID}`).set(
    {
      estado: 'activa',
      orgId: E2E_ORG_ID,
      veterinariaId: E2E_VETERINARIA_ID,
      planOwnerType: 'veterinaria',
      planOwnerId: E2E_PLAN_OWNER_ID,
      limiteHistoriasMes: 30,
      asientosMax: 1,
      vigenteHasta,
      smoke: true,
      creadoEn: now,
      actualizadoEn: now,
    },
    { merge: true },
  );

  await auth.setCustomUserClaims(user.uid, {
    orgId: E2E_ORG_ID,
    rol: 'vet',
    v: 2,
    role: 'veterinario',
    accountType: 'veterinaria',
    accountId: E2E_VETERINARIA_ID,
    veterinariaId: E2E_VETERINARIA_ID,
    membershipId: user.uid,
    planOwnerType: 'veterinaria',
    planOwnerId: E2E_PLAN_OWNER_ID,
    vinculoTipo: 'owner',
  });
  console.log(
    `[seed:e2e] tenant V2: orgId=${E2E_ORG_ID}, veterinariaId=${E2E_VETERINARIA_ID}, planOwnerId=${E2E_PLAN_OWNER_ID}`,
  );

  console.log('\nCredenciales E2E:');
  console.log(`  email: ${E2E_EMAIL}`);
  console.log(`  password: ${E2E_PASSWORD}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed:e2e] ERROR:', err);
    process.exit(1);
  });
