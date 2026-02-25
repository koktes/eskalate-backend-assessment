import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { UserRole } from '../common/constants/roles.enum';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import type { AuthUser } from '../common/types/auth-user.type';
import { ReadsService } from '../reads/reads.service';
import { ArticlesService } from './articles.service';
import { ArticlesQueryDto, MyArticlesQueryDto } from './dto/articles-query.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@Controller('articles')
export class ArticlesController {
  constructor(
    private readonly articlesService: ArticlesService,
    private readonly readsService: ReadsService,
  ) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AUTHOR)
  @Post()
  async createArticle(@CurrentUser() user: AuthUser, @Body() dto: CreateArticleDto) {
    const result = await this.articlesService.create(user.sub, dto);
    return {
      Success: true,
      Message: 'Article created successfully',
      Object: result,
      Errors: null,
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AUTHOR)
  @Get('me')
  getMyArticles(@CurrentUser() user: AuthUser, @Query() query: MyArticlesQueryDto) {
    return this.articlesService.getMyArticles(user.sub, query);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AUTHOR)
  @Put(':id')
  async updateArticle(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) ArticleId: string,
    @Body() dto: UpdateArticleDto,
  ) {
    const result = await this.articlesService.update(user.sub, ArticleId, dto);
    return {
      Success: true,
      Message: 'Article updated successfully',
      Object: result,
      Errors: null,
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AUTHOR)
  @Delete(':id')
  async deleteArticle(
    @CurrentUser() user: AuthUser,
    @Param('id', new ParseUUIDPipe()) ArticleId: string,
  ) {
    await this.articlesService.softDelete(user.sub, ArticleId);
    return {
      Success: true,
      Message: 'Article deleted successfully',
      Object: null,
      Errors: null,
    };
  }

  @Get()
  getPublicArticles(@Query() query: ArticlesQueryDto) {
    return this.articlesService.getPublicArticles(query);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @Get(':id')
  async getArticleDetail(
    @Param('id', new ParseUUIDPipe()) ArticleId: string,
    @CurrentUser() user: AuthUser | undefined,
    @Req() request: Request,
  ) {
    const result = await this.articlesService.getArticleDetail(ArticleId);

    void this.readsService.enqueueReadEvent({
      ArticleId,
      ReaderId: user?.sub ?? null,
      IpAddress: request.ip,
      UserAgent: request.headers['user-agent'],
    });

    return {
      Success: true,
      Message: 'Article fetched successfully',
      Object: result,
      Errors: null,
    };
  }
}
