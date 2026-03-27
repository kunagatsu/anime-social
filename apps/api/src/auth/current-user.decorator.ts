import { UnauthorizedException, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedRequestUser } from './jwt.strategy';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedRequestUser | null => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthenticatedRequestUser }>();
    return req.user ?? null;
  },
);

export const CurrentUserId = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const req = ctx.switchToHttp().getRequest<{ user?: AuthenticatedRequestUser }>();
    const userId = req.user?.userId;
    if (!userId) throw new UnauthorizedException();
    return userId;
  },
);
