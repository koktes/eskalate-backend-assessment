import { Injectable } from '@nestjs/common';
import { Prisma, User, UserRole } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(Email: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { Email } });
  }

  findById(Id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { Id } });
  }

  createUser(data: {
    Name: string;
    Email: string;
    Password: string;
    Role: UserRole;
  }): Promise<User> {
    return this.prisma.user.create({
      data: {
        Name: data.Name,
        Email: data.Email,
        Password: data.Password,
        Role: data.Role,
      },
    });
  }

  async isEmailConflictError(error: unknown): Promise<boolean> {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
