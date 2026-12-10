import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';
import { Rol } from './entities/rol.entity.js';

// Lógica CRUD de rol sobre PostgreSQL mediante TypeORM
@Injectable()
export class RolService {
  constructor(
    @InjectRepository(Rol)
    private readonly rolRepository: Repository<Rol>,
  ) {}

  async create(createRolDto: CreateRolDto): Promise<Rol> {
    const rol = this.rolRepository.create(createRolDto);
    return this.guardar(rol);
  }

  findAll(): Promise<Rol[]> {
    return this.rolRepository.find({ order: { nombre: 'ASC' } });
  }

  async findOne(id: string): Promise<Rol> {
    const rol = await this.rolRepository.findOneBy({ id_rol: id });
    if (!rol) {
      throw new NotFoundException(`Rol con id ${id} no encontrado`);
    }
    return rol;
  }

  async update(id: string, updateRolDto: UpdateRolDto): Promise<Rol> {
    const rol = await this.findOne(id);
    this.rolRepository.merge(rol, updateRolDto);
    return this.guardar(rol);
  }

  async remove(id: string): Promise<{ mensaje: string }> {
    const rol = await this.findOne(id);
    await this.rolRepository.remove(rol);
    return { mensaje: `Rol con id ${id} eliminado` };
  }

  // Traduce la violación de UNIQUE (nombre) a HTTP 409
  private async guardar(rol: Rol): Promise<Rol> {
    try {
      return await this.rolRepository.save(rol);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as QueryFailedError & { code?: string }).code === '23505'
      ) {
        throw new ConflictException(`Ya existe un rol con nombre ${rol.nombre}`);
      }
      throw error;
    }
  }
}
