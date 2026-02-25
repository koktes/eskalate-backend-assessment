import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue, Worker } from 'bullmq';
import IORedis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';

type AggregateJob = {
  TriggeredAt: string;
};

type AggregateRow = {
  ArticleId: string;
  Date: Date;
  ViewCount: bigint;
};

@Injectable()
export class AnalyticsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AnalyticsService.name);
  private readonly redis: IORedis;
  private readonly queue: Queue<AggregateJob>;
  private worker?: Worker<AggregateJob>;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const redisHost = this.configService.get<string>('REDIS_HOST', '127.0.0.1');
    const redisPort = Number(this.configService.get<string>('REDIS_PORT', '6379'));
    const redisPassword = this.configService.get<string>('REDIS_PASSWORD') || undefined;

    this.redis = new IORedis({
      host: redisHost,
      port: redisPort,
      password: redisPassword,
      maxRetriesPerRequest: null,
    });

    this.queue = new Queue<AggregateJob>('daily-analytics', {
      connection: this.redis,
      defaultJobOptions: {
        attempts: 3,
        removeOnComplete: 100,
        removeOnFail: 100,
      },
    });
  }

  async onModuleInit(): Promise<void> {
    this.worker = new Worker<AggregateJob>(
      'daily-analytics',
      async () => {
        await this.aggregate();
      },
      { connection: this.redis },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(
        `daily-analytics job failed (id=${job?.id ?? 'unknown'}): ${error.message}`,
      );
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.queue.close();
    await this.redis.quit();
  }

  @Cron(CronExpression.EVERY_HOUR)
  async scheduleHourlyAggregation(): Promise<void> {
    await this.enqueueAggregation();
  }

  async enqueueAggregation(): Promise<void> {
    await this.queue.add('aggregate', {
      TriggeredAt: new Date().toISOString(),
    });
  }

  private async aggregate(): Promise<void> {
    const rows = await this.prisma.$queryRaw<AggregateRow[]>`
      SELECT
        "ArticleId",
        DATE_TRUNC('day', "ReadAt" AT TIME ZONE 'UTC')::date AS "Date",
        COUNT(*)::bigint AS "ViewCount"
      FROM "ReadLog"
      GROUP BY "ArticleId", DATE_TRUNC('day', "ReadAt" AT TIME ZONE 'UTC')::date
    `;

    if (rows.length === 0) {
      return;
    }

    await this.prisma.$transaction(
      rows.map((row) =>
        this.prisma.dailyAnalytics.upsert({
          where: {
            ArticleId_Date: {
              ArticleId: row.ArticleId,
              Date: row.Date,
            },
          },
          create: {
            ArticleId: row.ArticleId,
            Date: row.Date,
            ViewCount: Number(row.ViewCount),
          },
          update: {
            ViewCount: Number(row.ViewCount),
          },
        }),
      ),
    );
  }
}
