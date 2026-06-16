import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';
import { Rol } from '../../../common/auth/auth-user.interface';

export class CrearInvitacionDto {
  @IsString() @MinLength(1) orgId!: string;
  @IsEmail() email!: string;
  @IsIn(['admin', 'vet', 'asistente']) rol!: Exclude<Rol, 'superadmin'>;
}

export class AceptarInvitacionDto {
  @IsString() @MinLength(10) token!: string;
}

export class RevocarInvitacionDto {
  @IsString() @MinLength(10) token!: string;
}

export class BloqueoMiembroDto {
  @IsIn([true, false]) bloqueado!: boolean;
}
