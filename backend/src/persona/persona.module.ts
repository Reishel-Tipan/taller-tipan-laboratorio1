import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Persona } from './entities/persona.entity.js';
import { PersonaController } from './persona.controller.js';
import { PersonaService } from './persona.service.js';

// Módulo NestJS de Persona: registra el repositorio de la entidad
@Module({
  imports: [TypeOrmModule.forFeature([Persona])],
  controllers: [PersonaController],
  providers: [PersonaService],
})
export class PersonaModule {}
