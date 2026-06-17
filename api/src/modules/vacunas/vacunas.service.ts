import { Injectable, NotFoundException } from '@nestjs/common';
import { VacunasRepository } from './vacunas.repository';
import { VacunaDoc, calcularEstadoVacuna } from './vacuna.types';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso, filtroTenantRuntime, scopeClinicoParaCrearV2 } from '../../common/auth/access';
import { PacientesService } from '../pacientes/pacientes.service';
import { PacienteDoc } from '../pacientes/paciente.types';
import { stripUndefinedFields } from '../../common/utils/strip-undefined-fields';

export interface CrearVacunaInput {
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
  notas?: string;
}

@Injectable()
export class VacunasService {
  constructor(
    private readonly repo: VacunasRepository,
    private readonly pacientes: PacientesService,
  ) {}

  // Devuelve la vacuna con su estado calculado (no se persiste el estado).
  private conEstado(v: VacunaDoc, hoy = new Date()): VacunaDoc {
    return { ...v, estado: calcularEstadoVacuna(v.proximaDosis, hoy) };
  }

  async crear(input: CrearVacunaInput, user: AuthUser): Promise<VacunaDoc> {
    const paciente = await this.assertPacienteDelTenant(input.pacienteId, user);
    const payload = stripUndefinedFields({
      ...input,
      orgId: user.orgId,
      veterinarioId: user.uid,
      ...scopeClinicoParaCrearV2(user, paciente),
    }) as Omit<VacunaDoc, 'id' | 'estado'>;
    const v = await this.repo.crear(payload);
    return this.conEstado(v);
  }

  async listarPorPaciente(pacienteId: string, user: AuthUser): Promise<VacunaDoc[]> {
    await this.assertPacienteDelTenant(pacienteId, user);
    const vacunas = await this.repo.listarPorPaciente(pacienteId);
    // filtramos por tenant a mano (defensa en profundidad).
    return vacunas.filter((v) => this.accesible(user, v)).map((v) => this.conEstado(v));
  }

  async actualizar(id: string, campos: Partial<CrearVacunaInput>, user: AuthUser): Promise<VacunaDoc> {
    const v = await this.repo.getById(id);
    assertAcceso(user, v);
    await this.assertPacienteDelTenant(v.pacienteId, user);
    const payload = stripUndefinedFields({ ...campos }) as Partial<CrearVacunaInput>;
    await this.repo.actualizar(id, payload);
    return this.conEstado({ ...v, ...payload });
  }

  async actualizarPorPaciente(
    pacienteId: string,
    vacunaId: string,
    campos: Partial<CrearVacunaInput>,
    user: AuthUser,
  ): Promise<VacunaDoc> {
    await this.assertPacienteDelTenant(pacienteId, user);
    const v = await this.repo.getById(vacunaId);
    assertAcceso(user, v);
    if (v.pacienteId !== pacienteId) {
      throw new NotFoundException(`Vacuna ${vacunaId} no pertenece al paciente ${pacienteId}.`);
    }
    const payload = stripUndefinedFields({ ...campos }) as Partial<CrearVacunaInput>;
    await this.repo.actualizar(vacunaId, payload);
    return this.conEstado({ ...v, ...payload });
  }

  async eliminar(id: string, user: AuthUser): Promise<{ eliminado: true }> {
    const v = await this.repo.getById(id);
    assertAcceso(user, v);
    await this.assertPacienteDelTenant(v.pacienteId, user);
    await this.repo.eliminar(id);
    return { eliminado: true };
  }

  async eliminarPorPaciente(
    pacienteId: string,
    vacunaId: string,
    user: AuthUser,
  ): Promise<{ eliminado: true }> {
    await this.assertPacienteDelTenant(pacienteId, user);
    const v = await this.repo.getById(vacunaId);
    assertAcceso(user, v);
    if (v.pacienteId !== pacienteId) {
      throw new NotFoundException(`Vacuna ${vacunaId} no pertenece al paciente ${pacienteId}.`);
    }
    await this.repo.eliminar(vacunaId);
    return { eliminado: true };
  }

  // Recordatorio activo: cuenta cuantas vacunas del tenant estan "proximas a vencer".
  // Lo usa el trigger de notificacion "vacunas pendientes".
  async contarProximas(user: AuthUser, hoy = new Date()): Promise<number> {
    const vacunas = await this.repo.listarPorTenant(
      filtroTenantRuntime(user),
    );
    return vacunas.filter((v) => calcularEstadoVacuna(v.proximaDosis, hoy) === 'proxima').length;
  }

  private async assertPacienteDelTenant(pacienteId: string, user: AuthUser): Promise<PacienteDoc> {
    return this.pacientes.obtener(pacienteId, user);
  }

  private accesible(user: AuthUser, v: VacunaDoc): boolean {
    try {
      assertAcceso(user, v);
      return true;
    } catch {
      return false;
    }
  }
}
