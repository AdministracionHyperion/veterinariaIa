import { Module } from '@nestjs/common';
import { TenantController } from './tenant.controller';
import { MeController } from './me.controller';
import { InvitacionesController } from './invitaciones.controller';
import { SolicitudesTecnicasController } from './solicitudes-tecnicas.controller';
import { TenantService } from './tenant.service';
import { InvitacionesService } from './invitaciones.service';
import { SolicitudesTecnicasService } from './solicitudes-tecnicas.service';
import { PlataformaModule } from '../plataforma/plataforma.module';
import { SaasModule } from '../saas/saas.module';

@Module({
  imports: [PlataformaModule, SaasModule],
  controllers: [
    TenantController,
    MeController,
    InvitacionesController,
    SolicitudesTecnicasController,
  ],
  providers: [TenantService, InvitacionesService, SolicitudesTecnicasService],
  exports: [TenantService, SolicitudesTecnicasService],
})
export class TenantModule {}
