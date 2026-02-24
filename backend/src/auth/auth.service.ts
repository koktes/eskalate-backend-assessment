import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import * as argon2 from 'argon2';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { SignUpDto } from './dto/signup.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async signUp(dto: SignUpDto) {
    const hashedPassword = await argon2.hash(dto.Password);

    try {
      const user = await this.usersService.createUser({
        Name: dto.Name,
        Email: dto.Email.toLowerCase(),
        Password: hashedPassword,
        Role: dto.Role as UserRole,
      });

      return {
        Id: user.Id,
        Name: user.Name,
        Email: user.Email,
        Role: user.Role,
      };
    } catch (error) {
      if (await this.usersService.isEmailConflictError(error)) {
        throw new ConflictException('Email already exists');
      }

      throw error;
    }
  }

  async login(dto: LoginDto) {
    const user = await this.usersService.findByEmail(dto.Email.toLowerCase());
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await argon2.verify(user.Password, dto.Password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: user.Id,
      role: user.Role,
    });

    return {
      AccessToken: accessToken,
      ExpiresIn: this.configService.get<string>('JWT_EXPIRES_IN', '24h'),
      User: {
        Id: user.Id,
        Name: user.Name,
        Email: user.Email,
        Role: user.Role,
      },
    };
  }
}
