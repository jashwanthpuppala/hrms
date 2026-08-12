from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from typing import List

from app.db.database import get_db
from app.models.department import Department
from app.core.rbac import get_current_user
from app.models.user import User

router = APIRouter(prefix="/departments", tags=["Departments"])

@router.get("")
def list_departments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    depts = db.query(Department).order_by(Department.name.asc()).all()
    return [
        {
            "id": d.id,
            "name": d.name,
            "code": d.code,
            "description": d.description
        }
        for d in depts
    ]
