import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../db/prisma.service';

/**
 * Development-only "seed helper" user resolver.
 *
 * Auth is implemented. Core write endpoints require JWT.
 * This service is only used by `/api/dev/*` helpers to provide a deterministic demo user id.
 */
@Injectable()
export class DevUserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async getDevUserId() {
    const configured = this.config.get<string>('DEV_USER_ID');
    if (configured) return configured;

    // Prefer a stable seeded user if present.
    const seeded = await this.prisma.user.findFirst({
      where: { username: 'akira' },
      select: { id: true },
    });
    if (seeded) return seeded.id;

    const first = await this.prisma.user.findFirst({ select: { id: true } });
    if (first) return first.id;

    // Create a minimal dev user if the DB is empty.
    const passwordHash = await bcrypt.hash('dev12345', 10);
    const created = await this.prisma.user.create({
      data: {
        username: 'dev',
        email: 'dev@local.test',
        passwordHash,
        displayName: 'Dev User',
        bio: 'Temporary dev seed helper user.',
      },
      select: { id: true },
    });
    return created.id;
  }
}
