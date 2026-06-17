import { Module } from '@nestjs/common';
import {
  NotificacionesController,
  MetricasController,
  AuditoriaController,
} from './plataforma.controller';
import { AuditoriaService } from './auditoria.service';
import { NotificacionesService } from './notificaciones.service';
import { MetricasService } from './metricas.service';
import { AccesoService } from './acceso.service';
import { SystemJobsService } from './system-jobs.service';

@Module({
  controllers: [NotificacionesController, MetricasController, AuditoriaController],
  providers: [AuditoriaService, NotificacionesService, MetricasService, AccesoService, SystemJobsService],
  exports: [AuditoriaService, NotificacionesService, MetricasService, AccesoService, SystemJobsService],
})
export class PlataformaModule {}
