import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { MediaType } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { ImportMediaDto } from './dto/import-media.dto';
import { MediaImportService } from './media-import.service';

@Controller('import/media')
export class MediaImportController {
  constructor(private readonly service: MediaImportService) {}

  @Get('search')
  async search(
    @Query('type') type: MediaType,
    @Query('q') q: string,
    @Query('limit') limitRaw?: string,
  ) {
    const query = (q ?? '').trim();
    const limit = Math.max(1, Math.min(20, Number(limitRaw ?? 10) || 10));
    if (!query) return { items: [] };
    const items = await this.service.search(type ?? MediaType.ANIME, query, limit);
    return { items };
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  async importOne(@Body() dto: ImportMediaDto) {
    return this.service.importByExternalId(dto.type, dto.externalId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/characters')
  async importCharacters(@Param('id') id: string, @Query('limit') limitRaw?: string) {
    const limit = Math.max(1, Math.min(50, Number(limitRaw ?? 25) || 25));
    return this.service.importCharactersForLocalMedia(id, limit);
  }
}
