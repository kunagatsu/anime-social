import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { AnimeService } from './anime.service';
import { UpdateAnimeListEntryDto } from './dto/update-anime-list-entry.dto';
import { UpsertAnimeListEntryDto } from './dto/upsert-anime-list-entry.dto';
import { PostCategory } from '@prisma/client';

@Controller('anime')
export class AnimeController {
  constructor(private readonly animeService: AnimeService) {}

  @Get('trending')
  trending(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.trending(Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get('popular')
  popular(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.popular(Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get('recently-added')
  recentlyAdded(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.recentlyAdded(Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get('search')
  search(@Query('q') q?: string, @Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.search(q ?? '', Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get('seasons/current')
  currentSeason(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.currentSeason(Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get()
  list(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.list(Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get(':id')
  byId(@Param('id') id: string) {
    return this.animeService.byId(id);
  }

  @Post('seed')
  seed() {
    return this.animeService.seed();
  }

  @Get(':id/posts')
  @UseGuards(JwtOptionalAuthGuard)
  posts(
    @Param('id') id: string,
    @Query('limit') limit: string | undefined,
    @Query('sort') sort: string | undefined,
    @Query('category') category: PostCategory | undefined,
    @CurrentUser() user: { userId: string } | null,
  ) {
    const parsed = limit ? Number(limit) : undefined;
    return this.animeService.posts(
      id,
      Number.isFinite(parsed) ? parsed : undefined,
      user?.userId ?? null,
      sort,
      category,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/list-entry')
  getMyListEntry(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.animeService.getMyListEntry(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/list-entry')
  upsertMyListEntry(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpsertAnimeListEntryDto,
  ) {
    return this.animeService.upsertMyListEntry(userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/list-entry')
  updateMyListEntry(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateAnimeListEntryDto,
  ) {
    return this.animeService.updateMyListEntry(userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/list-entry')
  deleteMyListEntry(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.animeService.deleteMyListEntry(userId, id);
  }
}
