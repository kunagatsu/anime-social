import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { MediaType } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { MediaImportService } from '../media/media-import.service';
import { ImportAnimeDto } from './dto/import-anime.dto';

@Controller('import/manga')
export class MangaImportController {
  constructor(private readonly service: MediaImportService) {}

  @Get('search')
  async search(@Query('q') q: string, @Query('limit') limitRaw?: string) {
    const query = (q ?? '').trim();
    const limit = Math.max(1, Math.min(20, Number(limitRaw ?? 10) || 10));
    if (!query) return { items: [] };
    const items = await this.service.search(MediaType.MANGA, query, limit);
    return { items };
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async importOne(@Body() dto: ImportAnimeDto) {
    const result = await this.service.importByExternalId(MediaType.MANGA, dto.externalId);
    return result;
  }
}
