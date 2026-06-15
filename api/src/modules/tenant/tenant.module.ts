import { Module } from '@nestjs/common';
import { TenantController } from './tenant.controller';
import { MeController } from './me.controller';
import { InvitacionesController } from './invitaciones.controller';
import { TenantService } from './tenant.service';
import { InvitacionesService } from './invitaciones.service';
import { PlataformaModule } from '../plataforma/plataforma.module';
import { SaasModule } from '../saas/saas.module';

@Module({
  imports: [PlataformaModule, SaasModule],
  controllers: [TenantController, MeController, InvitacionesController],
  providers: [TenantService, InvitacionesService],
  exports: [TenantService],
})
export class TenantModule {}
