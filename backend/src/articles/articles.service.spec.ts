import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ArticleStatus } from '@prisma/client';
import { ArticlesService } from './articles.service';

describe('ArticlesService', () => {
  const prisma = {
    article: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  let service: ArticlesService;

  beforeEach(() => {
    service = new ArticlesService(prisma as never);
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation(async (operations: Array<Promise<unknown>>) =>
      Promise.all(operations),
    );
  });

  it('create stores article with default draft when status is missing', async () => {
    prisma.article.create.mockResolvedValue({ Id: 'article-1' });

    await service.create('author-1', {
      Title: 'New title',
      Content: 'This content is definitely longer than fifty characters for validation.',
      Category: 'Tech',
    } as never);

    expect(prisma.article.create).toHaveBeenCalledWith({
      data: {
        Title: 'New title',
        Content: 'This content is definitely longer than fifty characters for validation.',
        Category: 'Tech',
        Status: ArticleStatus.Draft,
        AuthorId: 'author-1',
      },
    });
  });

  it('update throws forbidden when author does not own the article', async () => {
    prisma.article.findUnique.mockResolvedValue({
      Id: 'article-1',
      AuthorId: 'other-author',
      DeletedAt: null,
    });

    await expect(
      service.update('author-1', 'article-1', { Title: 'Updated' } as never),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('softDelete sets DeletedAt for owned article', async () => {
    prisma.article.findUnique.mockResolvedValue({
      Id: 'article-1',
      AuthorId: 'author-1',
      DeletedAt: null,
    });
    prisma.article.update.mockResolvedValue({ Id: 'article-1' });

    await service.softDelete('author-1', 'article-1');

    expect(prisma.article.update).toHaveBeenCalledWith({
      where: { Id: 'article-1' },
      data: { DeletedAt: expect.any(Date) },
    });
  });

  it('getPublicArticles enforces published and non-deleted filters', async () => {
    prisma.article.count.mockResolvedValue(1);
    prisma.article.findMany.mockResolvedValue([
      {
        Id: 'article-1',
        Title: 'Tech news',
        Content: 'content',
        Category: 'Tech',
        Status: ArticleStatus.Published,
        CreatedAt: new Date('2026-02-25T08:00:00.000Z'),
        Author: { Id: 'author-1', Name: 'Alice' },
      },
    ]);

    const response = await service.getPublicArticles({
      category: 'Tech',
      author: 'Ali',
      q: 'news',
      page: 1,
      size: 10,
    } as never);

    expect(prisma.article.count).toHaveBeenCalledWith({
      where: {
        Status: ArticleStatus.Published,
        DeletedAt: null,
        Category: 'Tech',
        Author: { Name: { contains: 'Ali', mode: 'insensitive' } },
        Title: { contains: 'news', mode: 'insensitive' },
      },
    });
    expect(response.Success).toBe(true);
    expect(response.Object).toHaveLength(1);
  });

  it('getArticleDetail throws not found for deleted or non-published article', async () => {
    prisma.article.findUnique.mockResolvedValue({
      Id: 'article-1',
      DeletedAt: new Date(),
      Status: ArticleStatus.Published,
    });

    await expect(service.getArticleDetail('article-1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('getMyArticles excludes deleted records by default', async () => {
    prisma.article.count.mockResolvedValue(0);
    prisma.article.findMany.mockResolvedValue([]);

    await service.getMyArticles('author-1', { page: 1, size: 10 } as never);

    expect(prisma.article.count).toHaveBeenCalledWith({
      where: {
        AuthorId: 'author-1',
        DeletedAt: null,
      },
    });
  });
});
