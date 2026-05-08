import sys
import os

# Add the current directory to sys.path to allow absolute imports of local modules
current_dir = os.path.dirname(os.path.abspath(__file__))
if current_dir not in sys.path:
    sys.path.append(current_dir)

from sqlalchemy import text
from database import engine, Base
import models # Import models to ensure they are registered with Base

def init_db():
    print("Checking database connection...")
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
            print("Successfully connected to Neon DB.")
            
        print("Creating tables if they don't exist...")
        Base.metadata.create_all(bind=engine)
        print("Tables created successfully.")
        
        # Test Query
        with engine.connect() as conn:
            result = conn.execute(text("SELECT count(*) FROM users"))
            count = result.scalar()
            print(f"Test query complete. Current user count: {count}")
            print("\nDatabase is fully operational!")
            
    except Exception as e:
        print(f"Error initializing database: {e}")
        sys.exit(1)

if __name__ == "__main__":
    init_db()
