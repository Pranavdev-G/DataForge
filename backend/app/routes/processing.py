from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Dataset, DatasetVersion, ProcessingJob
from app.processing.chunk_processor import ChunkProcessor
from app.processing.spark_engine import SparkProcessingEngine
from app.auth.security import role_required, log_audit

processing_bp = Blueprint('processing', __name__)

@processing_bp.route('/jobs', methods=['GET'])
@jwt_required()
def list_jobs():
    dataset_id = request.args.get('dataset_id')
    query = ProcessingJob.query
    if dataset_id:
        query = query.filter_by(dataset_id=dataset_id)

    jobs = query.order_by(ProcessingJob.created_at.desc()).limit(100).all()
    return jsonify({
        'success': True,
        'jobs': [j.to_dict() for j in jobs]
    }), 200

@processing_bp.route('/jobs/<job_id>', methods=['GET'])
@jwt_required()
def get_job_status(job_id):
    job = ProcessingJob.query.get(job_id)
    if not job:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Processing job not found'}}), 404

    return jsonify({
        'success': True,
        'job': job.to_dict()
    }), 200

@processing_bp.route('/chunk-process', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def run_chunk_process():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    dataset_id = data.get('dataset_id')
    chunk_size = int(data.get('chunk_size', 50000))

    if not dataset_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'dataset_id is required'}}), 400

    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    version = DatasetVersion.query.get(dataset.current_version_id)
    if not version:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset version not found'}}), 404

    # Create Job record
    job = ProcessingJob(
        dataset_id=dataset.id,
        user_id=user_id,
        job_type='CHUNK_PROCESS',
        processing_engine='PANDAS_STREAM',
        status='PROCESSING',
        progress_percentage=0.0,
        started_at=datetime.now(timezone.utc)
    )
    db.session.add(job)
    db.session.commit()

    try:
        results = ChunkProcessor.process_large_csv(
            file_path=dataset.raw_file_path or version.file_path,
            chunk_size=chunk_size
        )

        job.status = 'COMPLETED'
        job.progress_percentage = 100.0
        job.metrics = results
        job.completed_at = datetime.now(timezone.utc)
        db.session.commit()

        log_audit('CHUNK_PROCESS_COMPLETED', 'ProcessingJob', {'job_id': job.id, 'rows': results.get('total_rows_processed')}, user_id=user_id)

        return jsonify({
            'success': True,
            'job': job.to_dict(),
            'metrics': results
        }), 200

    except Exception as e:
        job.status = 'FAILED'
        job.error_message = str(e)
        job.completed_at = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify({'success': False, 'error': {'code': 'PROCESSING_ERROR', 'message': str(e)}}), 500

@processing_bp.route('/spark-process', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def run_spark_process():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    dataset_id = data.get('dataset_id')
    group_by_col = data.get('group_by_col')
    agg_col = data.get('agg_col')

    if not dataset_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'dataset_id is required'}}), 400

    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    version = DatasetVersion.query.get(dataset.current_version_id)
    if not version:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset version not found'}}), 404

    job = ProcessingJob(
        dataset_id=dataset.id,
        user_id=user_id,
        job_type='SPARK_AGGREGATION',
        processing_engine='PYSPARK',
        status='PROCESSING',
        progress_percentage=0.0,
        started_at=datetime.now(timezone.utc)
    )
    db.session.add(job)
    db.session.commit()

    try:
        results = SparkProcessingEngine.process_dataset(
            file_path=version.file_path,
            group_by_col=group_by_col,
            agg_col=agg_col
        )

        job.status = 'COMPLETED'
        job.progress_percentage = 100.0
        job.metrics = results
        job.completed_at = datetime.now(timezone.utc)
        db.session.commit()

        log_audit('SPARK_PROCESS_COMPLETED', 'ProcessingJob', {'job_id': job.id, 'engine': results.get('engine')}, user_id=user_id)

        return jsonify({
            'success': True,
            'job': job.to_dict(),
            'metrics': results
        }), 200

    except Exception as e:
        job.status = 'FAILED'
        job.error_message = str(e)
        job.completed_at = datetime.now(timezone.utc)
        db.session.commit()
        return jsonify({'success': False, 'error': {'code': 'PROCESSING_ERROR', 'message': str(e)}}), 500
