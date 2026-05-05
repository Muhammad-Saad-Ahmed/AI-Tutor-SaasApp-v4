from database import engine
from sqlalchemy import text

def migrate():
    print("Starting manual migration...")
    try:
        with engine.connect() as conn:
            # Check if column exists
            conn.execute(text("ALTER TABLE subscriptions ADD COLUMN IF NOT EXISTS purchase_token VARCHAR"))
            conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ux_purchase_token ON subscriptions (purchase_token)"))
            conn.commit()
            print("Migration complete: purchase_token column added.")
    except Exception as e:
        print(f"Migration failed: {e}")

if __name__ == "__main__":
    migrate()
