import { Module } from '@nestjs/common';
import {
  NotificacionesController,
  MetricasController,
  AuditoriaController,
  SystemJobsController,
} from './plataforma.controller';
import { AuditoriaService } from './auditoria.service';
import { NotificacionesService } from './notificaciones.service';
import { MetricasService } from './metricas.service';
import { AccesoService } from './acceso.service';
import { SystemJobsService } from './system-jobs.service';
import { WorkerGuard } from '../ia/worker.guard';

@Module({
  controllers: [NotificacionesController, MetricasController, AuditoriaController, SystemJobsController],
  providers: [AuditoriaService, NotificacionesService, MetricasService, AccesoService, SystemJobsService, WorkerGuard],
  exports: [AuditoriaService, NotificacionesService, MetricasService, AccesoService, SystemJobsService],
})
export class PlataformaModule {}
