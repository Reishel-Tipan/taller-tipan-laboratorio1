import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

// Genera y valida los códigos de verificación de seis dígitos
@Injectable()
export class CodigoService {
  constructor(private readonly config: ConfigService) {}

  // Código aleatorio de seis dígitos, con ceros a la izquierda si hace falta
  generar(): string {
    return randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  // Resumen HMAC-SHA-256: en la base solo se guarda este valor, nunca el código
  resumen(codigo: string): string {
    const pepper = this.config.getOrThrow<string>('OTP_PEPPER');
    return createHmac('sha256', pepper).update(codigo).digest('hex');
  }

  // Compara en tiempo constante para no filtrar información por la duración
  coincide(codigo: string, resumen: string): boolean {
    if (!/^\d{6}$/.test(codigo) || !/^[a-f0-9]{64}$/.test(resumen)) return false;
    const esperado = Buffer.from(this.resumen(codigo), 'hex');
    const recibido = Buffer.from(resumen, 'hex');
    return timingSafeEqual(esperado, recibido);
  }
}
