import { Module } from '@nestjs/common';
import { ActivityModule } from '../activity/activity.module';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

@Module({
  imports: [ActivityModule],
  controllers: [PostsController],
  providers: [PostsService],
})
export class PostsModule {}
