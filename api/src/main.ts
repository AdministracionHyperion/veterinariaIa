import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';
import { loadAppConfig } from './common/config/env';
import { validateEnv } from './common/config/env.schema';

async function bootstrap(): Promise<void> {
  // fail-fast: si una env critica falta o es invalida, no arrancamos.
  validateEnv();
  const cfg = loadAppConfig();
  const app = await NestFactory.create(AppModule);

  // base path del contrato: /v1. El frontend pega contra esto.
  app.setGlobalPrefix(cfg.apiPrefix);

  // validacion global de DTOs. whitelist: ignora props no declaradas;
  // transform: convierte payloads a las clases DTO (y tipos primitivos).
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  // CORS abierto al frontend. En prod conviene restringir origin por env.
  app.enableCors({ origin: process.env.CORS_ORIGIN?.split(',') ?? true });

  // Cloud Run inyecta el puerto via env PORT. Escuchar en 0.0.0.0 es obligatorio en contenedor.
  await app.listen(cfg.port, '0.0.0.0');
  Logger.log(`VetIA API escuchando en :${cfg.port}/${cfg.apiPrefix}`, 'Bootstrap');
}

void bootstrap();
