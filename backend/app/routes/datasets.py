import os
from flask import Blueprint, request, jsonify, send_file, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from werkzeug.utils import secure_filename
from app.models import db, Dataset, DatasetVersion, Project, User
from app.services.dataset_service import DatasetService
from app.auth.security import role_required, log_audit

datasets_bp = Blueprint('datasets', __name__)

@datasets_bp.route('', methods=['GET'])
@jwt_required()
def list_datasets():
    project_id = request.args.get('project_id')
    query = Dataset.query
    if project_id:
        query = query.filter_by(project_id=project_id)

    datasets = query.order_by(Dataset.updated_at.desc()).all()
    return jsonify({
        'success': True,
        'datasets': [d.to_dict() for d in datasets]
    }), 200

@datasets_bp.route('/<dataset_id>', methods=['GET'])
@jwt_required()
def get_dataset(dataset_id):
    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    data = dataset.to_dict()
    data['versions'] = [v.to_dict() for v in dataset.versions]
    return jsonify({
        'success': True,
        'dataset': data
    }), 200

@datasets_bp.route('/upload', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def upload_dataset():
    user_id = get_jwt_identity()

    if 'file' not in request.files:
        return jsonify({'success': False, 'error': {'code': 'FILE_MISSING', 'message': 'No file uploaded in request'}}), 400

    file = request.files['file']
    if not file or file.filename == '':
        return jsonify({'success': False, 'error': {'code': 'FILE_EMPTY', 'message': 'Empty file selected'}}), 400

    project_id = request.form.get('project_id')
    name = request.form.get('name', file.filename.rsplit('.', 1)[0]).strip()
    description = request.form.get('description', '').strip()

    if not project_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'project_id is required'}}), 400

    project = Project.query.get(project_id)
    if not project:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Project not found'}}), 404

    safe_name = secure_filename(file.filename)

    try:
        dataset, v1 = DatasetService.create_dataset_from_file(
            project_id=project_id,
            user_id=user_id,
            name=name,
            description=description,
            file_obj=file,
            filename=safe_name
        )
        log_audit('DATASET_UPLOADED', 'Dataset', {'dataset_id': dataset.id, 'rows': dataset.row_count}, user_id=user_id)

        return jsonify({
            'success': True,
            'message': 'Dataset uploaded and initialized successfully',
            'dataset': dataset.to_dict(),
            'version': v1.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': {'code': 'INGESTION_ERROR', 'message': str(e)}}), 400

@datasets_bp.route('/from-form', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def create_from_form():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    form_id = data.get('form_id')
    dataset_name = data.get('name')

    if not form_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'form_id is required'}}), 400

    try:
        dataset = DatasetService.create_dataset_from_form_submissions(form_id, user_id, dataset_name)
        log_audit('DATASET_FROM_FORM', 'Dataset', {'dataset_id': dataset.id, 'form_id': form_id}, user_id=user_id)
        return jsonify({
            'success': True,
            'message': 'Dataset generated successfully from submissions',
            'dataset': dataset.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': {'code': 'INGESTION_ERROR', 'message': str(e)}}), 400

@datasets_bp.route('/<dataset_id>/records', methods=['GET'])
@jwt_required()
def get_dataset_records(dataset_id):
    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    version_id = request.args.get('version_id', dataset.current_version_id)
    version = DatasetVersion.query.get(version_id)
    if not version or version.dataset_id != dataset.id:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset version not found'}}), 404

    page = int(request.args.get('page', 1))
    limit = min(int(request.args.get('limit', 50)), 500)
    sort_by = request.args.get('sort_by')
    sort_dir = request.args.get('sort_dir', 'asc')
    search = request.args.get('search')

    try:
        data = DatasetService.get_paginated_records(
            version=version,
            page=page,
            limit=limit,
            sort_by=sort_by,
            sort_dir=sort_dir,
            search=search
        )
        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version': version.to_dict(),
            **data
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'READ_ERROR', 'message': str(e)}}), 500

@datasets_bp.route('/generate-synthetic', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def generate_synthetic_dataset():
    from app.utils.sample_datasets import SampleDataGenerator
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    project_id = data.get('project_id')
    name = data.get('name', 'Synthetic Large Benchmark Dataset').strip()
    num_rows = int(data.get('num_rows', 5000))
    num_numerical = int(data.get('num_numerical', 5))
    num_categorical = int(data.get('num_categorical', 3))
    missing_pct = float(data.get('missing_pct', 5.0))
    outlier_pct = float(data.get('outlier_pct', 2.0))

    if not project_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'project_id is required'}}), 400

    project = Project.query.get(project_id)
    if not project:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Project not found'}}), 404

    try:
        df = SampleDataGenerator.generate_scalable_synthetic_dataset(
            num_rows=num_rows,
            num_numerical=num_numerical,
            num_categorical=num_categorical,
            missing_pct=missing_pct,
            outlier_pct=outlier_pct
        )

        import uuid
        proc_dir = current_app.config['PROCESSED_DIRECTORY']
        dataset_id = str(uuid.uuid4())
        v1_filename = f"{dataset_id}_v1_raw.parquet"
        v1_path = os.path.join(proc_dir, v1_filename)

        DatasetService.save_dataframe_as_parquet(df, v1_path)
        row_count, col_count = df.shape
        cols_meta = DatasetService.extract_columns_metadata(df)

        dataset = Dataset(
            id=dataset_id,
            project_id=project.id,
            user_id=user_id,
            name=name,
            description=f"Synthetic benchmark dataset generated with {num_rows:,} rows, {num_numerical} numerical cols, and {num_categorical} categorical cols.",
            source_type='SYNTHETIC',
            raw_file_path=v1_path,
            file_format='parquet',
            row_count=row_count,
            column_count=col_count,
            file_size_bytes=os.path.getsize(v1_path),
            columns_metadata=cols_meta
        )
        db.session.add(dataset)
        db.session.commit()

        v1_id = str(uuid.uuid4())
        v1 = DatasetVersion(
            id=v1_id,
            dataset_id=dataset.id,
            version_number=1,
            version_type='RAW',
            file_path=v1_path,
            file_format='parquet',
            row_count=row_count,
            column_count=col_count,
            file_size_bytes=os.path.getsize(v1_path)
        )
        db.session.add(v1)
        dataset.current_version_id = v1.id
        db.session.commit()


        log_audit('SYNTHETIC_DATASET_GENERATED', 'Dataset', {'dataset_id': dataset.id, 'rows': num_rows}, user_id=user_id)

        return jsonify({
            'success': True,
            'message': f"Synthetic benchmark dataset with {num_rows:,} rows generated successfully.",
            'dataset': dataset.to_dict(),
            'version': v1.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': {'code': 'GENERATION_ERROR', 'message': str(e)}}), 500

@datasets_bp.route('/<dataset_id>/download', methods=['GET'])
@jwt_required()
def download_dataset_file(dataset_id):
    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    version_id = request.args.get('version_id', dataset.current_version_id)
    version = DatasetVersion.query.get(version_id)
    if not version or not os.path.exists(version.file_path):
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'File not found on storage'}}), 404

    return send_file(
        version.file_path,
        as_attachment=True,
        download_name=f"{dataset.name}_v{version.version_number}.parquet"
    )

