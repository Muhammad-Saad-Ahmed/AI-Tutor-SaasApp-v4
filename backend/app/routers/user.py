from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone
import models
import auth
try:
    from .. import api_schemas as schemas
except (ImportError, ValueError):
    import api_schemas as schemas
from database import get_db
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/profile", tags=["User Profile"], redirect_slashes=False)

def check_subscription_expiry(user_id: int, db: Session):
    sub = db.query(models.Subscription).filter(models.Subscription.user_id == user_id).first()
    if sub and sub.plan_type == "pro" and sub.current_period_end:
        if datetime.now(timezone.utc) > sub.current_period_end:
            sub.plan_type = "free"
            sub.current_period_end = None
            
            # Reset usage limits to free tier
            usage = db.query(models.Usage).filter(models.Usage.user_id == user_id, models.Usage.feature_name == "ai_chat").first()
            if usage:
                usage.limit = 10 
            
            db.commit()
            logger.info(f"User {user_id} subscription expired and demoted to free.")

@router.get("")
async def get_profile(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    try:
        # Auto-check subscription expiry
        check_subscription_expiry(current_user.id, db)
        
        usage = db.query(models.Usage).filter(
            models.Usage.user_id == current_user.id,
            models.Usage.feature_name == "ai_chat"
        ).first()
        
        subscription = db.query(models.Subscription).filter(models.Subscription.user_id == current_user.id).first()
        plan = subscription.plan_type if subscription else "free"

        return {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "email": current_user.email,
            "phone_number": current_user.phone_number,
            "is_active": current_user.is_active,
            "created_at": current_user.created_at,
            "age": current_user.age,
            "preferred_subject": current_user.preferred_subject,
            "tutor_behavior": current_user.tutor_behavior,
            "is_admin": current_user.is_admin,
            "is_super_admin": current_user.is_super_admin,
            "usage_count": 0 if current_user.is_admin or plan == "pro" else (usage.count if usage else 0),
            "usage_limit": 999999 if current_user.is_admin or plan == "pro" else (usage.limit if usage else 10),
            "plan": plan
        }
    except Exception as e:
        logger.error(f"Error in get_profile: {str(e)}")
        print(f"DEBUG PROFILE ERROR: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/update")
async def update_profile(
    user_update: schemas.UserUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    if user_update.full_name:
        current_user.full_name = user_update.full_name
    if user_update.email:
        # Check if email is already taken by someone else
        existing = db.query(models.User).filter(models.User.email == user_update.email).first()
        if existing and existing.id != current_user.id:
            raise HTTPException(status_code=400, detail="Email already in use")
        current_user.email = user_update.email
    if user_update.phone_number:
        current_user.phone_number = user_update.phone_number
    if user_update.age:
        current_user.age = user_update.age
    
    db.commit()
    db.refresh(current_user)
    return {"message": "Profile updated successfully"}

@router.post("/preferences")
async def update_preferences(
    prefs: schemas.UserPreferences,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    current_user.preferred_subject = prefs.preferred_subject
    current_user.tutor_behavior = prefs.tutor_behavior
    db.commit()
    return {"message": "Preferences updated successfully"}
