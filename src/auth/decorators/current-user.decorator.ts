import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { CurrentUserData } from '../types/current-user.type';

type RequestWithUser = Request & { user?: CurrentUserData };

export const CurrentUser = createParamDecorator(
  (
    data: keyof CurrentUserData | undefined,
    ctx: ExecutionContext,
  ): CurrentUserData | CurrentUserData[keyof CurrentUserData] | undefined => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();

    if (data) {
      return request.user?.[data];
    }

    return request.user;
  },
);
