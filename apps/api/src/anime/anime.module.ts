import { Module } from '@nestjs/common';
import { MediaModule } from '../media/media.module';
import { AnimeController } from './anime.controller';
import { AnimeService } from './anime.service';

@Module({
  imports: [MediaModule],
  controllers: [AnimeController],
  providers: [AnimeService],
})
export class AnimeModule {}
