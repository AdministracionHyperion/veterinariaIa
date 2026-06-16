import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { VacunasService } from './vacunas.service';
import { CrearVacunaDto, ActualizarVacunaDto } from './dto/vacuna.dto';
import { VacunaDoc } from './vacuna.types';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { Roles } from '../../common/auth/roles.decorator';

@Controller('vacunas')
export class VacunasController {
  constructor(private readonly vacunas: VacunasService) {}

  // GET /v1/vacunas?pacienteId=... -> vacunas del paciente con estado calculado.
  @Get()
  listar(
    @Query('pacienteId') pacienteId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<VacunaDoc[]> {
    return this.vacunas.listarPorPaciente(pacienteId, user);
  }

  // GET /v1/vacunas/pendientes -> conteo de proximas a vencer (recordatorio).
  @Get('pendientes')
  async pendientes(@CurrentUser() user: AuthUser): Promise<{ proximas: number }> {
    return { proximas: await this.vacunas.contarProximas(user) };
  }

  @Post()
  crear(@Body() dto: CrearVacunaDto, @CurrentUser() user: AuthUser): Promise<VacunaDoc> {
    return this.vacunas.crear(dto, user);
  }

  @Patch(':id')
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarVacunaDto,
    @CurrentUser() user: AuthUser,
  ): Promise<VacunaDoc> {
    return this.vacunas.actualizar(id, dto, user);
  }

  @Roles('admin', 'vet')
  @Delete(':id')
  eliminar(@Param('id') id: string, @CurrentUser() user: AuthUser): Promise<{ eliminado: true }> {
    return this.vacunas.eliminar(id, user);
  }
}
