from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
import models
import auth
try:
    from .. import api_schemas as schemas
except (ImportError, ValueError):
    import api_schemas as schemas
from database import get_db
from config import config

router = APIRouter(tags=["Authentication"])

@router.post("/signup", status_code=status.HTTP_201_CREATED)
async def signup(user_data: schemas.UserSignup, db: Session = Depends(get_db)):
    # Check for both active and soft-deleted users
    db_user = db.query(models.User).filter(models.User.email == user_data.email).first()
    if db_user:
        if db_user.deleted_at:
            raise HTTPException(status_code=400, detail="Account is deactivated. Please contact support.")
        raise HTTPException(status_code=400, detail="You are already registered")
    
    hashed_password = auth.get_password_hash(user_data.password)
    new_user = models.User(
        full_name=user_data.full_name,
        email=user_data.email, 
        phone_number=user_data.phone_number,
        hashed_password=hashed_password,
        age=user_data.age
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    
    new_sub = models.Subscription(user_id=new_user.id, plan_type=models.PlanType.FREE.value)
    new_usage = models.Usage(user_id=new_user.id, feature_name="ai_chat", count=0, limit=10)
    
    db.add(new_sub)
    db.add(new_usage)
    db.commit()
    
    return {"message": "User created successfully", "user_id": new_user.id}

@router.post("/login", response_model=schemas.Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # Only allow active users
    user = db.query(models.User).filter(
        models.User.email == form_data.username,
        models.User.deleted_at == None
    ).first()
    
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=config.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/auth/google")
async def google_auth(db: Session = Depends(get_db)):
    # Functional Mock: Always logs in as a special Google user
    google_email = "google_user@gmail.com"
    user = db.query(models.User).filter(models.User.email == google_email).first()
    
    if not user:
        # Create user if doesn't exist
        hashed_password = auth.get_password_hash("google_social_login_secret")
        user = models.User(
            full_name="Google Explorer",
            email=google_email,
            phone_number="+0000000000",
            hashed_password=hashed_password
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        
        # Add basic subscription/usage
        new_sub = models.Subscription(user_id=user.id, plan_type=models.PlanType.FREE.value)
        new_usage = models.Usage(user_id=user.id, feature_name="ai_chat", count=0, limit=10)
        db.add(new_sub)
        db.add(new_usage)
        db.commit()

    access_token_expires = timedelta(minutes=config.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "message": "Logged in via Google"}
