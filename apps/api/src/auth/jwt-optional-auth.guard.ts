import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtOptionalAuthGuard extends AuthGuard('jwt') {
  // If there is no Authorization header, treat the user as unauthenticated.
  // If a token is present but invalid, we still return 401 to surface errors.
  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<{ headers?: any }>();
    const authHeader = req?.headers?.authorization;
    if (!authHeader) return null;
    return super.handleRequest(err, user, info, context);
  }
}
