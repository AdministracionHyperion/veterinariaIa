import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CrearConsultaDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  pacienteId!: string;

  /** @deprecated El HC oficial se asigna exclusivamente al aprobar la consulta. */
  @IsOptional()
  @IsString()
  @MaxLength(32)
  numeroHC?: string;

  /** Cita de agenda desde la cual se inicia la atencion. */
  @IsOptional()
  @IsString()
  @MaxLength(128)
  citaId?: string;
}
