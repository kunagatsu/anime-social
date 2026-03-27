import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@anime-social/db';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy() {
    await this.$disconnect();
  }
}
