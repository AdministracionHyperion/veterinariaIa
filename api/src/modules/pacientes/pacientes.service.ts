import { Injectable, NotFoundException } from '@nestjs/common';
import { PacientesRepository } from './pacientes.repository';
import { PacienteDoc } from './paciente.types';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso, particionTenant } from '../../common/auth/access';
import { CrearPacienteDto, ActualizarPacienteDto } from './dto/paciente.dto';

// Logica de negocio de pacientes: aislamiento por tenant, id legible y soft delete.
// Regla: un paciente eliminado (deletedAt) NO aparece en listados ni es accesible/
// exportable, pero SIGUE existiendo en la BD (nunca borrado fisico).
@Injectable()
export class PacientesService {
  constructor(private readonly repo: PacientesRepository) {}

  async crear(dto: CrearPacienteDto, user: AuthUser): Promise<PacienteDoc> {
    const tenant = particionTenant(user);
    const doc: Omit<PacienteDoc, 'id' | 'codigo'> = {
      ...dto,
      orgId: user.orgId,
      veterinarioId: user.uid,
    };
    return this.repo.crear(doc, tenant);
  }

  async obtener(id: string, user: AuthUser): Promise<PacienteDoc> {
    const p = await this.repo.getById(id);
    assertAcceso(user, p);
    if (p.deletedAt != null) {
      throw new NotFoundException(`Paciente ${id} no existe.`);
    }
    return p;
  }

  async listar(user: AuthUser): Promise<PacienteDoc[]> {
    return this.repo.listar(user.orgId ? { orgId: user.orgId } : { uid: user.uid });
  }

  async actualizar(id: string, dto: ActualizarPacienteDto, user: AuthUser): Promise<PacienteDoc> {
    await this.obtener(id, user); // valida acceso + no eliminado
    await this.repo.actualizar(id, dto as Partial<PacienteDoc>);
    return this.obtener(id, user);
  }

  async eliminar(id: string, user: AuthUser): Promise<{ eliminado: true }> {
    const p = await this.repo.getById(id);
    assertAcceso(user, p);
    await this.repo.softDelete(id);
    return { eliminado: true };
  }
}
