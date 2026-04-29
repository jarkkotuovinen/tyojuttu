import json
import boto3
from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session
from typing import Generator
from .config import settings

# Get database credentials from Secrets Manager if running on AWS
def get_db_credentials():
    """Get database credentials from AWS Secrets Manager"""
    if settings.DB_SECRET_ARN:
        try:
            client = boto3.client('secretsmanager', region_name=settings.AWS_REGION)
            response = client.get_secret_value(SecretId=settings.DB_SECRET_ARN)
            secret = json.loads(response['SecretString'])
            return secret['username'], secret['password']
        except Exception as e:
            print(f"Error fetching secrets: {e}")
            return None, None
    return settings.DB_USER, settings.DB_PASSWORD

# Initialize database URL
username, password = get_db_credentials()
if username and password:
    DATABASE_URL = f"postgresql://{username}:{password}@{settings.DB_ENDPOINT}:{settings.DB_PORT}/{settings.DB_NAME}"
else:
    DATABASE_URL = settings.DATABASE_URL

# Create SQLAlchemy engine
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
    pool_recycle=3600,
    echo=settings.ENVIRONMENT == "dev",
)

# Create SessionLocal class
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create Base class for models
Base = declarative_base()


def get_db() -> Generator[Session, None, None]:
    """Dependency to get database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
