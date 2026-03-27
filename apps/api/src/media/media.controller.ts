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
import { MediaType, PostCategory } from '@prisma/client';
import { CurrentUser, CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { UpdateMediaListEntryDto } from './dto/update-media-list-entry.dto';
import { UpsertMediaListEntryDto } from './dto/upsert-media-list-entry.dto';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Get('search')
  search(@Query('q') q: string, @Query('limit') limit?: string, @Query('type') type?: MediaType) {
    const parsed = limit ? Number(limit) : undefined;
    return this.media.search(q ?? '', Number.isFinite(parsed) ? parsed : 30, type);
  }

  @Get('trending')
  trending(@Query('limit') limit?: string, @Query('type') type?: MediaType) {
    const parsed = limit ? Number(limit) : undefined;
    return this.media.trending(Number.isFinite(parsed) ? parsed : 20, type);
  }

  @Get('popular')
  popular(@Query('limit') limit?: string, @Query('type') type?: MediaType) {
    const parsed = limit ? Number(limit) : undefined;
    return this.media.popular(Number.isFinite(parsed) ? parsed : 20, type);
  }

  @Get('recently-added')
  recentlyAdded(@Query('limit') limit?: string, @Query('type') type?: MediaType) {
    const parsed = limit ? Number(limit) : undefined;
    return this.media.recentlyAdded(Number.isFinite(parsed) ? parsed : 30, type);
  }

  @Get('seasons/current')
  currentSeason(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.media.currentSeason(Number.isFinite(parsed) ? parsed : 20);
  }

  @Get(':id')
  byId(@Param('id') id: string) {
    return this.media.byId(id);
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
    return this.media.posts(
      id,
      Number.isFinite(parsed) ? parsed : 30,
      user?.userId ?? null,
      sort,
      category,
    );
  }

  @Get(':id/characters')
  characters(@Param('id') id: string, @Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.media.characters(id, Number.isFinite(parsed) ? parsed : 30);
  }

  @Get(':id/list-entry')
  @UseGuards(JwtAuthGuard)
  getMyListEntry(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.media.getMyListEntry(userId, id);
  }

  @Post(':id/list-entry')
  @UseGuards(JwtAuthGuard)
  upsertMyListEntry(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpsertMediaListEntryDto,
  ) {
    return this.media.upsertMyListEntry(userId, id, dto);
  }

  @Patch(':id/list-entry')
  @UseGuards(JwtAuthGuard)
  updateMyListEntry(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateMediaListEntryDto,
  ) {
    return this.media.updateMyListEntry(userId, id, dto);
  }

  @Delete(':id/list-entry')
  @UseGuards(JwtAuthGuard)
  deleteMyListEntry(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.media.deleteMyListEntry(userId, id);
  }
}
