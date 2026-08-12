from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.user import User
from app.core.security import verify_password, create_access_token
from app.core.rbac import get_current_user
from app.schemas.auth import LoginRequest, TokenResponse, UserResponse
from app.core.audit import log_audit_event

router = APIRouter(prefix="/auth", tags=["Authentication"])

def build_user_response(user: User) -> UserResponse:
    employee_id = user.employee.id if user.employee else None
    first_name = user.employee.first_name if user.employee else None
    last_name = user.employee.last_name if user.employee else None
    department_name = user.employee.department.name if user.employee and user.employee.department else None
    designation = user.employee.designation if user.employee else None

    return UserResponse(
        id=user.id,
        email=user.email,
        role=user.role.name,
        is_active=user.is_active,
        employee_id=employee_id,
        first_name=first_name,
        last_name=last_name,
        department_name=department_name,
        designation=designation
    )

@router.post("/login", response_model=TokenResponse)
def login(
    login_data: LoginRequest,
    db: Session = Depends(get_db)
):
    # Query database for user by email
    user = db.query(User).filter(User.email == login_data.email).first()

    # Validate user existence and password hash
    if not user or not verify_password(login_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    # Validate active status
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account has been deactivated"
        )

    # Issue JWT access token
    access_token = create_access_token(
        subject=user.id,
        role=user.role.name
    )

    # Log Audit Event
    log_audit_event(
        db=db,
        action="AUTH_LOGIN",
        resource_type="User",
        resource_id=str(user.id),
        details=f"User {user.email} (Role: {user.role.name}) logged in successfully.",
        user_id=user.id,
        user_email=user.email,
        status="SUCCESS"
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=build_user_response(user)
    )

@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return build_user_response(current_user)

@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    return {
        "status": "success",
        "message": f"User {current_user.email} logged out successfully"
    }
