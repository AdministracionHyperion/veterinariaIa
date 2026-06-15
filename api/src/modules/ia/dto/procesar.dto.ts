import { IsOptional, IsString } from 'class-validator';

// body de POST /v1/consultas/:id/procesar (encola el pipeline async de IA).
export class ProcesarConsultaDto {
  @IsOptional()
  @IsString()
  audioPath?: string;

  @IsOptional()
  @IsString()
  audioBase64?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;
}
