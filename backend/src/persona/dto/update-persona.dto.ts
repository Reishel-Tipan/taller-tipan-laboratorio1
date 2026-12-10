import { PartialType } from '@nestjs/mapped-types';
import { CreatePersonaDto } from './create-persona.dto.js';

// Valida cambios parciales: todos los campos de CreatePersonaDto son opcionales
export class UpdatePersonaDto extends PartialType(CreatePersonaDto) {}
