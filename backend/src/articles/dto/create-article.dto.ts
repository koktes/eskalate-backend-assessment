import { ArticleStatus } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateArticleDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  @MaxLength(150)
  Title!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(50)
  Content!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  Category!: string;

  @IsOptional()
  @IsEnum(ArticleStatus)
  Status?: ArticleStatus;
}
