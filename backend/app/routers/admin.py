from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
import models
import auth
try:
    from .. import api_schemas as schemas
except (ImportError, ValueError):
    import api_schemas as schemas
from database import get_db

router = APIRouter(prefix="/admin", tags=["Admin"])

# --- ADMIN DEPENDENCY ---
def get_admin_user(current_user: models.User = Depends(auth.get_current_user)):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin protocol required. Access denied.")
    return current_user

def get_super_admin_user(current_user: models.User = Depends(auth.get_current_user)):
    if not current_user.is_super_admin:
        raise HTTPException(status_code=403, detail="Super Admin protocol required. Access denied.")
    return current_user

@router.post("/upgrade-user")
async def upgrade_user(data: schemas.AdminUpgradeUser, db: Session = Depends(get_db), admin: models.User = Depends(get_super_admin_user)):
    user = db.query(models.User).filter(models.User.email == data.user_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    sub = db.query(models.Subscription).filter(models.Subscription.user_id == user.id).first()
    if not sub:
        sub = models.Subscription(user_id=user.id, plan_type=data.plan_type)
        db.add(sub)
    else:
        sub.plan_type = data.plan_type
        sub.status = "active"
    
    # Set expiry and limits based on plan type
    usage = db.query(models.Usage).filter(models.Usage.user_id == user.id, models.Usage.feature_name == "ai_chat").first()
    
    if data.plan_type == "pro":
        sub.current_period_end = datetime.now(timezone.utc) + timedelta(days=30)
        if usage:
            usage.limit = 1000000 
    else:
        sub.current_period_end = None # Free plan has no expiry
        if usage:
            usage.limit = 10 # Reset to free tier limit
    
    db.commit()
    return {"message": f"User {data.user_email} upgraded to {data.plan_type} for 30 days"}

@router.get("/stats")
async def get_admin_stats(db: Session = Depends(get_db), admin: models.User = Depends(get_admin_user)):
    total_users = db.query(models.User).count()
    pro_users = db.query(models.Subscription).filter(models.Subscription.plan_type == "pro").count()
    total_messages = db.query(models.ChatMessage).count()
    revenue = pro_users * 25

    return {
        "total_users": total_users,
        "pro_users": pro_users,
        "total_messages": total_messages,
        "revenue": revenue
    }

@router.get("/users")
async def list_users(db: Session = Depends(get_db), admin: models.User = Depends(get_admin_user)):
    users = db.query(models.User).order_by(models.User.id).all()
    user_list = []
    for u in users:
        sub = db.query(models.Subscription).filter(models.Subscription.user_id == u.id).first()
        usage = db.query(models.Usage).filter(models.Usage.user_id == u.id, models.Usage.feature_name == "ai_chat").first()
        user_list.append({
            "id": u.id,
            "full_name": u.full_name,
            "email": u.email,
            "is_admin": u.is_admin,
            "is_super_admin": u.is_super_admin,
            "plan": sub.plan_type if sub else "free",
            "usage": f"{usage.count}/{usage.limit}" if usage else "0/10"
        })
    return user_list

@router.delete("/user/{user_id}")
async def delete_user(user_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_admin_user)):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot self-terminate admin account.")
    
    user_to_delete = db.query(models.User).filter(models.User.id == user_id).first()
    if not user_to_delete:
        raise HTTPException(status_code=404, detail="Subject not found.")
    
    # Security Check: Only Super Admin can delete other admins
    if user_to_delete.is_admin and not admin.is_super_admin:
        raise HTTPException(status_code=403, detail="Super Admin clearance required to terminate another Admin.")

    if admin.is_super_admin:
        # Hard Delete: Completely remove from database
        db.delete(user_to_delete)
        db.commit()
        return {"message": "User and all neural records permanently purged from the core database."}
    else:
        # Soft Delete: Just deactivate
        user_to_delete.deleted_at = datetime.now(timezone.utc)
        user_to_delete.is_active = False
        db.commit()
        return {"message": "User deactivated and neural data archived (Soft Delete)."}

@router.post("/toggle-admin/{user_id}")
async def toggle_admin(user_id: int, db: Session = Depends(get_db), admin: models.User = Depends(get_admin_user)):
    # Only Super Admin can toggle admin status
    if not admin.is_super_admin:
        raise HTTPException(status_code=403, detail="Super Admin clearance required for privilege escalation.")

    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Subject not found.")
    
    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot demote yourself.")

    user.is_admin = not user.is_admin
    db.commit()
    return {"message": f"Agent {user.email} admin status: {user.is_admin}", "is_admin": user.is_admin}
