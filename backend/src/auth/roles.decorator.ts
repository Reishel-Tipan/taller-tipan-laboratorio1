import { SetMetadata } from '@nestjs/common';

// Declara los roles que pueden usar una ruta o un controlador
export const Roles = (...roles: string[]) => SetMetadata('roles', roles);
