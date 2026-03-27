import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CurrentUser, CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { CreateCommentDto } from './dto/create-comment.dto';
import { CreateMediaPostDto } from './dto/create-media-post.dto';
import { CreatePostDto } from './dto/create-post.dto';
import { PostLikeDto } from './dto/post-like.dto';
import { PostsService } from './posts.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { join } from 'path';
import { mkdirSync } from 'fs';
import { randomUUID } from 'crypto';
import type { Request } from 'express';

@Controller('posts')
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  list(@Query('limit') limit?: string) {
    const parsed = limit ? Number(limit) : undefined;
    return this.postsService.list(Number.isFinite(parsed) ? parsed : undefined);
  }

  @Get(':id')
  @UseGuards(JwtOptionalAuthGuard)
  byId(@Param('id') id: string, @CurrentUser() user: { userId: string } | null) {
    return this.postsService.byId(id, user?.userId ?? null);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUserId() userId: string, @Body() dto: CreatePostDto) {
    return this.postsService.create(userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post('media')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (
        _req: Request,
        file: Express.Multer.File,
        cb: (error: any, acceptFile: boolean) => void,
      ) => {
        const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
        cb(ok ? null : new BadRequestException('Only JPEG, PNG, or WebP images are allowed'), ok);
      },
      storage: diskStorage({
        destination: (
          _req: Request,
          _file: Express.Multer.File,
          cb: (error: Error | null, destination: string) => void,
        ) => {
          const dir = join(process.cwd(), 'uploads', 'images');
          mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (
          _req: Request,
          file: Express.Multer.File,
          cb: (error: Error | null, filename: string) => void,
        ) => {
          const ext =
            file.mimetype === 'image/png'
              ? '.png'
              : file.mimetype === 'image/webp'
                ? '.webp'
                : '.jpg';
          cb(null, `${randomUUID()}${ext}`);
        },
      }),
    }),
  )
  createMedia(
    @CurrentUserId() userId: string,
    @Body() dto: CreateMediaPostDto,
    @UploadedFile() file: Express.Multer.File | undefined,
  ) {
    return this.postsService.createMedia(userId, dto, file);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/comments')
  addComment(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.postsService.addComment(id, userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/like')
  like(@Param('id') id: string, @CurrentUserId() userId: string, @Body() _dto: PostLikeDto) {
    return this.postsService.like(id, userId);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/like')
  unlike(@Param('id') id: string, @CurrentUserId() userId: string, @Body() _dto: PostLikeDto) {
    return this.postsService.unlike(id, userId);
  }
}
