import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { UserRole } from '../../common/constants/roles.enum';

export class SignUpDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  @Matches(/^[A-Za-z ]+$/, {
    message: 'Name must contain alphabets and spaces only',
  })
  Name!: string;

  @IsEmail()
  Email!: string;

  @IsString()
  @MinLength(8)
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/, {
    message:
      'Password must contain at least one uppercase, one lowercase, one number, and one special character',
  })
  Password!: string;

  @IsEnum(UserRole)
  Role!: UserRole;
}
