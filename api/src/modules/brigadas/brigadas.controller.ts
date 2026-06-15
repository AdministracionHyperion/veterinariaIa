import { Body, Controller, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { BrigadasService } from './brigadas.service';
import { CrearBrigadaDto, ActualizarBrigadaDto } from './dto/brigada.dto';
import { BrigadaDoc } from './brigada.types';
import { CurrentUser } from '../../common/auth/current-user.decorator';
import { AuthUser } from '../../common/auth/auth-user.interface';

@Controller('brigadas')
export class BrigadasController {
  constructor(private readonly brigadas: BrigadasService) {}

  @Get()
  listar(@CurrentUser() user: AuthUser): Promise<BrigadaDoc[]> {
    return this.brigadas.listar(user);
  }

  @Post()
  @HttpCode(201)
  crear(@Body() dto: CrearBrigadaDto, @CurrentUser() user: AuthUser): Promise<BrigadaDoc> {
    return this.brigadas.crear(dto, user);
  }

  @Get(':id')
  obtener(@Param('id') id: string, @CurrentUser() user: AuthUser): Promise<BrigadaDoc> {
    return this.brigadas.obtener(id, user);
  }

  @Patch(':id')
  actualizar(
    @Param('id') id: string,
    @Body() dto: ActualizarBrigadaDto,
    @CurrentUser() user: AuthUser,
  ): Promise<BrigadaDoc> {
    return this.brigadas.actualizar(id, dto, user);
  }
}
