import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Persona } from './entities/persona.entity.js';
import { PersonaService } from './persona.service.js';

describe('PersonaService', () => {
  let service: PersonaService;
  const repo = {
    create: vi.fn((dto) => dto),
    save: vi.fn(async (p) => ({ id_persona: 'uuid-1', ...p })),
    find: vi.fn(async () => []),
    findOneBy: vi.fn(async () => null),
    merge: vi.fn(),
    remove: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PersonaService,
        { provide: getRepositoryToken(Persona), useValue: repo },
      ],
    }).compile();

    service = module.get<PersonaService>(PersonaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('lanza NotFoundException si la persona no existe', async () => {
    await expect(service.findOne('no-existe')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
