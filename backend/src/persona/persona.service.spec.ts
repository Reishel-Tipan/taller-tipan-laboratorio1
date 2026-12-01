import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { QueryFailedError } from 'typeorm';
import { CreatePersonaDto } from './dto/create-persona.dto.js';
import { UpdatePersonaDto } from './dto/update-persona.dto.js';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

describe('PersonaService', () => {
  let service: PersonaService;

  // Repositorio simulado: sustituye al Repository<Persona> de TypeORM
  let repo: {
    create: jest.Mock<(dto: CreatePersonaDto) => Persona>;
    save: jest.Mock<(p: Persona) => Promise<Persona>>;
    find: jest.Mock<(opciones?: object) => Promise<Persona[]>>;
    findOneBy: jest.Mock<
      (where: { id_persona: string }) => Promise<Persona | null>
    >;
    merge: jest.Mock<(p: Persona, cambios: UpdatePersonaDto) => Persona>;
    remove: jest.Mock<(p: Persona) => Promise<Persona>>;
  };

  const ID = '550e8400-e29b-41d4-a716-446655440000';

  // Devuelve una persona nueva en cada llamada para no compartir estado entre casos
  const ejemplo = (): Persona => ({
    id_persona: ID,
    nombres: 'Reishel',
    apellidos: 'Tipan',
    identificacion: '1726354891',
    correo: 'reishel.tipan@example.com',
    telefono: '0991234567',
    estado: true,
  });

  const dto: CreatePersonaDto = {
    nombres: 'Reishel',
    apellidos: 'Tipan',
    identificacion: '1726354891',
    correo: 'reishel.tipan@example.com',
    telefono: '0991234567',
  };

  beforeEach(async () => {
    // Mocks nuevos en cada caso para evitar contaminación entre pruebas
    repo = {
      create: jest.fn<(dto: CreatePersonaDto) => Persona>(),
      save: jest.fn<(p: Persona) => Promise<Persona>>(),
      find: jest.fn<(opciones?: object) => Promise<Persona[]>>(),
      findOneBy:
        jest.fn<(where: { id_persona: string }) => Promise<Persona | null>>(),
      merge: jest.fn<(p: Persona, cambios: UpdatePersonaDto) => Persona>(),
      remove: jest.fn<(p: Persona) => Promise<Persona>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  describe('create', () => {
    it('C01: crea y guarda una persona', async () => {
      // ARRANGE
      repo.create.mockReturnValue(ejemplo());
      repo.save.mockResolvedValue(ejemplo());

      // ACT
      const resultado = await service.create(dto);

      // ASSERT
      expect(repo.create).toHaveBeenCalledWith(dto);
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(resultado).toEqual(ejemplo());
    });

    it('C02: rechaza una identificación duplicada con ConflictException', async () => {
      // ARRANGE: PostgreSQL responde violación de UNIQUE (código 23505)
      const duplicado = new QueryFailedError(
        'INSERT INTO persona ...',
        [],
        Object.assign(new Error('duplicate key value'), { code: '23505' }),
      );
      repo.create.mockReturnValue(ejemplo());
      repo.save.mockRejectedValue(duplicado);

      // ACT
      const accion = service.create(dto);

      // ASSERT
      await expect(accion).rejects.toThrow(ConflictException);
      await expect(accion).rejects.toThrow(
        'Ya existe una persona con identificacion 1726354891',
      );
    });

    it('C03: propaga un error de base de datos distinto a duplicado', async () => {
      // ARRANGE
      const errorConexion = new Error('conexión perdida');
      repo.create.mockReturnValue(ejemplo());
      repo.save.mockRejectedValue(errorConexion);

      // ACT
      const accion = service.create(dto);

      // ASSERT
      await expect(accion).rejects.toBe(errorConexion);
      await expect(accion).rejects.not.toBeInstanceOf(ConflictException);
    });
  });

  describe('findAll', () => {
    it('C04: lista las personas ordenadas por apellidos', async () => {
      // ARRANGE
      const otra: Persona = {
        ...ejemplo(),
        id_persona: 'otro-id',
        apellidos: 'Zambrano',
      };
      repo.find.mockResolvedValue([ejemplo(), otra]);

      // ACT
      const resultado = await service.findAll();

      // ASSERT
      expect(repo.find).toHaveBeenCalledWith({ order: { apellidos: 'ASC' } });
      expect(resultado).toHaveLength(2);
      expect(resultado).toEqual([ejemplo(), otra]);
    });
  });

  describe('findOne', () => {
    it('C05: devuelve la persona cuando el ID existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(ejemplo());

      // ACT
      const resultado = await service.findOne(ID);

      // ASSERT
      expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
      expect(resultado).toEqual(ejemplo());
    });

    it('C06: rechaza un ID que no existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(null);

      // ACT
      const accion = service.findOne(ID);

      // ASSERT
      await expect(accion).rejects.toThrow(NotFoundException);
      expect(repo.findOneBy).toHaveBeenCalledWith({ id_persona: ID });
    });
  });

  describe('update', () => {
    it('C07: actualiza el teléfono de una persona existente', async () => {
      // ARRANGE
      const cambios: UpdatePersonaDto = { telefono: '0987654321' };
      repo.findOneBy.mockResolvedValue(ejemplo());
      repo.merge.mockImplementation((p, c) => Object.assign(p, c));
      repo.save.mockImplementation(async (p) => p);

      // ACT
      const resultado = await service.update(ID, cambios);

      // ASSERT
      expect(repo.merge).toHaveBeenCalledWith(
        expect.objectContaining({ id_persona: ID }),
        cambios,
      );
      expect(repo.save).toHaveBeenCalledWith(
        expect.objectContaining({ telefono: '0987654321' }),
      );
      expect(resultado.telefono).toBe('0987654321');
      expect(resultado.identificacion).toBe('1726354891');
    });

    it('C08: no actualiza si el ID no existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(null);

      // ACT
      const accion = service.update(ID, { telefono: '0987654321' });

      // ASSERT
      await expect(accion).rejects.toThrow(NotFoundException);
      expect(repo.merge).not.toHaveBeenCalled();
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('C09: elimina una persona existente', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(ejemplo());
      repo.remove.mockResolvedValue(ejemplo());

      // ACT
      const resultado = await service.remove(ID);

      // ASSERT
      expect(repo.remove).toHaveBeenCalledWith(
        expect.objectContaining({ id_persona: ID }),
      );
      expect(resultado).toEqual({ mensaje: `Persona con id ${ID} eliminada` });
    });

    it('C10: no elimina si el ID no existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(null);

      // ACT
      const accion = service.remove(ID);

      // ASSERT
      await expect(accion).rejects.toThrow(NotFoundException);
      expect(repo.remove).not.toHaveBeenCalled();
    });
  });
});
