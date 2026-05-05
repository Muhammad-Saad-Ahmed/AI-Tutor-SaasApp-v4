from database import SessionLocal
from models import User

def set_super_admin(email: str):
    db = SessionLocal()
    user = db.query(User).filter(User.email == email).first()
    if user:
        user.is_admin = True
        user.is_super_admin = True
        db.commit()
        print(f"SUCCESS: {email} is now Super Admin.")
    else:
        print(f"ERROR: User {email} not found.")

if __name__ == "__main__":
    set_super_admin("msaad.tcs@gmail.com")
