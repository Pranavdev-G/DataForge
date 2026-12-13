import pytest

def test_health_check(client):
    res = client.get('/api/health')
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    assert data['platform'] == 'DataForge'

def test_login_success(client):
    res = client.post('/api/auth/login', json={
        'email': 'admin@dataforge.io',
        'password': 'Admin1234!'
    })
    assert res.status_code == 200
    data = res.get_json()
    assert data['success'] is True
    assert 'token' in data
    assert data['user']['role'] == 'ADMIN'

def test_login_invalid_password(client):
    res = client.post('/api/auth/login', json={
        'email': 'admin@dataforge.io',
        'password': 'WrongPassword999!'
    })
    assert res.status_code == 401
    data = res.get_json()
    assert data['success'] is False

def test_register_new_user(client):
    res = client.post('/api/auth/register', json={
        'username': 'survey_analyst',
        'email': 'analyst@dataforge.io',
        'password': 'Password123!',
        'full_name': 'Survey Analyst Lead',
        'role': 'RESEARCHER'
    })
    assert res.status_code == 201
    data = res.get_json()
    assert data['success'] is True
    assert data['user']['username'] == 'survey_analyst'

def test_get_current_user_profile(client, auth_headers):
    res = client.get('/api/auth/me', headers=auth_headers)
    assert res.status_code == 200
    data = res.get_json()
    assert data['user']['email'] == 'admin@dataforge.io'
