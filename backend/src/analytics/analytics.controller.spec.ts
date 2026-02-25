import { Test, TestingModule } from '@nestjs/testing';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsController', () => {
  let controller: AnalyticsController;
  const analyticsService = {
    enqueueAggregation: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnalyticsController],
      providers: [{ provide: AnalyticsService, useValue: analyticsService }],
    }).compile();

    controller = module.get<AnalyticsController>(AnalyticsController);
    jest.clearAllMocks();
  });

  it('aggregateNow queues aggregation and returns accepted response body', async () => {
    analyticsService.enqueueAggregation.mockResolvedValue(undefined);

    const response = await controller.aggregateNow();

    expect(analyticsService.enqueueAggregation).toHaveBeenCalledTimes(1);
    expect(response).toEqual({
      Success: true,
      Message: 'Aggregation job queued',
      Object: null,
      Errors: null,
    });
  });
});
