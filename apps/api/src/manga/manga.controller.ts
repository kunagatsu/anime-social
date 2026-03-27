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
import { MangaService } from './manga.service';
import { UpdateMangaListEntryDto } from './dto/update-manga-list-entry.dto';
import { UpsertMangaListEntryDto } from './dto/upsert-manga-list-entry.dto';
import { PostCategory } from '@prisma/client';

@Controller('manga')
export class MangaController {
  constructor(private readonly manga: MangaService) {}

  @Get('trending')
  trending(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.manga.trending(Number.isFinite(parsed) ? parsed : 20);
  }

  @Get('popular')
  popular(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.manga.popular(Number.isFinite(parsed) ? parsed : 20);
  }

  @Get('recently-added')
  recentlyAdded(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.manga.recentlyAdded(Number.isFinite(parsed) ? parsed : 30);
  }

  @Get('search')
  search(@Query('q') q?: string, @Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.manga.search(q ?? '', Number.isFinite(parsed) ? parsed : 30);
  }

  @Get()
  list(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.manga.list(Number.isFinite(parsed) ? parsed : 30);
  }

  @Get(':id')
  byId(@Param('id') id: string) {
    return this.manga.byId(id);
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
    return this.manga.posts(
      id,
      Number.isFinite(parsed) ? parsed : 30,
      user?.userId ?? null,
      sort,
      category,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/list-entry')
  getMyListEntry(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.manga.getMyListEntry(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/list-entry')
  upsertMyListEntry(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpsertMangaListEntryDto,
  ) {
    return this.manga.upsertMyListEntry(userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/list-entry')
  updateMyListEntry(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateMangaListEntryDto,
  ) {
    return this.manga.updateMyListEntry(userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/list-entry')
  deleteMyListEntry(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.manga.deleteMyListEntry(userId, id);
  }
}
