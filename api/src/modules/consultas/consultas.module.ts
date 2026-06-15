import { Module } from '@nestjs/common';
import { ConsultasController } from './consultas.controller';
import { ConsultasRepository } from './consultas.repository';
import { HcService } from './hc.service';
import { PdfService } from './pdf.service';
import { EmailModule } from '../email/email.module';
import { StorageModule } from '../storage/storage.module';
import { IaModule } from '../ia/ia.module';

@Module({
  imports: [EmailModule, StorageModule, IaModule],
  controllers: [ConsultasController],
  providers: [ConsultasRepository, HcService, PdfService],
  exports: [ConsultasRepository],
})
export class ConsultasModule {}
