import { Module } from '@nestjs/common';
import { VacunasController } from './vacunas.controller';
import { VacunasService } from './vacunas.service';
import { VacunasRepository } from './vacunas.repository';

@Module({
  controllers: [VacunasController],
  providers: [VacunasService, VacunasRepository],
  exports: [VacunasService, VacunasRepository],
})
export class VacunasModule {}
