import pytest
import pandas as pd
from app.utils.sample_datasets import SampleDataGenerator
from app.cleaning.profiler import DataProfiler
from app.cleaning.cleaner import DataCleaner

def test_data_profiling_and_score():
    df = SampleDataGenerator.generate_student_performance(300)
    profile = DataProfiler.profile_dataframe(df)

    assert profile['row_count'] > 300
    assert profile['missing_summary']['total_missing'] > 0
    assert profile['duplicate_summary']['duplicate_count'] >= 10
    assert 'final_exam_score' in profile['columns_profile']
    assert profile['quality_score'] < 100.0

def test_cleaning_workflow_integration(client, auth_headers):
    # 1. Create project explicitly
    p_res = client.post('/api/projects', headers=auth_headers, json={'title': 'Data Cleaning Verification Workspace'})
    proj_id = p_res.get_json()['project']['id']


    gen_res = client.post('/api/datasets/generate-synthetic', headers=auth_headers, json={
        'project_id': proj_id,
        'name': 'Data Cleaning Verification Set',
        'num_rows': 200,
        'missing_pct': 10.0,
        'outlier_pct': 5.0
    })
    print("GEN RES:", gen_res.get_json())
    assert gen_res.status_code == 201
    dataset = gen_res.get_json()['dataset']
    dataset_id = dataset['id']

    # 2. Fetch Profile
    prof_res = client.get(f'/api/cleaning/{dataset_id}/profile', headers=auth_headers)
    assert prof_res.status_code == 200
    profile_data = prof_res.get_json()['profile']
    assert 'quality_score' in profile_data

    # 3. Apply Cleaning Operations
    clean_res = client.post(f'/api/cleaning/{dataset_id}/clean', headers=auth_headers, json={
        'operations': [
            {'type': 'REMOVE_DUPLICATES'},
            {'type': 'FILL_MISSING', 'column': 'metric_A', 'params': {'strategy': 'mean'}},
            {'type': 'HANDLE_OUTLIERS', 'column': 'metric_A', 'params': {'action': 'clip'}}
        ]
    })
    assert clean_res.status_code == 200
    new_v = clean_res.get_json()['new_version']
    assert new_v['version_number'] == 2
    assert new_v['version_type'] == 'CLEAN'

    # 4. Verify cleaning logs
    logs_res = client.get(f'/api/cleaning/{dataset_id}/cleaning-logs', headers=auth_headers)
    assert logs_res.status_code == 200
    logs = logs_res.get_json()['logs']
    assert len(logs) >= 3
