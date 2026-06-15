import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { AuditoriaService } from './auditoria.service';
import { NotificacionesService } from './notificaciones.service';
import { MetricasService, Metricas } from './metricas.service';
import { Roles } from '../../common/auth/roles.decorator';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthUser } from '../../common/auth/auth-user.interface';

@Controller('notificaciones')
export class NotificacionesController {
  constructor(private readonly notis: NotificacionesService) {}

  @Get()
  listar(@Query('noLeidas') noLeidas: string, @CurrentUser() user: AuthUser) {
    return this.notis.listar(user, noLeidas === 'true');
  }

  @Patch(':id/leida')
  marcarLeida(@Param('id') id: string, @CurrentUser() user: AuthUser) {
    return this.notis.marcarLeida(id, user);
  }
}

@Controller('metricas')
export class MetricasController {
  constructor(private readonly metricas: MetricasService) {}

  @Get()
  resumen(@CurrentUser() user: AuthUser): Promise<Metricas> {
    return this.metricas.resumen(user);
  }
}

@Controller('auditoria')
export class AuditoriaController {
  constructor(private readonly auditoria: AuditoriaService) {}

  // Solo admin/superadmin listan auditoria.
  @Roles('admin')
  @Get()
  listar(@CurrentUser() user: AuthUser) {
    return this.auditoria.listar(user);
  }
}
