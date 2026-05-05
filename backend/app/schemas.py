import re
from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional

class UserSignup(BaseModel):
    full_name: str
    email: EmailStr
    phone_number: str
    password: str
    age: int = 18

    @field_validator('password')
    @classmethod
    def password_complexity(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not re.search(r"\d", v):
            raise ValueError('Password must contain at least one digit')
        if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", v):
            raise ValueError('Password must contain at least one special character')
        return v

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class UserPreferences(BaseModel):
    preferred_subject: str
    tutor_behavior: str

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    age: Optional[int] = None

class AdminUpgradeUser(BaseModel):
    user_email: EmailStr
    plan_type: str = "pro"

class PaymentVerification(BaseModel):
    purchase_token: str
    product_id: str
    package_name: str
