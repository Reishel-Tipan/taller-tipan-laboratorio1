import { PartialType } from '@nestjs/mapped-types';
import { CreateRolDto } from './create-rol.dto.js';

// Valida cambios parciales: todos los campos de CreateRolDto son opcionales
export class UpdateRolDto extends PartialType(CreateRolDto) {}
