import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ActualizarEntidadBackofficeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ciudad?: string;

  @IsOptional()
  @IsIn(['activa', 'inactiva'])
  estado?: 'activa' | 'inactiva';
}

export class CrearVeterinariaBackofficeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  veterinariaId?: string;

  @IsOptional()
  @IsIn(['veterinaria', 'entidad'])
  planOwnerType?: 'veterinaria' | 'entidad';
}

export class ActualizarVeterinariaBackofficeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(120)
  nombre?: string;

  @IsOptional()
  @IsIn(['activa', 'inactiva'])
  estado?: 'activa' | 'inactiva';
}
