import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Load environment variables from .env files
load_dotenv()
backend_env_path = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env")
if os.path.exists(backend_env_path):
    load_dotenv(backend_env_path)

DATABASE_URL = os.getenv("DATABASE_URL") or "sqlite:///./evidenroute.db"

# Standardize legacy postgres:// prefix for SQLAlchemy
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

# SQLite-specific connect args
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,  # Ensure dead connections are refreshed automatically
    pool_recycle=300,    # Recycle connections after 5 minutes (ideal for Neon pooler)
    echo=False,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """
    FastAPI dependency that provides a transactional database session per request.
    Ensures session is cleanly closed on exit.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Initializes database tables defined in the SQLAlchemy models.
    """
    # Import models here so that they register on Base.metadata before creating tables
    try:
        import backend.app.database.models  # noqa: F401
    except ImportError:
        import app.database.models  # noqa: F401
    Base.metadata.create_all(bind=engine)
