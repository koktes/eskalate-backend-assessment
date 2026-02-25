import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import { ArticlesController } from './articles.controller';
import { ArticlesService } from './articles.service';
import { ReadsService } from '../reads/reads.service';

describe('ArticlesController', () => {
  let controller: ArticlesController;
  const articlesService = {
    create: jest.fn(),
    getMyArticles: jest.fn(),
    update: jest.fn(),
    softDelete: jest.fn(),
    getPublicArticles: jest.fn(),
    getArticleDetail: jest.fn(),
  };
  const readsService = {
    enqueueReadEvent: jest.fn(),
  };

  const author = { sub: 'author-1', role: 'author' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ArticlesController],
      providers: [
        { provide: ArticlesService, useValue: articlesService },
        { provide: ReadsService, useValue: readsService },
      ],
    }).compile();

    controller = module.get<ArticlesController>(ArticlesController);
    jest.clearAllMocks();
  });

  it('createArticle returns standard response envelope', async () => {
    const dto = {
      Title: 'My Article',
      Content: 'This is long enough content for create article endpoint test sample.',
      Category: 'Tech',
      Status: 'Published',
    };
    const created = { Id: 'article-1' };
    articlesService.create.mockResolvedValue(created);

    const response = await controller.createArticle(author as never, dto as never);

    expect(articlesService.create).toHaveBeenCalledWith(author.sub, dto);
    expect(response).toEqual({
      Success: true,
      Message: 'Article created successfully',
      Object: created,
      Errors: null,
    });
  });

  it('getMyArticles forwards query to service', async () => {
    const query = { page: 1, size: 10, includeDeleted: false };
    const serviceResult = { Success: true, Message: 'ok', Object: [], Errors: null };
    articlesService.getMyArticles.mockResolvedValue(serviceResult);

    const response = await controller.getMyArticles(author as never, query as never);

    expect(articlesService.getMyArticles).toHaveBeenCalledWith(author.sub, query);
    expect(response).toBe(serviceResult);
  });

  it('updateArticle returns standard response envelope', async () => {
    const articleId = '6b0fd674-bfe7-41bc-8b6b-8e9e4fff4b73';
    const dto = { Title: 'Updated title' };
    const updated = { Id: articleId, Title: 'Updated title' };
    articlesService.update.mockResolvedValue(updated);

    const response = await controller.updateArticle(
      author as never,
      articleId,
      dto as never,
    );

    expect(articlesService.update).toHaveBeenCalledWith(author.sub, articleId, dto);
    expect(response).toEqual({
      Success: true,
      Message: 'Article updated successfully',
      Object: updated,
      Errors: null,
    });
  });

  it('deleteArticle soft-deletes and returns standard response envelope', async () => {
    const articleId = '6b0fd674-bfe7-41bc-8b6b-8e9e4fff4b73';
    articlesService.softDelete.mockResolvedValue(undefined);

    const response = await controller.deleteArticle(author as never, articleId);

    expect(articlesService.softDelete).toHaveBeenCalledWith(author.sub, articleId);
    expect(response).toEqual({
      Success: true,
      Message: 'Article deleted successfully',
      Object: null,
      Errors: null,
    });
  });

  it('getPublicArticles forwards filters to service', async () => {
    const query = { category: 'Tech', q: 'queue', page: 1, size: 10 };
    const serviceResult = { Success: true, Message: 'ok', Object: [], Errors: null };
    articlesService.getPublicArticles.mockResolvedValue(serviceResult);

    const response = await controller.getPublicArticles(query as never);

    expect(articlesService.getPublicArticles).toHaveBeenCalledWith(query);
    expect(response).toBe(serviceResult);
  });

  it('getArticleDetail returns response and enqueues read event for guest', async () => {
    const articleId = '6b0fd674-bfe7-41bc-8b6b-8e9e4fff4b73';
    const detail = { Id: articleId, Title: 'Article' };
    const request = {
      ip: '127.0.0.1',
      headers: { 'user-agent': 'jest-agent' },
    } as Request;

    articlesService.getArticleDetail.mockResolvedValue(detail);
    readsService.enqueueReadEvent.mockResolvedValue(undefined);

    const response = await controller.getArticleDetail(articleId, undefined, request);

    expect(articlesService.getArticleDetail).toHaveBeenCalledWith(articleId);
    expect(readsService.enqueueReadEvent).toHaveBeenCalledWith({
      ArticleId: articleId,
      ReaderId: null,
      IpAddress: '127.0.0.1',
      UserAgent: 'jest-agent',
    });
    expect(response).toEqual({
      Success: true,
      Message: 'Article fetched successfully',
      Object: detail,
      Errors: null,
    });
  });

  it('getArticleDetail enqueues read event with authenticated reader id', async () => {
    const articleId = '6b0fd674-bfe7-41bc-8b6b-8e9e4fff4b73';
    const detail = { Id: articleId, Title: 'Article' };
    const request = {
      ip: '127.0.0.1',
      headers: { 'user-agent': 'jest-agent' },
    } as Request;

    articlesService.getArticleDetail.mockResolvedValue(detail);
    readsService.enqueueReadEvent.mockResolvedValue(undefined);

    await controller.getArticleDetail(articleId, author as never, request);

    expect(readsService.enqueueReadEvent).toHaveBeenCalledWith({
      ArticleId: articleId,
      ReaderId: author.sub,
      IpAddress: '127.0.0.1',
      UserAgent: 'jest-agent',
    });
  });
});
