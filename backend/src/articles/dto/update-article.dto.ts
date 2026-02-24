import { ArticleStatus } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateArticleDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  Title?: string;

  @IsOptional()
  @IsString()
  @MinLength(50)
  Content?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  Category?: string;

  @IsOptional()
  @IsEnum(ArticleStatus)
  Status?: ArticleStatus;
}
