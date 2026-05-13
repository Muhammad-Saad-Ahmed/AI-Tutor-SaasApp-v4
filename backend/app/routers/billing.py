from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta, timezone
import models
import auth
try:
    from .. import api_schemas as schemas
except (ImportError, ValueError):
    import api_schemas as schemas
from database import get_db
from config import config
import logging

from googleapiclient.discovery import build
from google.oauth2 import service_account

logger = logging.getLogger(__name__)

router = APIRouter(tags=["Billing & Subscriptions"])

@router.post("/verify-payment")
async def verify_payment(
    data: schemas.PaymentVerification,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    # 1. Prevent Token Reuse
    existing_sub = db.query(models.Subscription).filter(models.Subscription.purchase_token == data.purchase_token).first()
    if existing_sub:
        raise HTTPException(status_code=400, detail="This purchase token has already been used.")

    # 2. Verify with Google Play Developer API
    if not config.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON:
        # Mock verification for dev if no service account is set
        logger.warning("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON not set. Using mock verification.")
        is_valid = True
        expiry_time_ms = int((datetime.now(timezone.utc) + timedelta(days=30)).timestamp() * 1000)
    else:
        try:
            scopes = ['https://www.googleapis.com/auth/androidpublisher']
            credentials = service_account.Credentials.from_service_account_file(
                config.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON, scopes=scopes)
            service = build('androidpublisher', 'v3', credentials=credentials)
            
            # Use subscriptions.get for subscription products
            purchase = service.purchases().subscriptions().get(
                packageName=data.package_name,
                subscriptionId=data.product_id,
                token=data.purchase_token
            ).execute()
            
            # Check if purchase is valid (0 = active, 1 = canceled, etc.)
            if 'expiryTimeMillis' in purchase:
                expiry_time_ms = int(purchase['expiryTimeMillis'])
                is_valid = datetime.now(timezone.utc).timestamp() * 1000 < expiry_time_ms
            else:
                is_valid = False
        except Exception as e:
            logger.error(f"Google Play Verification failed: {str(e)}")
            raise HTTPException(status_code=400, detail=f"Verification failed: {str(e)}")

    if not is_valid:
        raise HTTPException(status_code=400, detail="Subscription is not active or has expired.")

    # 3. Update DB
    subscription = db.query(models.Subscription).filter(models.Subscription.user_id == current_user.id).first()
    if not subscription:
        subscription = models.Subscription(user_id=current_user.id)
        db.add(subscription)
    
    subscription.plan_type = "pro"
    subscription.status = "active"
    subscription.purchase_token = data.purchase_token
    subscription.current_period_end = datetime.fromtimestamp(expiry_time_ms / 1000.0, tz=timezone.utc)
    
    # Increase usage limits
    usage = db.query(models.Usage).filter(models.Usage.user_id == current_user.id, models.Usage.feature_name == "ai_chat").first()
    if usage:
        usage.limit = 1000000 
    
    db.commit()
    
    return {"message": "Payment verified! You are now a PRO member.", "plan": "pro", "expiry": subscription.current_period_end}

@router.post("/upgrade")
async def upgrade_plan(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(auth.get_current_user)
):
    subscription = db.query(models.Subscription).filter(models.Subscription.user_id == current_user.id).first()
    if not subscription:
        subscription = models.Subscription(user_id=current_user.id, plan_type="free")
        db.add(subscription)
    
    subscription.plan_type = "pro"
    subscription.status = "active"
    subscription.current_period_end = datetime.now(timezone.utc) + timedelta(days=30)
    db.commit()
    
    return {"message": "Successfully upgraded to PRO! You now have unlimited access for 30 days.", "plan": "pro"}
