import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get(':id')
  byId(@Param('id') id: string) {
    return this.usersService.byId(id);
  }

  @Get(':id/posts')
  @UseGuards(JwtOptionalAuthGuard)
  posts(
    @Param('id') id: string,
    @Query('limit') limit: string | undefined,
    @CurrentUser() user: { userId: string } | null,
  ) {
    const parsed = limit ? Number(limit) : undefined;
    return this.usersService.posts(
      id,
      Number.isFinite(parsed) ? parsed : undefined,
      user?.userId ?? null,
    );
  }

  @Get(':id/anime-list')
  animeList(@Param('id') id: string, @Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.usersService.animeList(id, Number.isFinite(parsed) ? parsed : undefined);
  }
}
