import os
from datetime import timedelta
from dotenv import load_dotenv

# Find root .env or backend/.env
basedir = os.path.abspath(os.path.dirname(__file__))
root_dir = os.path.abspath(os.path.join(basedir, '..', '..'))
load_dotenv(os.path.join(root_dir, '.env'))
load_dotenv(os.path.join(os.path.dirname(basedir), '.env'))

class Config:
    SECRET_KEY = os.getenv('SECRET_KEY', 'dataforge-dev-secret-key-2025')
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'dataforge-jwt-dev-secret-2025')
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(seconds=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 86400)))
    
    # DB configuration with flexible fallback
    DATABASE_URL = os.getenv('DATABASE_URL')
    if DATABASE_URL and DATABASE_URL.startswith('postgres://'):
        DATABASE_URL = DATABASE_URL.replace('postgres://', 'postgresql://', 1)
    
    # Default to sqlite in local directory if postgres is not explicitly active
    SQLITE_PATH = os.path.join(root_dir, 'dataforge.db')
    SQLALCHEMY_DATABASE_URI = DATABASE_URL or f'sqlite:///{SQLITE_PATH}'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Celery & Redis
    REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')
    CELERY_BROKER_URL = os.getenv('CELERY_BROKER_URL', REDIS_URL)
    CELERY_RESULT_BACKEND = os.getenv('CELERY_RESULT_BACKEND', REDIS_URL)
    
    # Storage Paths
    UPLOAD_DIRECTORY = os.getenv('UPLOAD_DIRECTORY', os.path.join(root_dir, 'data', 'raw'))
    PROCESSED_DIRECTORY = os.getenv('PROCESSED_DIRECTORY', os.path.join(root_dir, 'data', 'processed'))
    REPORTS_DIRECTORY = os.getenv('REPORTS_DIRECTORY', os.path.join(root_dir, 'reports'))
    TEMP_DIRECTORY = os.getenv('TEMP_DIRECTORY', os.path.join(root_dir, 'data', 'temporary'))
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_UPLOAD_SIZE', 524288000)) # 500 MB
    
    # Processing Engine Config
    DEFAULT_PROCESSING_MODE = os.getenv('DEFAULT_PROCESSING_MODE', 'auto')
    PANDAS_CHUNK_SIZE = int(os.getenv('PANDAS_CHUNK_SIZE', 50000))
    SPARK_AUTO_THRESHOLD_ROWS = int(os.getenv('SPARK_AUTO_THRESHOLD_ROWS', 500000))
    SPARK_APP_NAME = os.getenv('SPARK_APP_NAME', 'DataForgeAnalyticsEngine')
    SPARK_MASTER = os.getenv('SPARK_MASTER', 'local[*]')

    # CORS
    CORS_ORIGINS = os.getenv('CORS_ORIGINS', '*').split(',')

class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = 'sqlite:///:memory:'
    CELERY_ALWAYS_EAGER = True
