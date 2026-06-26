import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CompletarOnboardingDto {
  @IsIn(['vet_individual', 'veterinaria', 'entidad'])
  accountType!: 'vet_individual' | 'veterinaria' | 'entidad';

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nombreCuenta!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  ciudad?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  pais?: string;
}
