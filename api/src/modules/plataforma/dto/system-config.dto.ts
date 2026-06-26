import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { EspecieCatalogoVacuna } from '../../vacunas/catalogo-vacunas';

class VacunaCatalogoBaseDto {
  @IsString() @MaxLength(80) codigo!: string;
  @IsIn(['perro', 'gato', 'ave', 'reptil', 'otro']) especie!: EspecieCatalogoVacuna;
  @IsString() @MaxLength(120) nombre!: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(3650) intervaloDias?: number;
  @IsString() @MaxLength(240) descripcion!: string;
}

export class ActualizarSystemConfigDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(30) suscripcionDiasPorVencer?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(30) suscripcionDiasGracia?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) consumoAlertaPorcentaje?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168) sesionInactivaHoras?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(180) duracionMaximaAudioMinutos?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48) citaProximaHoras?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168) citaDiaAnteriorHoras?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(365) vacunasVentanaProximaDias?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168) invitacionTtlHoras?: number;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => VacunaCatalogoBaseDto) catalogoVacunasBase?: VacunaCatalogoBaseDto[];
  @IsOptional() @IsBoolean() schedulerAutoRunEnabled?: boolean;
}
