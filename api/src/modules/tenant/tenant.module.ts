import { Module } from '@nestjs/common';
import { TenantController } from './tenant.controller';
import { MeController } from './me.controller';
import { TenantService } from './tenant.service';

@Module({
  controllers: [TenantController, MeController],
  providers: [TenantService],
  exports: [TenantService],
})
export class TenantModule {}
