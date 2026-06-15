import { IsEmail, IsOptional, IsString, IsUrl } from 'class-validator';

// body de POST /v1/consultas/:id/email. Misma forma que mandaba el front a la Cloud Function.
export class EmailConsultaDto {
  @IsEmail({}, { message: 'emailDestinatario no es un correo valido.' })
  emailDestinatario!: string;

  @IsOptional()
  @IsString()
  nombrePropietario?: string;

  @IsOptional()
  @IsString()
  nombrePaciente?: string;

  // permitimos URLs del emulador (http localhost) ademas de https de prod.
  @IsUrl({ require_tld: false, require_protocol: true }, { message: 'pdfUrl invalida.' })
  pdfUrl!: string;

  @IsOptional()
  @IsString()
  nombreVet?: string;
}
