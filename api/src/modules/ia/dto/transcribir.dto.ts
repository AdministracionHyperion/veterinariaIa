import { IsOptional, IsString, ValidateIf } from 'class-validator';

// body de POST /v1/ia/transcribir. O mandas audioPath (preferido) o audioBase64.
export class TranscribirDto {
  // ruta en Storage del audio ya subido por el cliente (audios/{uid}/...).
  @IsOptional()
  @IsString()
  audioPath?: string;

  // alternativa inline para audios cortos.
  @IsOptional()
  @IsString()
  audioBase64?: string;

  @IsOptional()
  @IsString()
  mimeType?: string;

  // al menos uno de los dos debe venir.
  @ValidateIf((o: TranscribirDto) => !o.audioPath && !o.audioBase64)
  @IsString({ message: 'Debes enviar audioPath o audioBase64.' })
  readonly _requiereAudio?: string;
}
