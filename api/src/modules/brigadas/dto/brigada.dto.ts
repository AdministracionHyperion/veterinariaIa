import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';

class UbicacionDto {
  @IsString() @MaxLength(200) direccion!: string;
  @IsString() @MaxLength(120) ciudad!: string;
  @IsOptional() @IsNumber() lat?: number;
  @IsOptional() @IsNumber() lng?: number;
}

export class CrearBrigadaDto {
  @IsString() @MaxLength(200) nombre!: string;
  @IsString() @MaxLength(32) fecha!: string;

  @ValidateNested()
  @Type(() => UbicacionDto)
  ubicacion!: UbicacionDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  veterinarioIds?: string[];

  @IsOptional()
  @IsIn(['planificada', 'en_curso', 'finalizada'])
  estado?: 'planificada' | 'en_curso' | 'finalizada';
}

export class ActualizarBrigadaDto {
  @IsOptional() @IsString() @MaxLength(200) nombre?: string;
  @IsOptional() @IsString() @MaxLength(32) fecha?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => UbicacionDto)
  ubicacion?: UbicacionDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  veterinarioIds?: string[];

  @IsOptional()
  @IsIn(['planificada', 'en_curso', 'finalizada'])
  estado?: 'planificada' | 'en_curso' | 'finalizada';

  @IsOptional() @IsNumber() totalConsultas?: number;
}
