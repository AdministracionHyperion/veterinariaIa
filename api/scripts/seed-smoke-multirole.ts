/* eslint-disable no-console */
/**
 * Seed controlado para smoke multirol local.
 * Falla cerrado sin emuladores; no usar contra datos live.
 */
import 'dotenv/config';
import * as admin from 'firebase-admin';
import {
  assertSmokeEmulatorEnv,
  SMOKE_IDS,
  smokeUsers,
  type SmokeUserFixture,
} from './smoke-multirole-fixture';
import { COLLECTIONS, consumoDocId, periodoActual } from '../src/common/firebase/collections';

const FIELD_VALUE = admin.firestore.FieldValue;

function stripUndefined<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

function init(): admin.app.App {
  assertSmokeEmulatorEnv();
  if (admin.apps.length && admin.apps[0]) return admin.apps[0];
  return admin.initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'vethosia-production' });
}

async function upsertAuthUser(auth: admin.auth.Auth, user: SmokeUserFixture): Promise<void> {
  try {
    await auth.updateUser(user.uid, {
      email: user.email,
      password: user.password,
      displayName: user.displayName,
      emailVerified: true,
      disabled: false,
    });
    console.log(`[seed:smoke] usuario actualizado: ${user.key} (${user.uid})`);
  } catch {
    await auth.createUser({
      uid: user.uid,
      email: user.email,
      password: user.password,
      displayName: user.displayName,
      emailVerified: true,
      disabled: false,
    });
    console.log(`[seed:smoke] usuario creado: ${user.key} (${user.uid})`);
  }
  await auth.setCustomUserClaims(user.uid, user.claims);
  console.log(`[seed:smoke] claims V2 listos: ${user.key}`);
}

async function deleteWhereResourceId(
  db: admin.firestore.Firestore,
  collection: string,
  resourceIds: string[],
): Promise<void> {
  const snap = await db.collection(collection).where('resourceId', 'in', resourceIds).get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}

