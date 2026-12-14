import { Test, TestingModule } from '@nestjs/testing';

import { UsersService } from './users.service';
import { PrismaService } from '../prisma/prisma.service';

describe('UsersService', () => {
  let service: UsersService;

  let prismaService: {
    user: {
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };

  beforeEach(async () => {
    prismaService = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: prismaService,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('findByEmail', () => {
    it('should find a user by email', async () => {
      const user = {
        id: 'user-123',
        name: 'Usuário Teste',
        email: 'teste@email.com',
        password: 'hashed-password',
      };

      prismaService.user.findUnique.mockResolvedValue(user);

      const result = await service.findByEmail(user.email);

      expect(prismaService.user.findUnique).toHaveBeenCalledWith({
        where: { email: user.email },
      });

      expect(result).toEqual(user);
    });
  });

  describe('create', () => {
    it('should create a user and return only selected fields', async () => {
      const userData = {
        name: 'Usuário Teste',
        email: 'teste@email.com',
        password: 'hashed-password',
      };

      const createdUser = {
        id: 'user-123',
        name: userData.name,
        email: userData.email,
      };

      prismaService.user.create.mockResolvedValue(createdUser);

      const result = await service.create(userData);

      expect(prismaService.user.create).toHaveBeenCalledWith({
        data: userData,
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      expect(result).toEqual(createdUser);
      expect(result).not.toHaveProperty('password');
    });
  });
});
