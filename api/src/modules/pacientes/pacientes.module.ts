import { Module } from '@nestjs/common';
import { PacientesController } from './pacientes.controller';
import { PacientesService } from './pacientes.service';
import { PacientesRepository } from './pacientes.repository';
import { HistorialService } from './historial.service';

@Module({
  controllers: [PacientesController],
  providers: [PacientesService, PacientesRepository, HistorialService],
  exports: [PacientesService, PacientesRepository],
})
export class PacientesModule {}