async function seedFirestore(db: admin.firestore.Firestore): Promise<void> {
  const now = new Date();
  const currentPeriod = periodoActual(now);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const future = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const consumoJobDocId = consumoDocId(SMOKE_IDS.consumoJobScopeId, currentPeriod);

  await deleteWhereResourceId(db, COLLECTIONS.jobEventos, [
    SMOKE_IDS.vacunaId,
    SMOKE_IDS.invitacionId,
    consumoJobDocId,
  ]);

  await db.collection(COLLECTIONS.configuracion).doc('acceso').set(
    { emailsPermitidos: [] },
    { merge: true },
  );

  await db.collection(COLLECTIONS.configuracion).doc(SMOKE_IDS.contadorHcId).set({
    ultimo: 0,
    orgId: SMOKE_IDS.veterinariaId,
    smoke: true,
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.organizaciones).doc(SMOKE_IDS.orgId).set({
    nombre: 'Entidad Smoke Vethos',
    plan: 'enterprise',
    ciudad: 'Bogota',
    estado: 'activa',
    entidadId: SMOKE_IDS.entidadId,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.entidades).doc(SMOKE_IDS.entidadId).set({
    nombre: 'Entidad Smoke Vethos',
    tipo: 'entidad',
    direccion: 'Carrera Smoke 123',
    ciudad: 'Bogota',
    pais: 'CO',
    telefono: '3000000000',
    emailContacto: 'smoke.entidad@vetia.local',
    estado: 'activa',
    legacyOrgId: SMOKE_IDS.orgId,
    planOwnerType: 'entidad',
    planOwnerId: SMOKE_IDS.entidadId,
    smoke: true,
    createdAt: FIELD_VALUE.serverTimestamp(),
    updatedAt: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.veterinarias).doc(SMOKE_IDS.veterinariaId).set({
    nombre: 'Clinica Smoke Vethos',
    direccion: 'Calle Smoke 45',
    ciudad: 'Bogota',
    pais: 'CO',
    telefono: '3001112233',
    emailContacto: 'smoke.veterinaria@vetia.local',
    orgId: SMOKE_IDS.orgId,
    legacyOrgId: SMOKE_IDS.orgId,
    entidadId: SMOKE_IDS.entidadId,
    planOwnerType: 'entidad',
    planOwnerId: SMOKE_IDS.entidadId,
    accountType: 'veterinaria',
    accountId: SMOKE_IDS.veterinariaId,
    estado: 'activa',
    smoke: true,
    createdAt: FIELD_VALUE.serverTimestamp(),
    updatedAt: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.organizaciones).doc(SMOKE_IDS.orgVeterinariaIndependienteId).set({
    nombre: 'Clinica Independiente Smoke Vethos',
    plan: 'pro',
    ciudad: 'Medellin',
    estado: 'activa',
    veterinariaId: SMOKE_IDS.veterinariaIndependienteId,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.veterinarias).doc(SMOKE_IDS.veterinariaIndependienteId).set({
    nombre: 'Clinica Independiente Smoke Vethos',
    direccion: 'Avenida Smoke 89',
    ciudad: 'Medellin',
    pais: 'CO',
    telefono: '3002223344',
    emailContacto: 'smoke.vet.ind@vetia.local',
    orgId: SMOKE_IDS.orgVeterinariaIndependienteId,
    legacyOrgId: SMOKE_IDS.orgVeterinariaIndependienteId,
    planOwnerType: 'veterinaria',
    planOwnerId: SMOKE_IDS.veterinariaIndependienteId,
    accountType: 'veterinaria',
    accountId: SMOKE_IDS.veterinariaIndependienteId,
    estado: 'activa',
    smoke: true,
    createdAt: FIELD_VALUE.serverTimestamp(),
    updatedAt: FIELD_VALUE.serverTimestamp(),
  });

  for (const user of smokeUsers()) {
    if (user.key !== 'superadmin') {
      await db.collection(COLLECTIONS.miembros).doc(String(user.claims.membershipId)).set(
        stripUndefined({
          uid: user.uid,
          email: user.email,
          orgId: user.claims.orgId,
          rol: user.claims.rol,
          role: user.claims.role,
          accountType: user.claims.accountType,
          accountId: user.claims.accountId,
          entidadId: user.claims.entidadId,
          veterinariaId: user.claims.veterinariaId ?? null,
          membershipId: user.claims.membershipId,
          planOwnerType: user.claims.planOwnerType,
          planOwnerId: user.claims.planOwnerId,
          vinculoTipo: user.claims.vinculoTipo,
          estado: 'activo',
          smoke: true,
          creadoEn: FIELD_VALUE.serverTimestamp(),
          actualizadoEn: FIELD_VALUE.serverTimestamp(),
        }),
      );
    }

    const esVetConFirma = user.key === 'veterinario' || user.key === 'veterinario_individual';
    const veterinariaNombre =
      user.key === 'admin_veterinaria_independiente'
        ? 'Clinica Independiente Smoke Vethos'
        : user.key === 'superadmin' || user.key === 'veterinario_individual'
          ? null
          : 'Clinica Smoke Vethos';
    await db.collection(COLLECTIONS.veterinarios).doc(user.uid).set({
      uid: user.uid,
      nombre: user.displayName,
      email: user.email,
      telefono: '3001234567',
      whatsapp: '3001234567',
      ciudad: 'Bogota',
      sede: veterinariaNombre,
      veterinaria: veterinariaNombre,
      matriculaProfesional: esVetConFirma ? 'TP-SMOKE-2026' : null,
      firmaProfesional: esVetConFirma ? `${user.displayName} - TP-SMOKE-2026` : null,
      smoke: true,
      creadoEn: FIELD_VALUE.serverTimestamp(),
      actualizadoEn: FIELD_VALUE.serverTimestamp(),
    });
  }

  await db.collection(COLLECTIONS.suscripciones).doc(SMOKE_IDS.suscripcionId).set({
    estado: 'activa',
    orgId: SMOKE_IDS.orgId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    planOwnerType: 'entidad',
    planOwnerId: SMOKE_IDS.entidadId,
    limiteHistoriasMes: 20,
    asientosMax: 10,
    vigenteHasta: future,
    smoke: true,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.suscripciones).doc(SMOKE_IDS.suscripcionVetIndividualId).set({
    estado: 'trial_activa',
    veterinarioId: 'uid_smoke_vet_individual_20260621',
    planOwnerType: 'vet',
    planOwnerId: SMOKE_IDS.vetIndividualPlanOwnerId,
    limiteHistoriasMes: 10,
    asientosMax: 1,
    trialHasta: future,
    smoke: true,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.suscripciones).doc(SMOKE_IDS.suscripcionVeterinariaIndependienteId).set({
    estado: 'activa',
    orgId: SMOKE_IDS.orgVeterinariaIndependienteId,
    veterinariaId: SMOKE_IDS.veterinariaIndependienteId,
    planOwnerType: 'veterinaria',
    planOwnerId: SMOKE_IDS.veterinariaIndependienteId,
    limiteHistoriasMes: 20,
    asientosMax: 5,
    vigenteHasta: future,
    smoke: true,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.consumos).doc(consumoDocId(SMOKE_IDS.orgId, currentPeriod)).set({
    scopeId: SMOKE_IDS.orgId,
    periodo: currentPeriod,
    usados: 0,
    limite: 20,
    orgId: SMOKE_IDS.orgId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    smoke: true,
  });

  await db.collection(COLLECTIONS.consumos).doc(consumoJobDocId).set({
    scopeId: SMOKE_IDS.consumoJobScopeId,
    periodo: currentPeriod,
    usados: 4,
    limite: 5,
    orgId: SMOKE_IDS.orgId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    veterinarioId: 'uid_smoke_veterinario_20260621',
    smoke: true,
  });

  await db.collection(COLLECTIONS.pacientes).doc(SMOKE_IDS.pacienteId).set({
    nombre: 'Luna Smoke',
    especie: 'canino',
    raza: 'mestiza',
    sexo: 'hembra',
    estadoReproductivo: 'castrado',
    color: 'dorado',
    propietario: {
      nombre: 'Propietario Smoke',
      telefono: '3001234567',
      whatsapp: '3001234567',
      email: 'propietario.smoke@vetia.local',
      codigoPais: '57',
    },
    veterinarioId: 'uid_smoke_veterinario_20260621',
    orgId: SMOKE_IDS.orgId,
    accountType: 'veterinaria',
    accountId: SMOKE_IDS.veterinariaId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    planOwnerType: 'entidad',
    planOwnerId: SMOKE_IDS.entidadId,
    smoke: true,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.consultas).doc(SMOKE_IDS.consultaId).set({
    pacienteId: SMOKE_IDS.pacienteId,
    veterinarioId: 'uid_smoke_veterinario_20260621',
    orgId: SMOKE_IDS.orgId,
    accountType: 'veterinaria',
    accountId: SMOKE_IDS.veterinariaId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    planOwnerType: 'entidad',
    planOwnerId: SMOKE_IDS.entidadId,
    estado: 'borrador',
    motivo: 'Control smoke de gastroenteritis leve',
    prioridad: 'rutina',
    transcripcion: 'Paciente canina con vomito aislado, hidratacion conservada y apetito parcial.',
    signosVitales: {
      peso: 12.4,
      temperatura: 38.5,
      frecuenciaCardiaca: 92,
      frecuenciaRespiratoria: 28,
      condicionCorporal: 3,
    },
    soap: {
      subjetivo: 'Vomito aislado desde la manana, sin diarrea.',
      objetivo: 'Mucosas rosadas, hidratacion conservada, abdomen blando.',
      analisis: 'Gastroenteritis leve sin signos de alarma.',
      plan: 'Dieta blanda 24 horas, antiemetico si reaparece vomito y control en 48 horas.',
      generadoPorIA: true,
      medicamentosSugeridos: [
        {
          nombre: 'Maropitant',
          dosis: '1 mg/kg',
          via: 'SC',
          frecuencia: 'cada 24h',
          duracion: '1 dia',
        },
      ],
    },
    diagnosticoEstructurado: [
      {
        nombre: 'Gastroenteritis leve',
        certeza: 'presuntivo',
        origen: 'manual',
      },
    ],
    smoke: true,
    fechaHora: FIELD_VALUE.serverTimestamp(),
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.vacunas).doc(SMOKE_IDS.vacunaId).set({
    nombre: 'Rabia smoke',
    pacienteId: SMOKE_IDS.pacienteId,
    veterinarioId: 'uid_smoke_veterinario_20260621',
    orgId: SMOKE_IDS.orgId,
    accountId: SMOKE_IDS.veterinariaId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    proximaDosis: yesterday,
    estado: 'proxima',
    smoke: true,
    creadoEn: FIELD_VALUE.serverTimestamp(),
    actualizadoEn: FIELD_VALUE.serverTimestamp(),
  });

  await db.collection(COLLECTIONS.invitaciones).doc(SMOKE_IDS.invitacionId).set({
    email: 'invitado.smoke@vetia.local',
    rol: 'vet',
    role: 'veterinario',
    estado: 'pendiente',
    exp: now.getTime() - 60 * 60 * 1000,
    creadoPor: 'uid_smoke_admin_veterinaria_20260621',
    orgId: SMOKE_IDS.orgId,
    entidadId: SMOKE_IDS.entidadId,
    veterinariaId: SMOKE_IDS.veterinariaId,
    smoke: true,
    creadoEn: FIELD_VALUE.serverTimestamp(),
  });
}

async function main(): Promise<void> {
  const app = init();
  const auth = app.auth();
  const db = app.firestore();

  for (const user of smokeUsers()) {
    await upsertAuthUser(auth, user);
  }
  await seedFirestore(db);

  console.log('[seed:smoke] dataset multirole listo en emulador.');
  console.log('[seed:smoke] usuarios: veterinario, admin_veterinaria, admin_entidad, superadmin.');
  console.log('[seed:smoke] password local/emulador: VetIA-Smoke-Local-2026! (no productiva).');
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[seed:smoke] ERROR:', err);
    process.exit(1);
  });
