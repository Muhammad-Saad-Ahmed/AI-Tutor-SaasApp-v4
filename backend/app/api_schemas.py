import re
from typing import Optional
from pydantic import BaseModel, field_validator

# Custom regex for email validation to avoid any external library dependencies.
EMAIL_REGEX = re.compile(
    r"^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$"
)

def is_valid_email(email: str) -> bool:
    return bool(EMAIL_REGEX.match(email))

class UserSignup(BaseModel):
    full_name: str
    email: str
    phone_number: str
    password: str
    age: int = 18

    @field_validator('email')
    @classmethod
    def validate_email_field(cls, v: str) -> str:
        if not is_valid_email(v):
            raise ValueError('Invalid email format')
        return v.lower()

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
    email: str
    password: str

    @field_validator('email')
    @classmethod
    def validate_email_field(cls, v: str) -> str:
        if not is_valid_email(v):
            raise ValueError('Invalid email format')
        return v.lower()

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
    email: Optional[str] = None
    phone_number: Optional[str] = None
    age: Optional[int] = None

    @field_validator('email')
    @classmethod
    def validate_email_field(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not is_valid_email(v):
            raise ValueError('Invalid email format')
        return v.lower() if v else v

class AdminUpgradeUser(BaseModel):
    user_email: str
    plan_type: str = "pro"

    @field_validator('user_email')
    @classmethod
    def validate_email_field(cls, v: str) -> str:
        if not is_valid_email(v):
            raise ValueError('Invalid email format')
        return v.lower()

class PaymentVerification(BaseModel):
    purchase_token: str
    product_id: str
    package_name: str
