import { Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, Max, Min } from 'class-validator';

export class ActualizarSystemConfigDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(30) suscripcionDiasPorVencer?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(30) suscripcionDiasGracia?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) consumoAlertaPorcentaje?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168) sesionInactivaHoras?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(48) citaProximaHoras?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168) citaDiaAnteriorHoras?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(365) vacunasVentanaProximaDias?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(168) invitacionTtlHoras?: number;
  @IsOptional() @IsBoolean() schedulerAutoRunEnabled?: boolean;
}
