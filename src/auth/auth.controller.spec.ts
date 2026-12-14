import { Test, TestingModule } from '@nestjs/testing';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;

  let authService: {
    register: jest.Mock;
    login: jest.Mock;
  };

  beforeEach(async () => {
    authService = {
      register: jest.fn(),
      login: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should register a user through AuthService', async () => {
    const registerDto = {
      name: 'Usuário Teste',
      email: 'teste@email.com',
      password: 'Senha123!',
    };

    const expectedResult = {
      id: 'user-123',
      name: registerDto.name,
      email: registerDto.email,
    };

    authService.register.mockResolvedValue(expectedResult);

    const result = await controller.register(registerDto);

    expect(authService.register).toHaveBeenCalledWith(registerDto);
    expect(result).toEqual(expectedResult);
  });

  it('should authenticate a user through AuthService', async () => {
    const loginDto = {
      email: 'teste@email.com',
      password: 'Senha123!',
    };

    const expectedResult = {
      access_token: 'fake-jwt-token',
      token_type: 'Bearer',
      expires_in: 3600,
      user: {
        id: 'user-123',
        name: 'Usuário Teste',
        email: loginDto.email,
      },
    };

    authService.login.mockResolvedValue(expectedResult);

    const result = await controller.login(loginDto);

    expect(authService.login).toHaveBeenCalledWith(loginDto);
    expect(result).toEqual(expectedResult);
  });
});
