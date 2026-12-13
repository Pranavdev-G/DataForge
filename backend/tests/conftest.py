import pytest
import os
import sys

# Ensure backend root in path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app
from app.config import TestConfig
from app.models import db, Role, User
from app.utils.seed import seed_initial_roles_and_admin

@pytest.fixture(scope='session')
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        seed_initial_roles_and_admin()
        yield app
        db.session.remove()
        db.drop_all()

@pytest.fixture
def client(app):
    return app.test_client()

@pytest.fixture
def auth_headers(client):
    # Login as admin to get valid token
    res = client.post('/api/auth/login', json={
        'email': 'admin@dataforge.io',
        'password': 'Admin1234!'
    })
    token = res.get_json()['token']
    return {'Authorization': f'Bearer {token}'}

@pytest.fixture
def researcher_headers(client):
    res = client.post('/api/auth/login', json={
        'email': 'researcher@dataforge.io',
        'password': 'Research1234!'
    })
    token = res.get_json()['token']
    return {'Authorization': f'Bearer {token}'}
