import { BadRequestException, Injectable } from '@nestjs/common';
import { CitasRepository } from './citas.repository';
import { CitaDoc, EstadoCita, puedeTransicionar } from './cita.types';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { assertAcceso } from '../../common/auth/access';

export interface CrearCitaInput {
  titulo: string;
  fecha: string;
  pacienteId?: string;
  notas?: string;
}

@Injectable()
export class CitasService {
  constructor(private readonly repo: CitasRepository) {}

  async crear(input: CrearCitaInput, user: AuthUser): Promise<CitaDoc> {
    return this.repo.crear({
      ...input,
      orgId: user.orgId,
      veterinarioId: user.uid,
      estado: 'programada',
    });
  }

  async listar(user: AuthUser): Promise<CitaDoc[]> {
    return this.repo.listar(user.orgId ? { orgId: user.orgId } : { uid: user.uid });
  }

  async obtener(id: string, user: AuthUser): Promise<CitaDoc> {
    const cita = await this.repo.getById(id);
    assertAcceso(user, cita);
    return cita;
  }

  async actualizar(id: string, campos: Partial<CrearCitaInput>, user: AuthUser): Promise<CitaDoc> {
    await this.obtener(id, user);
    await this.repo.actualizar(id, campos);
    return this.obtener(id, user);
  }

  // Cambio de estado validado por la maquina de estados. Una transicion invalida
  // (p.ej. de 'cancelada' a 'realizada') se rechaza con 400.
  async cambiarEstado(id: string, nuevo: EstadoCita, user: AuthUser): Promise<CitaDoc> {
    const cita = await this.obtener(id, user);
    if (cita.estado === nuevo) return cita;
    if (!puedeTransicionar(cita.estado, nuevo)) {
      throw new BadRequestException(
        `Transicion invalida: ${cita.estado} -> ${nuevo}.`,
      );
    }
    await this.repo.actualizar(id, { estado: nuevo });
    return { ...cita, estado: nuevo };
  }
}
