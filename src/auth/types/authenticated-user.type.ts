import { UserRole, UserStatus } from "@prisma/client";

export type AuthenticatedUser = {
    id: string;
    role: UserRole;
    status: UserStatus;
};
