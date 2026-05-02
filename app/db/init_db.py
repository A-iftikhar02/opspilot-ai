"""
Utility script to initialize the database tables.
NOTE: In development/production, Alembic migrations are preferred for 
schema management. Use this script only for quick local setup.
"""
from app.db.session import engine
from app.db.base import Base

# Import all models here to ensure they're registered on Base
from app.models.ticket import Ticket

def init_db():
    """ Creates all tables in the database. Equivalent to `alembic upgrade head`
    for the first run, but does not track migration history. """
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully.")

if __name__ == "__main__":
    init_db()
