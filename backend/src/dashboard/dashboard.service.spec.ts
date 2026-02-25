import { DashboardService } from './dashboard.service';

describe('DashboardService', () => {
  const prisma = {
    article: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  let service: DashboardService;

  beforeEach(() => {
    service = new DashboardService(prisma as never);
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(async (operations: Array<Promise<unknown>>) =>
      Promise.all(operations),
    );
  });

  it('returns paginated dashboard with TotalViews aggregated from DailyAnalytics', async () => {
    const createdAt = new Date('2026-02-25T08:00:00.000Z');
    prisma.article.count.mockResolvedValue(1);
    prisma.article.findMany.mockResolvedValue([
      {
        Title: 'Queue Smoke Article',
        CreatedAt: createdAt,
        DailyAnalytics: [{ ViewCount: 3 }, { ViewCount: 2 }],
      },
    ]);

    const result = await service.getAuthorDashboard('author-1', {
      page: 1,
      size: 10,
    } as never);

    expect(prisma.article.count).toHaveBeenCalledWith({
      where: { AuthorId: 'author-1', DeletedAt: null },
    });
    expect(result).toEqual({
      Success: true,
      Message: 'Author dashboard fetched successfully',
      Object: [
        {
          Title: 'Queue Smoke Article',
          CreatedAt: createdAt,
          TotalViews: 5,
        },
      ],
      PageNumber: 1,
      PageSize: 10,
      TotalSize: 1,
      Errors: null,
    });
  });
});
