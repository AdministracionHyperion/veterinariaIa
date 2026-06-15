import { Injectable } from '@nestjs/common';
import { VacunasRepository } from './vacunas.repository';
import { VacunaDoc, calcularEstadoVacuna } from './vacuna.types';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso } from '../../common/auth/access';

export interface CrearVacunaInput {
  pacienteId: string;
  nombre: string;
  aplicada?: string;
  proximaDosis?: string;
  notas?: string;
}

@Injectable()
export class VacunasService {
  constructor(private readonly repo: VacunasRepository) {}

  // Devuelve la vacuna con su estado calculado (no se persiste el estado).
  private conEstado(v: VacunaDoc, hoy = new Date()): VacunaDoc {
    return { ...v, estado: calcularEstadoVacuna(v.proximaDosis, hoy) };
  }

  async crear(input: CrearVacunaInput, user: AuthUser): Promise<VacunaDoc> {
    const v = await this.repo.crear({
      ...input,
      orgId: user.orgId,
      veterinarioId: user.uid,
    });
    return this.conEstado(v);
  }

  async listarPorPaciente(pacienteId: string, user: AuthUser): Promise<VacunaDoc[]> {
    const vacunas = await this.repo.listarPorPaciente(pacienteId);
    // filtramos por tenant a mano (defensa en profundidad).
    return vacunas.filter((v) => this.accesible(user, v)).map((v) => this.conEstado(v));
  }

  async actualizar(id: string, campos: Partial<CrearVacunaInput>, user: AuthUser): Promise<VacunaDoc> {
    const v = await this.repo.getById(id);
    assertAcceso(user, v);
    await this.repo.actualizar(id, campos);
    return this.conEstado({ ...v, ...campos });
  }

  async eliminar(id: string, user: AuthUser): Promise<{ eliminado: true }> {
    const v = await this.repo.getById(id);
    assertAcceso(user, v);
    await this.repo.eliminar(id);
    return { eliminado: true };
  }

  // Recordatorio activo: cuenta cuantas vacunas del tenant estan "proximas a vencer".
  // Lo usa el trigger de notificacion "vacunas pendientes".
  async contarProximas(user: AuthUser, hoy = new Date()): Promise<number> {
    const vacunas = await this.repo.listarPorTenant(
      user.orgId ? { orgId: user.orgId } : { uid: user.uid },
    );
    return vacunas.filter((v) => calcularEstadoVacuna(v.proximaDosis, hoy) === 'proxima').length;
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
