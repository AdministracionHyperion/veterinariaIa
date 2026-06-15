import { Module, Provider } from '@nestjs/common';
import { IaController } from './ia.controller';
import { IaService } from './ia.service';
import { GeminiService } from './gemini.service';
import { StorageModule } from '../storage/storage.module';
import { ConsultasRepository } from '../consultas/consultas.repository';
import { IA_QUEUE } from './queue/queue.interface';
import { InMemoryQueueService } from './queue/in-memory-queue.service';
import { CloudTasksQueueService } from './queue/cloud-tasks-queue.service';
import { loadQueueConfig } from '../../common/config/env';

// Elegimos el driver de cola por env (QUEUE_DRIVER). Default inmemory para que todo
// funcione en dev/emulador/tests sin GCP. En prod se pone cloudtasks.
const queueProvider: Provider = {
  provide: IA_QUEUE,
  useClass:
    loadQueueConfig().driver === 'cloudtasks' ? CloudTasksQueueService : InMemoryQueueService,
};

@Module({
  imports: [StorageModule],
  controllers: [IaController],
  providers: [IaService, GeminiService, ConsultasRepository, queueProvider],
  exports: [IaService],
})
export class IaModule {}
