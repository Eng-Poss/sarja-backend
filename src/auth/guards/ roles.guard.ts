import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { ROLES_KEY } from "../decorators/roles.decorator";
import { ErrorCode } from "src/common/errors/error-codes.enum";


@Injectable()
export class RolesGuard implements CanActivate{
    constructor (
        private readonly reflector : Reflector
    ){}
    canActivate(context: ExecutionContext): 
    boolean{
        
        const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
            ROLES_KEY, [
                context.getHandler(),
                context.getHandler()
            ]
        )
        if(!requiredRoles){
            return true;
        }
        const request = context.switchToHttp().getRequest()

        const user = request.user 

        if(!requiredRoles.includes(user.role)){
            throw new ForbiddenException({
                code: ErrorCode.INSUFFICIENT_PERMISSIONS,
                message: 'You do not have permission to perform this action',
            });
        }
        return true;
    
    }
}