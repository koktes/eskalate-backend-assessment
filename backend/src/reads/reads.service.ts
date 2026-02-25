import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import { createHash } from 'crypto';
import IORedis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';

type ReadEventJob = {
  ArticleId: string;
  ReaderId: string | null;
  ReaderFingerprint: string;
  ReadAt: string;
};

@Injectable()
export class ReadsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ReadsService.name);
  private readonly redis: IORedis;
  private readonly queue: Queue<ReadEventJob>;
  private worker?: Worker<ReadEventJob>;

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

    this.queue = new Queue<ReadEventJob>('read-events', {
      connection: this.redis,
      defaultJobOptions: {
        attempts: 3,
        removeOnComplete: 1000,
        removeOnFail: 1000,
      },
    });
  }

  async onModuleInit(): Promise<void> {
    this.worker = new Worker<ReadEventJob>(
      'read-events',
      async (job) => {
        await this.persistReadLog(job.data);
      },
      { connection: this.redis },
    );

    this.worker.on('failed', (job, error) => {
      this.logger.error(
        `read-events job failed (id=${job?.id ?? 'unknown'}): ${error.message}`,
      );
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.worker?.close();
    await this.queue.close();
    await this.redis.quit();
  }

  async enqueueReadEvent(params: {
    ArticleId: string;
    ReaderId: string | null;
    IpAddress?: string;
    UserAgent?: string;
  }): Promise<void> {
    const fingerprintSource = params.ReaderId
      ? params.ReaderId
      : `${params.IpAddress ?? 'unknown-ip'}:${params.UserAgent ?? 'unknown-agent'}`;

    const ReaderFingerprint = createHash('sha256')
      .update(fingerprintSource)
      .digest('hex');

    try {
      await this.queue.add('log-read', {
        ArticleId: params.ArticleId,
        ReaderId: params.ReaderId,
        ReaderFingerprint,
        ReadAt: new Date().toISOString(),
      });
    } catch (error) {
      this.logger.warn(`Failed to enqueue read event: ${(error as Error).message}`);
    }
  }

  private async persistReadLog(job: ReadEventJob): Promise<void> {
    const dedupeSeconds = Number(
      this.configService.get<string>('READ_DEDUPE_TTL_SECONDS', '0'),
    );

    if (dedupeSeconds > 0) {
      const dedupeKey = `read:${job.ArticleId}:${job.ReaderFingerprint}`;
      const dedupe = await this.redis.set(dedupeKey, '1', 'EX', dedupeSeconds, 'NX');
      if (dedupe !== 'OK') {
        return;
      }
    }

    await this.prisma.readLog.create({
      data: {
        ArticleId: job.ArticleId,
        ReaderId: job.ReaderId,
        ReadAt: new Date(job.ReadAt),
      },
    });
  }
}
