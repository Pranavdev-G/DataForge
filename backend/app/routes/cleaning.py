from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Dataset, DatasetVersion, CleaningLog
from app.services.dataset_service import DatasetService
from app.cleaning.profiler import DataProfiler
from app.cleaning.cleaner import DataCleaner
from app.auth.security import role_required, log_audit

cleaning_bp = Blueprint('cleaning', __name__)

@cleaning_bp.route('/<dataset_id>/profile', methods=['GET'])
@jwt_required()
def get_dataset_profile(dataset_id):
    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    version_id = request.args.get('version_id', dataset.current_version_id)
    version = DatasetVersion.query.get(version_id)
    if not version or version.dataset_id != dataset.id:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Version not found'}}), 404

    # If profile already cached on version, return it directly
    if version.profile_summary and len(version.profile_summary.keys()) > 0:
        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version_id': version.id,
            'version_number': version.version_number,
            'profile': version.profile_summary
        }), 200

    # Otherwise compute profile on the fly and cache it
    try:
        df = DatasetService.load_dataframe(version.file_path, version.file_format)
        profile = DataProfiler.profile_dataframe(df)

        version.profile_summary = profile
        version.quality_score = profile.get('quality_score', 100.0)
        db.session.commit()

        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version_id': version.id,
            'version_number': version.version_number,
            'profile': profile
        }), 200

    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'PROFILING_ERROR', 'message': str(e)}}), 500

@cleaning_bp.route('/<dataset_id>/clean', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def apply_cleaning(dataset_id):
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    operations = data.get('operations', [])

    if not operations:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'No cleaning operations provided'}}), 400

    try:
        new_version, logs = DataCleaner.apply_cleaning_operations(dataset_id, user_id, operations)
        log_audit('DATASET_CLEANED', 'Dataset', {'dataset_id': dataset_id, 'new_version': new_version.version_number, 'ops_count': len(operations)}, user_id=user_id)

        return jsonify({
            'success': True,
            'message': f"Applied {len(operations)} cleaning operations successfully. Created Version {new_version.version_number}.",
            'new_version': new_version.to_dict(),
            'applied_operations': logs
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': {'code': 'CLEANING_ERROR', 'message': str(e)}}), 400

@cleaning_bp.route('/<dataset_id>/cleaning-logs', methods=['GET'])
@jwt_required()
def get_cleaning_logs(dataset_id):
    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    logs = CleaningLog.query.filter_by(dataset_id=dataset_id).order_by(CleaningLog.created_at.desc()).all()
    return jsonify({
        'success': True,
        'dataset_id': dataset_id,
        'logs': [l.to_dict() for l in logs]
    }), 200
