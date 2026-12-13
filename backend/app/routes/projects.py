from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Project, ProjectMember, User, Form, Dataset
from app.auth.security import role_required, log_audit

projects_bp = Blueprint('projects', __name__)

@projects_bp.route('', methods=['GET'])
@jwt_required()
def list_projects():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    user_role = user.role.name if user and user.role else 'VIEWER'

    if user_role == 'ADMIN':
        projects = Project.query.order_by(Project.updated_at.desc()).all()
    else:
        # User is owner or a member
        member_proj_ids = [m.project_id for m in ProjectMember.query.filter_by(user_id=user_id).all()]
        projects = Project.query.filter(
            (Project.owner_id == user_id) | (Project.id.in_(member_proj_ids))
        ).order_by(Project.updated_at.desc()).all()

    return jsonify({
        'success': True,
        'projects': [p.to_dict() for p in projects]
    }), 200

@projects_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def create_project():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()

    if not title:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Project title is required'}}), 400

    project = Project(
        title=title,
        description=description,
        owner_id=user_id,
        status='ACTIVE'
    )
    db.session.add(project)
    db.session.commit()

    log_audit('PROJECT_CREATED', 'Project', {'project_id': project.id, 'title': title}, user_id=user_id)

    return jsonify({
        'success': True,
        'message': 'Project created successfully',
        'project': project.to_dict()
    }), 201

@projects_bp.route('/<project_id>', methods=['GET'])
@jwt_required()
def get_project(project_id):
    project = Project.query.get(project_id)
    if not project:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Project not found'}}), 404

    data = project.to_dict()
    data['forms'] = [f.to_dict(include_fields=False) for f in project.forms]
    data['datasets'] = [d.to_dict() for d in project.datasets]
    data['reports'] = [r.to_dict() for r in project.reports]

    return jsonify({
        'success': True,
        'project': data
    }), 200

@projects_bp.route('/<project_id>', methods=['PUT'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def update_project(project_id):
    user_id = get_jwt_identity()
    project = Project.query.get(project_id)
    if not project:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Project not found'}}), 404

    data = request.get_json() or {}
    if 'title' in data and data['title'].strip():
        project.title = data['title'].strip()
    if 'description' in data:
        project.description = data['description']
    if 'status' in data:
        project.status = data['status']

    db.session.commit()
    log_audit('PROJECT_UPDATED', 'Project', {'project_id': project.id}, user_id=user_id)

    return jsonify({
        'success': True,
        'message': 'Project updated successfully',
        'project': project.to_dict()
    }), 200

@projects_bp.route('/<project_id>', methods=['DELETE'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def delete_project(project_id):
    user_id = get_jwt_identity()
    project = Project.query.get(project_id)
    if not project:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Project not found'}}), 404

    db.session.delete(project)
    db.session.commit()
    log_audit('PROJECT_DELETED', 'Project', {'project_id': project_id, 'title': project.title}, user_id=user_id)

    return jsonify({
        'success': True,
        'message': 'Project deleted successfully'
    }), 200
