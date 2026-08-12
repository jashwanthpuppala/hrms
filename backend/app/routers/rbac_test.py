from fastapi import APIRouter, Depends
from app.core.rbac import require_roles
from app.models.user import User

router = APIRouter(prefix="/rbac-test", tags=["RBAC Verification"])

@router.get("/admin-only")
def admin_only_endpoint(current_user: User = Depends(require_roles(["ADMIN"]))):
    return {
        "status": "success",
        "message": "Access granted to Admin-only resource",
        "user_email": current_user.email,
        "user_role": current_user.role.name
    }

@router.get("/hr-or-admin")
def hr_or_admin_endpoint(current_user: User = Depends(require_roles(["ADMIN", "HR"]))):
    return {
        "status": "success",
        "message": "Access granted to HR/Admin operational resource",
        "user_email": current_user.email,
        "user_role": current_user.role.name
    }

@router.get("/all-roles")
def all_roles_endpoint(current_user: User = Depends(require_roles(["ADMIN", "HR", "EMPLOYEE"]))):
    return {
        "status": "success",
        "message": "Access granted to general authenticated resource",
        "user_email": current_user.email,
        "user_role": current_user.role.name
    }
