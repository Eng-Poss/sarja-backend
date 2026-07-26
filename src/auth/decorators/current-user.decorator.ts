import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { CurrentUserData } from '../types/current-user.type';

export const CurrentUser = createParamDecorator(
(
    data: keyof CurrentUserData | undefined,
    ctx: ExecutionContext,
) => {
    const request = ctx.switchToHttp().getRequest();

    if (data) {
    return request.user?.[data];
    }

    return request.user;
    },
);