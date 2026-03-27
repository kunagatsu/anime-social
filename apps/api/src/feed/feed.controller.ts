import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { FeedService } from './feed.service';

@Controller('feed')
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @Get()
  @UseGuards(JwtOptionalAuthGuard)
  feed(
    @Query('limit') limit: string | undefined,
    @Query('sort') sort: string | undefined,
    @CurrentUser() user: { userId: string } | null,
  ) {
    const parsed = limit ? Number(limit) : undefined;
    return this.feedService.feed(
      Number.isFinite(parsed) ? parsed : undefined,
      sort,
      user?.userId ?? null,
    );
  }
}
