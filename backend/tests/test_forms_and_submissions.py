import pytest

def test_create_and_query_project(client, auth_headers):
    res = client.post('/api/projects', headers=auth_headers, json={
        'title': 'Epidemiological Field Study 2025',
        'description': 'Tracking viral transmission across rural communities.'
    })
    assert res.status_code == 201
    proj_id = res.get_json()['project']['id']

    list_res = client.get('/api/projects', headers=auth_headers)
    assert list_res.status_code == 200
    assert any(p['id'] == proj_id for p in list_res.get_json()['projects'])

def test_dynamic_form_creation_and_validation(client, auth_headers):
    # 1. Create project
    proj_res = client.post('/api/projects', headers=auth_headers, json={
        'title': 'Urban Mobility Study'
    })
    proj_id = proj_res.get_json()['project']['id']

    # 2. Create dynamic form with validation rules
    form_res = client.post('/api/forms', headers=auth_headers, json={
        'project_id': proj_id,
        'title': 'Commuter Travel Survey',
        'is_published': True,
        'fields': [
            {'name': 'commuter_name', 'label': 'Commuter Name', 'field_type': 'text', 'is_required': True},
            {'name': 'commute_minutes', 'label': 'Commute Time (Min)', 'field_type': 'number', 'is_required': True, 'validation_rules': {'min': 1, 'max': 300}},
            {'name': 'primary_mode', 'label': 'Primary Transit Mode', 'field_type': 'single_select', 'is_required': True, 'validation_rules': {'options': ['Subway', 'Bus', 'Bicycle', 'Walking', 'Private Vehicle']}},
            {'name': 'email', 'label': 'Contact Email', 'field_type': 'email', 'is_required': False}
        ]
    })
    assert form_res.status_code == 201
    form = form_res.get_json()['form']
    form_id = form['id']

    # 3. Test valid submission
    sub_res = client.post('/api/submissions', json={
        'form_id': form_id,
        'data': {
            'commuter_name': 'Sarah Connor',
            'commute_minutes': 45,
            'primary_mode': 'Subway',
            'email': 'sarah@example.com'
        }
    })
    assert sub_res.status_code == 201
    assert sub_res.get_json()['is_valid'] is True

    # 4. Test invalid submission (out-of-range number and bad email)
    bad_sub_res = client.post('/api/submissions', json={
        'form_id': form_id,
        'data': {
            'commuter_name': 'Bad Commuter',
            'commute_minutes': -15, # Invalid negative
            'primary_mode': 'Spaceship', # Invalid category
            'email': 'not-a-valid-email' # Invalid format
        }
    })
    assert bad_sub_res.status_code == 201
    assert bad_sub_res.get_json()['is_valid'] is False
    errors = bad_sub_res.get_json()['validation_errors']
    assert len(errors) >= 3

def test_offline_batch_sync(client, auth_headers):
    forms_res = client.get('/api/forms', headers=auth_headers)
    form_id = forms_res.get_json()['forms'][0]['id']


    sync_payload = {
        'submissions': [
            {
                'form_id': form_id,
                'client_submission_id': 'offline_uuid_001',
                'data': {'participant_name': 'Offline Worker A', 'age': 34, 'gender': 'Female', 'region': 'North District'}
            },
            {
                'form_id': form_id,
                'client_submission_id': 'offline_uuid_002',
                'data': {'participant_name': 'Offline Worker B', 'age': 41, 'gender': 'Male', 'region': 'East Suburbs'}
            }
        ]
    }

    res = client.post('/api/submissions/sync', json=sync_payload)
    assert res.status_code == 200
    data = res.get_json()
    assert data['synced_count'] == 2
