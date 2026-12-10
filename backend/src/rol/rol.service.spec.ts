import { jest, describe, beforeEach, it, expect } from '@jest/globals';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { validate } from 'class-validator';
import { QueryFailedError } from 'typeorm';
import { CreateRolDto } from './dto/create-rol.dto.js';
import { UpdateRolDto } from './dto/update-rol.dto.js';
import { Rol } from './entities/rol.entity.js';
import { RolService } from './rol.service.js';

describe('RolService', () => {
  let service: RolService;

  // Repositorio simulado: sustituye al Repository<Rol> de TypeORM
  let repo: {
    create: jest.Mock<(dto: CreateRolDto) => Rol>;
    save: jest.Mock<(r: Rol) => Promise<Rol>>;
    find: jest.Mock<(opciones?: object) => Promise<Rol[]>>;
    findOneBy: jest.Mock<(where: { id_rol: string }) => Promise<Rol | null>>;
    merge: jest.Mock<(r: Rol, cambios: UpdateRolDto) => Rol>;
    remove: jest.Mock<(r: Rol) => Promise<Rol>>;
  };

  const ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

  // Devuelve un rol nuevo en cada llamada para no compartir estado entre casos
  const ejemplo = (): Rol => ({
    id_rol: ID,
    nombre: 'Bibliotecario',
    descripcion: 'Gestiona prestamos y devoluciones',
    estado: true,
  });

  const dto: CreateRolDto = {
    nombre: 'Bibliotecario',
    descripcion: 'Gestiona prestamos y devoluciones',
  };

  // Error que lanza PostgreSQL al violar el UNIQUE de nombre
  const errorDuplicado = () =>
    new QueryFailedError(
      'INSERT INTO rol ...',
      [],
      Object.assign(new Error('duplicate key value'), { code: '23505' }),
    );

  beforeEach(async () => {
    // Mocks nuevos en cada caso para evitar contaminación entre pruebas
    repo = {
      create: jest.fn<(dto: CreateRolDto) => Rol>(),
      save: jest.fn<(r: Rol) => Promise<Rol>>(),
      find: jest.fn<(opciones?: object) => Promise<Rol[]>>(),
      findOneBy: jest.fn<(where: { id_rol: string }) => Promise<Rol | null>>(),
      merge: jest.fn<(r: Rol, cambios: UpdateRolDto) => Rol>(),
      remove: jest.fn<(r: Rol) => Promise<Rol>>(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolService,
        { provide: getRepositoryToken(Rol), useValue: repo },
      ],
    }).compile();

    service = module.get<RolService>(RolService);
  });

  describe('create', () => {
    it('R01: crea y guarda un rol', async () => {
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

    it('R02: rechaza un nombre duplicado con ConflictException', async () => {
      // ARRANGE
      repo.create.mockReturnValue(ejemplo());
      repo.save.mockRejectedValue(errorDuplicado());

      // ACT
      const accion = service.create(dto);

      // ASSERT
      await expect(accion).rejects.toThrow(ConflictException);
      await expect(accion).rejects.toThrow(
        'Ya existe un rol con nombre Bibliotecario',
      );
    });
  });

  describe('findAll', () => {
    it('R03: lista los roles ordenados por nombre', async () => {
      // ARRANGE
      repo.find.mockResolvedValue([ejemplo()]);

      // ACT
      const resultado = await service.findAll();

      // ASSERT
      expect(repo.find).toHaveBeenCalledWith({ order: { nombre: 'ASC' } });
      expect(resultado).toEqual([ejemplo()]);
    });

    it('R04: devuelve una lista vacía si no hay roles', async () => {
      // ARRANGE
      repo.find.mockResolvedValue([]);

      // ACT
      const resultado = await service.findAll();

      // ASSERT
      expect(resultado).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('R05: devuelve el rol cuando existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(ejemplo());

      // ACT
      const resultado = await service.findOne(ID);

      // ASSERT
      expect(repo.findOneBy).toHaveBeenCalledWith({ id_rol: ID });
      expect(resultado).toEqual(ejemplo());
    });

    it('R06: lanza NotFoundException cuando no existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(null);

      // ACT
      const accion = service.findOne(ID);

      // ASSERT
      await expect(accion).rejects.toThrow(NotFoundException);
      await expect(accion).rejects.toThrow(`Rol con id ${ID} no encontrado`);
    });
  });

  describe('update', () => {
    it('R07: actualiza y guarda el rol existente', async () => {
      // ARRANGE
      const cambios: UpdateRolDto = { descripcion: 'Nueva descripcion' };
      const actualizado = { ...ejemplo(), ...cambios };
      repo.findOneBy.mockResolvedValue(ejemplo());
      repo.merge.mockReturnValue(actualizado);
      repo.save.mockResolvedValue(actualizado);

      // ACT
      const resultado = await service.update(ID, cambios);

      // ASSERT
      expect(repo.merge).toHaveBeenCalledWith(ejemplo(), cambios);
      expect(repo.save).toHaveBeenCalledTimes(1);
      expect(resultado.descripcion).toBe('Nueva descripcion');
    });

    it('R08: no guarda si el rol a actualizar no existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(null);

      // ACT
      const accion = service.update(ID, { nombre: 'Otro' });

      // ASSERT
      await expect(accion).rejects.toThrow(NotFoundException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('R09: rechaza un nombre duplicado al actualizar', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(ejemplo());
      repo.merge.mockReturnValue(ejemplo());
      repo.save.mockRejectedValue(errorDuplicado());

      // ACT
      const accion = service.update(ID, { nombre: 'Administrador' });

      // ASSERT
      await expect(accion).rejects.toThrow(ConflictException);
    });
  });

  describe('remove', () => {
    it('R10: elimina el rol existente y confirma con un mensaje', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(ejemplo());
      repo.remove.mockResolvedValue(ejemplo());

      // ACT
      const resultado = await service.remove(ID);

      // ASSERT
      expect(repo.remove).toHaveBeenCalledWith(ejemplo());
      expect(resultado).toEqual({ mensaje: `Rol con id ${ID} eliminado` });
    });

    it('R11: no elimina si el rol no existe', async () => {
      // ARRANGE
      repo.findOneBy.mockResolvedValue(null);

      // ACT
      const accion = service.remove(ID);

      // ASSERT
      await expect(accion).rejects.toThrow(NotFoundException);
      expect(repo.remove).not.toHaveBeenCalled();
    });
  });

  describe('validación de CreateRolDto', () => {
    it('R12: rechaza un nombre vacío o demasiado largo', async () => {
      // ARRANGE
      const vacio = Object.assign(new CreateRolDto(), { nombre: '' });
      const largo = Object.assign(new CreateRolDto(), {
        nombre: 'a'.repeat(51),
      });

      // ACT
      const erroresVacio = await validate(vacio);
      const erroresLargo = await validate(largo);

      // ASSERT
      expect(erroresVacio.length).toBeGreaterThan(0);
      expect(erroresLargo.length).toBeGreaterThan(0);
    });

    it('R13: rechaza una descripción demasiado larga', async () => {
      // ARRANGE
      const larga = Object.assign(new CreateRolDto(), {
        nombre: 'Auditor',
        descripcion: 'd'.repeat(256),
      });

      // ACT
      const errores = await validate(larga);

      // ASSERT
      expect(errores.length).toBeGreaterThan(0);
    });

    it('R14: acepta un rol válido sin descripción', async () => {
      // ARRANGE
      const valido = Object.assign(new CreateRolDto(), { nombre: 'Auditor' });

      // ACT
      const errores = await validate(valido);

      // ASSERT
      expect(errores).toHaveLength(0);
    });
  });

  describe('errores inesperados', () => {
    it('R15: propaga los errores que no son de duplicado', async () => {
      // ARRANGE
      repo.create.mockReturnValue(ejemplo());
      repo.save.mockRejectedValue(new Error('conexion perdida'));

      // ACT
      const accion = service.create(dto);

      // ASSERT
      await expect(accion).rejects.toThrow('conexion perdida');
      await expect(accion).rejects.not.toThrow(ConflictException);
    });
  });
});
