import os
from flask import Blueprint, request, jsonify, send_file, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Dataset, DatasetVersion, Project, Report
from app.analytics.report_generator import PDFReportGenerator
from app.auth.security import role_required, log_audit

reports_bp = Blueprint('reports', __name__)

@reports_bp.route('', methods=['GET'])
@jwt_required()
def list_reports():
    project_id = request.args.get('project_id')
    dataset_id = request.args.get('dataset_id')

    query = Report.query
    if project_id:
        query = query.filter_by(project_id=project_id)
    if dataset_id:
        query = query.filter_by(dataset_id=dataset_id)

    reports = query.order_by(Report.created_at.desc()).all()
    return jsonify({
        'success': True,
        'reports': [r.to_dict() for r in reports]
    }), 200

@reports_bp.route('/<report_id>', methods=['GET'])
@jwt_required()
def get_report(report_id):
    report = Report.query.get(report_id)
    if not report:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Report not found'}}), 404

    return jsonify({
        'success': True,
        'report': report.to_dict()
    }), 200

@reports_bp.route('/generate', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def generate_report():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    dataset_id = data.get('dataset_id')
    title = data.get('title')
    version_id = data.get('version_id')

    if not dataset_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'dataset_id is required'}}), 400

    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset not found'}}), 404

    project = Project.query.get(dataset.project_id)
    target_v_id = version_id or dataset.current_version_id
    version = DatasetVersion.query.get(target_v_id)
    if not version:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Dataset version not found'}}), 404

    reports_dir = current_app.config['REPORTS_DIRECTORY']

    try:
        file_path, filename = PDFReportGenerator.generate_analytical_report(
            project=project,
            dataset=dataset,
            version=version,
            output_dir=reports_dir,
            title=title
        )

        report = Report(
            project_id=dataset.project_id,
            dataset_id=dataset.id,
            user_id=user_id,
            title=title or f"Analytical Report - {dataset.name} (v{version.version_number})",
            report_type='PDF',
            file_path=file_path,
            metadata_summary={
                'dataset_name': dataset.name,
                'version_number': version.version_number,
                'row_count': version.row_count,
                'column_count': version.column_count,
                'quality_score': version.quality_score,
                'filename': filename
            }
        )
        db.session.add(report)
        db.session.commit()

        log_audit('REPORT_GENERATED', 'Report', {'report_id': report.id, 'title': report.title}, user_id=user_id)

        return jsonify({
            'success': True,
            'message': 'PDF report generated successfully',
            'report': report.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': {'code': 'REPORT_GEN_ERROR', 'message': str(e)}}), 500

@reports_bp.route('/<report_id>/download', methods=['GET'])
@jwt_required()
def download_report(report_id):
    report = Report.query.get(report_id)
    if not report:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Report not found'}}), 404

    if not os.path.exists(report.file_path):
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Report file does not exist on disk'}}), 404

    download_name = report.metadata_summary.get('filename') if report.metadata_summary else os.path.basename(report.file_path)

    return send_file(
        report.file_path,
        as_attachment=True,
        download_name=download_name,
        mimetype='application/pdf'
    )
