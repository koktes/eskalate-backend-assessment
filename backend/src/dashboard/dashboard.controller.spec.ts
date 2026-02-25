import { Test, TestingModule } from '@nestjs/testing';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';

describe('DashboardController', () => {
  let controller: DashboardController;
  const dashboardService = {
    getAuthorDashboard: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DashboardController],
      providers: [{ provide: DashboardService, useValue: dashboardService }],
    }).compile();

    controller = module.get<DashboardController>(DashboardController);
    jest.clearAllMocks();
  });

  it('getDashboard forwards author id and query to service', async () => {
    const user = { sub: 'author-1', role: 'author' };
    const query = { PageNumber: 1, PageSize: 10 };
    const serviceResult = {
      Success: true,
      Message: 'Author dashboard fetched successfully',
      Object: [],
      PageNumber: 1,
      PageSize: 10,
      TotalSize: 0,
      Errors: null,
    };
    dashboardService.getAuthorDashboard.mockResolvedValue(serviceResult);

    const response = await controller.getDashboard(user as never, query as never);

    expect(dashboardService.getAuthorDashboard).toHaveBeenCalledWith(user.sub, query);
    expect(response).toBe(serviceResult);
  });
});
