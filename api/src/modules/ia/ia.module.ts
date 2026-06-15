import { Module, Provider } from '@nestjs/common';
import { IaController } from './ia.controller';
import { IaService } from './ia.service';
import { GeminiService } from './gemini.service';
import { SttService } from './stt.service';
import { SoapService } from './soap.service';
import { OpenAiSttProvider } from './providers/openai-stt.provider';
import { ClaudeLlmProvider } from './providers/claude-llm.provider';
import { GeminiSttProvider, GeminiLlmProvider } from './providers/gemini.providers';
import {
  STT_PROVIDERS,
  LLM_PROVIDERS,
  SttProvider,
  LlmProvider,
} from './providers/provider.interface';
import { StorageModule } from '../storage/storage.module';
import { ConsultasRepository } from '../consultas/consultas.repository';
import { IA_QUEUE } from './queue/queue.interface';
import { InMemoryQueueService } from './queue/in-memory-queue.service';
import { CloudTasksQueueService } from './queue/cloud-tasks-queue.service';
import { loadQueueConfig } from '../../common/config/env';

// Driver de cola por env (default inmemory para dev/test).
const queueProvider: Provider = {
  provide: IA_QUEUE,
  useClass:
    loadQueueConfig().driver === 'cloudtasks' ? CloudTasksQueueService : InMemoryQueueService,
};

// Orden de proveedores STT segun STT_PROVIDER (primario primero, el otro como fallback).
const sttProviders: Provider = {
  provide: STT_PROVIDERS,
  inject: [OpenAiSttProvider, GeminiSttProvider],
  useFactory: (openai: OpenAiSttProvider, gemini: GeminiSttProvider): SttProvider[] =>
    (process.env.STT_PROVIDER ?? 'openai') === 'gemini' ? [gemini, openai] : [openai, gemini],
};

// Orden de proveedores LLM segun LLM_PROVIDER.
const llmProviders: Provider = {
  provide: LLM_PROVIDERS,
  inject: [ClaudeLlmProvider, GeminiLlmProvider],
  useFactory: (claude: ClaudeLlmProvider, gemini: GeminiLlmProvider): LlmProvider[] =>
    (process.env.LLM_PROVIDER ?? 'anthropic') === 'gemini' ? [gemini, claude] : [claude, gemini],
};

@Module({
  imports: [StorageModule],
  controllers: [IaController],
  providers: [
    IaService,
    GeminiService,
    SttService,
    SoapService,
    OpenAiSttProvider,
    ClaudeLlmProvider,
    GeminiSttProvider,
    GeminiLlmProvider,
    sttProviders,
    llmProviders,
    ConsultasRepository,
    queueProvider,
  ],
  exports: [IaService, SttService, SoapService],
})
export class IaModule {}
