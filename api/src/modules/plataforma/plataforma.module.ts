import { Module } from '@nestjs/common';
import {
  NotificacionesController,
  MetricasController,
  AuditoriaController,
} from './plataforma.controller';
import { AuditoriaService } from './auditoria.service';
import { NotificacionesService } from './notificaciones.service';
import { MetricasService } from './metricas.service';

@Module({
  controllers: [NotificacionesController, MetricasController, AuditoriaController],
  providers: [AuditoriaService, NotificacionesService, MetricasService],
  exports: [AuditoriaService, NotificacionesService, MetricasService],
})
export class PlataformaModule {}
