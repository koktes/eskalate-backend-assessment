import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  const authService = {
    signUp: jest.fn(),
    login: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    jest.clearAllMocks();
  });

  it('signUp returns standard response envelope', async () => {
    const dto = {
      Name: 'John Doe',
      Email: 'john@example.com',
      Password: 'Strong@123',
      Role: 'author',
    };
    const result = { Id: 'user-1', Name: dto.Name, Email: dto.Email, Role: dto.Role };
    authService.signUp.mockResolvedValue(result);

    const response = await controller.signUp(dto as never);

    expect(authService.signUp).toHaveBeenCalledWith(dto);
    expect(response).toEqual({
      Success: true,
      Message: 'Account created successfully',
      Object: result,
      Errors: null,
    });
  });

  it('login returns standard response envelope', async () => {
    const dto = { Email: 'john@example.com', Password: 'Strong@123' };
    const result = { AccessToken: 'token' };
    authService.login.mockResolvedValue(result);

    const response = await controller.login(dto as never);

    expect(authService.login).toHaveBeenCalledWith(dto);
    expect(response).toEqual({
      Success: true,
      Message: 'Login successful',
      Object: result,
      Errors: null,
    });
  });
});
