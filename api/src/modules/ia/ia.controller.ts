import { Body, Controller, ForbiddenException, HttpCode, Post, UseGuards } from '@nestjs/common';
import { IaService } from './ia.service';
import { TranscribirDto } from './dto/transcribir.dto';
import { SoapDto } from './dto/soap.dto';
import { SoapResult } from './interfaces/gemini.interface';
import { Public } from '../../common/auth/public.decorator';
import { WorkerGuard } from './worker.guard';
import { IaJob } from './queue/queue.interface';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthUser } from '../../common/auth/auth-user.interface';
import { SuscripcionesService } from '../saas/suscripciones.service';
import { ConsumoService } from '../saas/consumo.service';

@Controller('ia')
export class IaController {
  constructor(
    private readonly ia: IaService,
    private readonly subs: SuscripcionesService,
    private readonly consumo: ConsumoService,
  ) {}

  // POST /v1/ia/transcribir -> { transcripcion }
  @Post('transcribir')
  @HttpCode(200)
  async transcribir(
    @Body() dto: TranscribirDto,
    @CurrentUser() user: AuthUser,
  ): Promise<{ transcripcion: string }> {
    await this.assertIaPermitida(user);
    return this.ia.transcribir({
      audioPath: dto.audioPath,
      audioBase64: dto.audioBase64,
      mimeType: dto.mimeType,
      audioContext: { uid: user.uid, orgId: user.orgId },
    });
  }

  // POST /v1/ia/soap -> SoapResult (mismo shape que generateSOAP del front)
  @Post('soap')
  @HttpCode(200)
  async soap(@Body() dto: SoapDto, @CurrentUser() user: AuthUser): Promise<SoapResult> {
    await this.assertIaPermitida(user);
    return this.ia.generarSoap(dto.transcripcion);
  }

  // POST /v1/ia/procesar -> worker que invoca Cloud Tasks (o la cola in-memory).
  // Publico (no lleva ID token de usuario) pero protegido por WorkerGuard / OIDC.
  @Public()
  @UseGuards(WorkerGuard)
  @Post('procesar')
  @HttpCode(200)
  async procesar(@Body() job: IaJob): Promise<{ ok: true }> {
    await this.ia.procesar(job);
    return { ok: true };
  }

  private async assertIaPermitida(user: AuthUser): Promise<void> {
    await this.subs.assertOperacionPermitida(user, 'usar IA');
    const limite = await this.subs.limiteHistoriasMes(user);
    if (!(await this.consumo.puedeGenerar(user, limite))) {
      throw new ForbiddenException(
        'Limite de historias con IA del plan alcanzado para este periodo. Actualiza el plan o espera al reinicio.',
      );
    }
  }
}
