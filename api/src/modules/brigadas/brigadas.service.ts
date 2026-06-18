import { Injectable } from '@nestjs/common';
import { BrigadasRepository } from './brigadas.repository';
import { BrigadaDoc } from './brigada.types';
import { AuthUser } from '../../common/auth/auth-user.interface';
import {
  assertAccesoBrigada,
  assertOperacionClinica,
  filtroTenantRuntime,
  scopeClinicoParaCrearV2,
} from '../../common/auth/access';
import { CrearBrigadaDto, ActualizarBrigadaDto } from './dto/brigada.dto';

@Injectable()
export class BrigadasService {
  constructor(private readonly repo: BrigadasRepository) {}

  async listar(user: AuthUser): Promise<BrigadaDoc[]> {
    return this.repo.listar(filtroTenantRuntime(user));
  }

  async obtener(id: string, user: AuthUser): Promise<BrigadaDoc> {
    const brigada = await this.repo.getById(id);
    assertAccesoBrigada(user, brigada);
    return brigada;
  }

  async crear(dto: CrearBrigadaDto, user: AuthUser): Promise<BrigadaDoc> {
    assertOperacionClinica(user);
    const vIds = [...(dto.veterinarioIds ?? [])];
    if (!vIds.includes(user.uid)) vIds.push(user.uid);
    return this.repo.crear({
      nombre: dto.nombre,
      fecha: dto.fecha,
      ubicacion: { ...dto.ubicacion },
      veterinarioIds: vIds,
      orgId: user.orgId,
      ...scopeClinicoParaCrearV2(user),
      estado: dto.estado ?? 'planificada',
    });
  }

  async actualizar(id: string, dto: ActualizarBrigadaDto, user: AuthUser): Promise<BrigadaDoc> {
    const brigada = await this.obtener(id, user);
    assertOperacionClinica(user, brigada);
    const payload = stripUndefinedFields({ ...dto }) as Record<string, unknown>;
    if (dto.ubicacion) {
      payload.ubicacion = { ...dto.ubicacion };
    }
    await this.repo.mergeRaw(id, payload);
    return this.obtener(id, user);
  }
}

function stripUndefinedFields<T extends Record<string, unknown>>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
