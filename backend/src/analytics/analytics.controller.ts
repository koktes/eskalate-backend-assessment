import { Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UserRole } from '../common/constants/roles.enum';
import { Roles } from '../common/decorators/roles.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.AUTHOR)
  @HttpCode(HttpStatus.ACCEPTED)
  @Post('aggregate')
  async aggregateNow() {
    await this.analyticsService.enqueueAggregation();
    return {
      Success: true,
      Message: 'Aggregation job queued',
      Object: null,
      Errors: null,
    };
  }
}
