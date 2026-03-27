import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser, CurrentUserId } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { JwtOptionalAuthGuard } from '../auth/jwt-optional-auth.guard';
import { CreateCustomListDto } from './dto/create-custom-list.dto';
import { CreateCustomListItemDto } from './dto/create-custom-list-item.dto';
import { UpdateCustomListDto } from './dto/update-custom-list.dto';
import { UpdateCustomListItemDto } from './dto/update-custom-list-item.dto';
import { CustomListsService } from './custom-lists.service';

@Controller('custom-lists')
export class CustomListsController {
  constructor(private readonly customLists: CustomListsService) {}

  @Get(':id')
  @UseGuards(JwtOptionalAuthGuard)
  byId(@Param('id') id: string, @CurrentUser() user: { userId: string } | null) {
    return this.customLists.byId(id, user?.userId ?? null);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(@CurrentUserId() userId: string, @Body() dto: CreateCustomListDto) {
    return this.customLists.create(userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateCustomListDto,
  ) {
    return this.customLists.update(userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUserId() userId: string) {
    return this.customLists.remove(userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/items')
  addItem(
    @Param('id') id: string,
    @CurrentUserId() userId: string,
    @Body() dto: CreateCustomListItemDto,
  ) {
    return this.customLists.addItem(userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/items/:itemId')
  updateItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @CurrentUserId() userId: string,
    @Body() dto: UpdateCustomListItemDto,
  ) {
    return this.customLists.updateItem(userId, id, itemId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/items/:itemId')
  deleteItem(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @CurrentUserId() userId: string,
  ) {
    return this.customLists.deleteItem(userId, id, itemId);
  }
}
