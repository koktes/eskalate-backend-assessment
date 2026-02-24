import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ArticleStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  buildPaginatedResponse,
  buildPagination,
} from '../common/utils/pagination.util';
import {
  addExactStringFilter,
  containsInsensitive,
} from '../common/utils/query-filter.util';
import { ArticlesQueryDto, MyArticlesQueryDto } from './dto/articles-query.dto';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';

@Injectable()
export class ArticlesService {
  constructor(private readonly prisma: PrismaService) {}

  create(AuthorId: string, dto: CreateArticleDto) {
    return this.prisma.article.create({
      data: {
        Title: dto.Title,
        Content: dto.Content,
        Category: dto.Category,
        Status: dto.Status ?? ArticleStatus.Draft,
        AuthorId,
      },
    });
  }

  async getMyArticles(AuthorId: string, query: MyArticlesQueryDto) {
    const { PageNumber, PageSize, skip, take } = buildPagination(query);
    const where = {
      AuthorId,
      ...(query.includeDeleted ? {} : { DeletedAt: null }),
    };

    const [TotalSize, rows] = await this.prisma.$transaction([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        orderBy: { CreatedAt: 'desc' },
        skip,
        take,
      }),
    ]);

    const Object = rows.map((row) => ({
      Id: row.Id,
      Title: row.Title,
      Content: row.Content,
      Category: row.Category,
      Status: row.Status,
      CreatedAt: row.CreatedAt,
      DeletedAt: row.DeletedAt,
      IsDeleted: !!row.DeletedAt,
    }));

    return buildPaginatedResponse({
      Message: 'Author articles fetched successfully',
      Object,
      PageNumber,
      PageSize,
      TotalSize,
    });
  }

  async update(AuthorId: string, ArticleId: string, dto: UpdateArticleDto) {
    const article = await this.prisma.article.findUnique({ where: { Id: ArticleId } });

    if (!article || article.DeletedAt) {
      throw new NotFoundException('Article not found');
    }

    if (article.AuthorId !== AuthorId) {
      throw new ForbiddenException('Forbidden');
    }

    return this.prisma.article.update({
      where: { Id: ArticleId },
      data: {
        ...(dto.Title !== undefined ? { Title: dto.Title } : {}),
        ...(dto.Content !== undefined ? { Content: dto.Content } : {}),
        ...(dto.Category !== undefined ? { Category: dto.Category } : {}),
        ...(dto.Status !== undefined ? { Status: dto.Status } : {}),
      },
    });
  }

  async softDelete(AuthorId: string, ArticleId: string) {
    const article = await this.prisma.article.findUnique({ where: { Id: ArticleId } });

    if (!article || article.DeletedAt) {
      throw new NotFoundException('Article not found');
    }

    if (article.AuthorId !== AuthorId) {
      throw new ForbiddenException('Forbidden');
    }

    await this.prisma.article.update({
      where: { Id: ArticleId },
      data: { DeletedAt: new Date() },
    });
  }

  async getPublicArticles(query: ArticlesQueryDto) {
    const { PageNumber, PageSize, skip, take } = buildPagination(query);
    let where: Prisma.ArticleWhereInput = {
      Status: ArticleStatus.Published,
      DeletedAt: null,
    };

    where = addExactStringFilter(where, 'Category', query.category);

    const authorFilter = containsInsensitive(query.author);
    if (authorFilter) {
      where = {
        ...where,
        Author: {
          Name: authorFilter,
        },
      };
    }

    const titleFilter = containsInsensitive(query.q);
    if (titleFilter) {
      where = {
        ...where,
        Title: titleFilter,
      };
    }

    const [TotalSize, rows] = await this.prisma.$transaction([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        include: {
          Author: {
            select: {
              Id: true,
              Name: true,
            },
          },
        },
        orderBy: { CreatedAt: 'desc' },
        skip,
        take,
      }),
    ]);

    const Object = rows.map((row) => ({
      Id: row.Id,
      Title: row.Title,
      Content: row.Content,
      Category: row.Category,
      Status: row.Status,
      CreatedAt: row.CreatedAt,
      Author: row.Author,
    }));

    return buildPaginatedResponse({
      Message: 'Public articles fetched successfully',
      Object,
      PageNumber,
      PageSize,
      TotalSize,
    });
  }

  async getArticleDetail(ArticleId: string) {
    const article = await this.prisma.article.findUnique({
      where: { Id: ArticleId },
      include: {
        Author: {
          select: {
            Id: true,
            Name: true,
          },
        },
      },
    });

    if (!article || article.DeletedAt || article.Status !== ArticleStatus.Published) {
      throw new NotFoundException('News article no longer available');
    }

    return {
      Id: article.Id,
      Title: article.Title,
      Content: article.Content,
      Category: article.Category,
      CreatedAt: article.CreatedAt,
      Author: article.Author,
    };
  }
}
