import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;

  let usersService: {
    findByEmail: jest.Mock;
    create: jest.Mock;
  };

  let jwtService: {
    signAsync: jest.Mock;
  };

  beforeEach(async () => {
    usersService = {
      findByEmail: jest.fn(),
      create: jest.fn(),
    };

    jwtService = {
      signAsync: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: usersService,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('should register a user with an encrypted password', async () => {
      const registerDto = {
        name: 'Usuário Teste',
        email: 'teste@email.com',
        password: 'Senha123!',
      };

      const createdUser = {
        id: 'user-123',
        name: registerDto.name,
        email: registerDto.email,
      };

      usersService.findByEmail.mockResolvedValue(null);
      usersService.create.mockResolvedValue(createdUser);

      const result = await service.register(registerDto);

      expect(usersService.findByEmail).toHaveBeenCalledWith(registerDto.email);

      expect(usersService.create).toHaveBeenCalled();

      const savedData = usersService.create.mock.calls[0][0];

      expect(savedData.password).not.toBe(registerDto.password);

      expect(
        await bcrypt.compare(registerDto.password, savedData.password),
      ).toBe(true);

      expect(result).toEqual(createdUser);
    });

    it('should throw ConflictException if email already exists', async () => {
      usersService.findByEmail.mockResolvedValue({
        id: 'user-123',
        email: 'teste@email.com',
      });

      await expect(
        service.register({
          name: 'Usuário Teste',
          email: 'teste@email.com',
          password: 'Senha123!',
        }),
      ).rejects.toThrow(ConflictException);

      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should authenticate a user and return a JWT', async () => {
      const password = 'Senha123!';

      const user = {
        id: 'user-123',
        name: 'Usuário Teste',
        email: 'teste@email.com',
        password: await bcrypt.hash(password, 10),
      };

      usersService.findByEmail.mockResolvedValue(user);
      jwtService.signAsync.mockResolvedValue('fake-jwt-token');

      const result = await service.login({
        email: user.email,
        password,
      });

      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: user.id,
        email: user.email,
      });

      expect(result).toEqual({
        access_token: 'fake-jwt-token',
        token_type: 'Bearer',
        expires_in: 3600,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      });
    });

    it('should throw UnauthorizedException for invalid credentials', async () => {
      usersService.findByEmail.mockResolvedValue(null);

      await expect(
        service.login({
          email: 'inexistente@email.com',
          password: 'Senha123!',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });

    it('should throw UnauthorizedException for incorrect password', async () => {
      const user = {
        id: 'user-123',
        name: 'Usuário Teste',
        email: 'teste@email.com',
        password: await bcrypt.hash('SenhaCorreta123!', 10),
      };

      usersService.findByEmail.mockResolvedValue(user);

      await expect(
        service.login({
          email: user.email,
          password: 'SenhaIncorreta123!',
        }),
      ).rejects.toThrow(UnauthorizedException);

      expect(jwtService.signAsync).not.toHaveBeenCalled();
    });
  });
});
