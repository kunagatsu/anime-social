import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { MangaController } from './manga.controller';
import { MangaService } from './manga.service';

@Module({
  imports: [MediaModule],
  controllers: [MangaController],
  providers: [MangaService],
})
export class MangaModule {}
