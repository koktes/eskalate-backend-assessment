import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import { AuthService } from './auth.service';

jest.mock('argon2', () => ({
  hash: jest.fn(),
  verify: jest.fn(),
}));

describe('AuthService', () => {
  const usersService = {
    createUser: jest.fn(),
    isEmailConflictError: jest.fn(),
    findByEmail: jest.fn(),
  };
  const jwtService = {
    signAsync: jest.fn(),
  };
  const configService = {
    get: jest.fn(),
  };

  let service: AuthService;

  beforeEach(() => {
    service = new AuthService(usersService as never, jwtService as never, configService as never);
    jest.clearAllMocks();
  });

  it('signUp hashes password, normalizes email, and returns public user object', async () => {
    const dto = {
      Name: 'John Doe',
      Email: 'JOHN@EXAMPLE.COM',
      Password: 'Strong@123',
      Role: 'author',
    };

    (argon2.hash as jest.Mock).mockResolvedValue('hashed-password');
    usersService.createUser.mockResolvedValue({
      Id: 'user-1',
      Name: dto.Name,
      Email: 'john@example.com',
      Password: 'hashed-password',
      Role: 'author',
    });

    const result = await service.signUp(dto as never);

    expect(usersService.createUser).toHaveBeenCalledWith({
      Name: dto.Name,
      Email: 'john@example.com',
      Password: 'hashed-password',
      Role: 'author',
    });
    expect(result).toEqual({
      Id: 'user-1',
      Name: dto.Name,
      Email: 'john@example.com',
      Role: 'author',
    });
  });

  it('signUp throws conflict when email already exists', async () => {
    const dto = {
      Name: 'John Doe',
      Email: 'john@example.com',
      Password: 'Strong@123',
      Role: 'author',
    };

    const error = new Error('duplicate');
    (argon2.hash as jest.Mock).mockResolvedValue('hashed-password');
    usersService.createUser.mockRejectedValue(error);
    usersService.isEmailConflictError.mockResolvedValue(true);

    await expect(service.signUp(dto as never)).rejects.toBeInstanceOf(ConflictException);
  });

  it('login throws unauthorized when user does not exist', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ Email: 'john@example.com', Password: 'Strong@123' } as never),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login throws unauthorized when password is invalid', async () => {
    usersService.findByEmail.mockResolvedValue({
      Id: 'user-1',
      Name: 'John',
      Email: 'john@example.com',
      Password: 'stored-hash',
      Role: 'author',
    });
    (argon2.verify as jest.Mock).mockResolvedValue(false);

    await expect(
      service.login({ Email: 'john@example.com', Password: 'Wrong@123' } as never),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('login returns token payload when credentials are valid', async () => {
    usersService.findByEmail.mockResolvedValue({
      Id: 'user-1',
      Name: 'John',
      Email: 'john@example.com',
      Password: 'stored-hash',
      Role: 'author',
    });
    (argon2.verify as jest.Mock).mockResolvedValue(true);
    jwtService.signAsync.mockResolvedValue('jwt-token');
    configService.get.mockReturnValue('24h');

    const result = await service.login({
      Email: 'JOHN@EXAMPLE.COM',
      Password: 'Strong@123',
    } as never);

    expect(usersService.findByEmail).toHaveBeenCalledWith('john@example.com');
    expect(jwtService.signAsync).toHaveBeenCalledWith({ sub: 'user-1', role: 'author' });
    expect(result).toEqual({
      AccessToken: 'jwt-token',
      ExpiresIn: '24h',
      User: {
        Id: 'user-1',
        Name: 'John',
        Email: 'john@example.com',
        Role: 'author',
      },
    });
  });
});
