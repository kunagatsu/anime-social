import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { MediaType, PostCategory } from '@prisma/client';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { CharactersService } from './characters.service';

@Controller('characters')
export class CharactersController {
  constructor(private readonly characters: CharactersService) {}

  @Get('search')
  search(
    @Query('q') q: string,
    @Query('limit') limitRaw?: string,
    @Query('mediaType') mediaType?: MediaType,
  ) {
    const limit = Math.max(1, Math.min(50, Number(limitRaw ?? 20) || 20));
    return this.characters.search(q ?? '', limit, mediaType);
  }

  @Get(':id')
  byId(@Param('id') id: string) {
    return this.characters.byId(id);
  }

  @Get(':id/posts')
  @UseGuards(JwtOptionalAuthGuard)
  posts(
    @Param('id') id: string,
    @Query('limit') limitRaw: string | undefined,
    @Query('sort') sort: string | undefined,
    @Query('category') category: PostCategory | undefined,
    @CurrentUser() user: { userId: string } | null,
  ) {
    const limit = Math.max(1, Math.min(100, Number(limitRaw ?? 30) || 30));
    return this.characters.posts(id, limit, user?.userId ?? null, sort, category);
  }
}
