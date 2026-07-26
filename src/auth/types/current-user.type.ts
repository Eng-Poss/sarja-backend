import { UserRole, UserStatus } from '@prisma/client';

export interface CurrentUserData {
    sub: string;
    phone: string;
    role: UserRole;
    status: UserStatus;
}