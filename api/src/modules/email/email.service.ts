import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { EmailConfig, loadEmailConfig } from '../../common/config/env';

export interface EmailHistorialInput {
  emailDestinatario: string;
  nombrePropietario?: string;
  nombrePaciente?: string;
  pdfUrl: string;
  nombreVet?: string;
}

// Adaptador de email con dos proveedores intercambiables (SendGrid / SMTP). El resto del
// codigo no sabe cual se usa; se decide por env. Asi manana cambiar de SES a SendGrid es
// tocar config, no codigo.
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly cfg: EmailConfig = loadEmailConfig();
  // rate limit casero en memoria: cuantos envios por destinatario en la ventana.
  // Ojo: esto es por instancia. En Cloud Run con varias instancias no es global; para algo
  // serio mover a Firestore/Redis. Sirve como freno basico anti-abuso.
  private readonly envios = new Map<string, number[]>();

  async enviarHistorial(input: EmailHistorialInput): Promise<{ success: true }> {
    this.assertDestinatarioValido(input.emailDestinatario);
    this.assertRateLimit(input.emailDestinatario);

    const subject = `Historia Clínica - ${input.nombrePaciente ?? ''}`;
    const html = this.plantilla(input);

    if (this.cfg.provider === 'sendgrid' && this.cfg.sendgridApiKey) {
      await this.enviarSendgrid(input.emailDestinatario, subject, html);
    } else {
      await this.enviarSmtp(input.emailDestinatario, subject, html);
    }
    return { success: true };
  }

  private async enviarSendgrid(to: string, subject: string, html: string): Promise<void> {
    // require perezoso para no exigir el paquete si no se usa SendGrid.
    const sg = await import('@sendgrid/mail');
    sg.default.setApiKey(this.cfg.sendgridApiKey as string);
    await sg.default.send({ to, from: this.cfg.from, subject, html });
  }

  private async enviarSmtp(to: string, subject: string, html: string): Promise<void> {
    const transporter = this.cfg.smtp.host
      ? nodemailer.createTransport({
          host: this.cfg.smtp.host,
          port: this.cfg.smtp.port,
          secure: this.cfg.smtp.secure,
          auth: { user: this.cfg.smtp.user, pass: this.cfg.smtp.pass },
        })
      : nodemailer.createTransport({
          service: 'gmail',
          auth: { user: this.cfg.smtp.user ?? this.cfg.from, pass: this.cfg.smtp.pass },
        });
    await transporter.sendMail({ from: `"VetIA" <${this.cfg.from}>`, to, subject, html });
  }

  private assertDestinatarioValido(email: string): void {
    // validacion simple; el DTO ya valida con class-validator, esto es doble cinturon.
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!ok) {
      throw new Error(`Email destinatario invalido: ${email}`);
    }
  }

  private assertRateLimit(email: string): void {
    const now = Date.now();
    const ventana = this.cfg.rateLimitWindowMs;
    const prev = (this.envios.get(email) ?? []).filter((t) => now - t < ventana);
    if (prev.length >= this.cfg.rateLimitMax) {
      throw new Error('Demasiados envios a este destinatario, intenta mas tarde.');
    }
    prev.push(now);
    this.envios.set(email, prev);
  }

  private plantilla(input: EmailHistorialInput): string {
    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #0F6E56; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0;">VetIA</h1>
        </div>
        <div style="padding: 30px;">
          <p>Hola <strong>${input.nombrePropietario ?? ''}</strong>,</p>
          <p>Adjunto la historia clínica de <strong>${input.nombrePaciente ?? ''}</strong> generada por el Dr(a). <strong>${input.nombreVet ?? ''}</strong>.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${input.pdfUrl}" style="background: #0F6E56; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px;">
              Descargar Historia Clínica
            </a>
          </div>
          <p style="color: #666; font-size: 12px;">Generado por VetIA</p>
        </div>
      </div>
    `;
  }
}
