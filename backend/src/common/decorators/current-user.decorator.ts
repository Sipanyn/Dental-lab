import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { User } from '@prisma/client';

export interface CurrentUser {
  id: string;
  email: string;
  role: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof CurrentUser | undefined, ctx: ExecutionContext): CurrentUser | string | null => {
    const request = ctx.switchToHttp().getRequest();
    const user: CurrentUser = request.user;
    if (!user) {
      return null;
    }
    return data ? user[data] : user;
  },
);

export { User };
