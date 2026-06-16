import { IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CrearVacunaDto {
  @IsString() @MinLength(1) pacienteId!: string;
  @IsString() @MinLength(1) @MaxLength(120) nombre!: string;
  @IsOptional() @IsISO8601() aplicada?: string;
  @IsOptional() @IsISO8601() proximaDosis?: string;
  @IsOptional() @IsString() @MaxLength(2000) notas?: string;
}

export class ActualizarVacunaDto {
  @IsOptional() @IsString() @MaxLength(120) nombre?: string;
  @IsOptional() @IsISO8601() aplicada?: string;
  @IsOptional() @IsISO8601() proximaDosis?: string;
  @IsOptional() @IsString() @MaxLength(2000) notas?: string;
}

/** Body de POST anidado bajo /pacientes/:pacienteId/vacunas (pacienteId va en la URL). */
export class CrearVacunaPacienteDto {
  @IsString() @MinLength(1) @MaxLength(120) nombre!: string;
  @IsOptional() @IsISO8601() aplicada?: string;
  @IsOptional() @IsISO8601() proximaDosis?: string;
  @IsOptional() @IsString() @MaxLength(2000) notas?: string;
}
