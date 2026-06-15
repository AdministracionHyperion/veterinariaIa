import { IsIn, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ESTADOS_CITA, EstadoCita } from '../cita.types';

export class CrearCitaDto {
  @IsString() @MinLength(1) @MaxLength(160) titulo!: string;
  @IsISO8601() fecha!: string;
  @IsOptional() @IsString() pacienteId?: string;
  @IsOptional() @IsString() @MaxLength(2000) notas?: string;
}

export class ActualizarCitaDto {
  @IsOptional() @IsString() @MaxLength(160) titulo?: string;
  @IsOptional() @IsISO8601() fecha?: string;
  @IsOptional() @IsString() pacienteId?: string;
  @IsOptional() @IsString() @MaxLength(2000) notas?: string;
}

export class CambiarEstadoCitaDto {
  @IsIn(ESTADOS_CITA) estado!: EstadoCita;
}
