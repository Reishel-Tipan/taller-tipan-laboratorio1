import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';

// Lógica CRUD de persona sobre PostgreSQL mediante TypeORM
@Injectable()
export class PersonaService {
  constructor(
    @InjectRepository(Persona)
    private readonly personaRepository: Repository<Persona>,
  ) {}

  async create(createPersonaDto: CreatePersonaDto): Promise<Persona> {
    const persona = this.personaRepository.create(createPersonaDto);
    return this.guardar(persona);
  }

  findAll(): Promise<Persona[]> {
    return this.personaRepository.find({ order: { apellidos: 'ASC' } });
  }

  async findOne(id: string): Promise<Persona> {
    const persona = await this.personaRepository.findOneBy({ id_persona: id });
    if (!persona) {
      throw new NotFoundException(`Persona con id ${id} no encontrada`);
    }
    return persona;
  }

  async update(id: string, updatePersonaDto: UpdatePersonaDto): Promise<Persona> {
    const persona = await this.findOne(id);
    this.personaRepository.merge(persona, updatePersonaDto);
    return this.guardar(persona);
  }

  async remove(id: string): Promise<{ mensaje: string }> {
    const persona = await this.findOne(id);
    await this.personaRepository.remove(persona);
    return { mensaje: `Persona con id ${id} eliminada` };
  }

  // Traduce la violación de UNIQUE (identificacion) a HTTP 409
  private async guardar(persona: Persona): Promise<Persona> {
    try {
      return await this.personaRepository.save(persona);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as QueryFailedError & { code?: string }).code === '23505'
      ) {
        throw new ConflictException(
          `Ya existe una persona con identificacion ${persona.identificacion}`,
        );
      }
      throw error;
    }
  }
}
