import { Injectable } from '@nestjs/common';
import {
  buildPaginatedResponse,
  buildPagination,
} from '../common/utils/pagination.util';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getAuthorDashboard(AuthorId: string, query: PaginationQueryDto) {
    const { PageNumber, PageSize, skip, take } = buildPagination(query);
    const where = {
      AuthorId,
      DeletedAt: null,
    };

    const [TotalSize, rows] = await this.prisma.$transaction([
      this.prisma.article.count({ where }),
      this.prisma.article.findMany({
        where,
        include: {
          DailyAnalytics: {
            select: {
              ViewCount: true,
            },
          },
        },
        orderBy: { CreatedAt: 'desc' },
        skip,
        take,
      }),
    ]);

    const Object = rows.map((row) => ({
      Title: row.Title,
      CreatedAt: row.CreatedAt,
      TotalViews: row.DailyAnalytics.reduce(
        (accumulator, item) => accumulator + item.ViewCount,
        0,
      ),
    }));

    return buildPaginatedResponse({
      Message: 'Author dashboard fetched successfully',
      Object,
      PageNumber,
      PageSize,
      TotalSize,
    });
  }
}
