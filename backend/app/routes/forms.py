from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Form, FormField, Project, User
from app.auth.security import role_required, log_audit

forms_bp = Blueprint('forms', __name__)

@forms_bp.route('', methods=['GET'])
@jwt_required()
def list_forms():
    project_id = request.args.get('project_id')
    published_only = request.args.get('published_only', 'false').lower() == 'true'

    query = Form.query
    if project_id:
        query = query.filter_by(project_id=project_id)
    if published_only:
        query = query.filter_by(is_published=True, is_archived=False)

    forms = query.order_by(Form.created_at.desc()).all()
    return jsonify({
        'success': True,
        'forms': [f.to_dict(include_fields=False) for f in forms]
    }), 200

@forms_bp.route('/<form_id>', methods=['GET'])
@jwt_required()
def get_form(form_id):
    form = Form.query.get(form_id)
    if not form:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Form not found'}}), 404

    return jsonify({
        'success': True,
        'form': form.to_dict(include_fields=True)
    }), 200

@forms_bp.route('', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def create_form():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    project_id = data.get('project_id')
    title = data.get('title', '').strip()
    description = data.get('description', '').strip()
    fields_data = data.get('fields', [])

    if not project_id or not title:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'project_id and title are required'}}), 400

    project = Project.query.get(project_id)
    if not project:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Project not found'}}), 404

    form = Form(
        project_id=project_id,
        title=title,
        description=description,
        is_published=data.get('is_published', False)
    )
    db.session.add(form)
    db.session.commit()

    # Add dynamic fields
    for idx, f_item in enumerate(fields_data):
        field = FormField(
            form_id=form.id,
            name=f_item.get('name', f'field_{idx+1}').strip().lower().replace(' ', '_'),
            label=f_item.get('label', f'Field {idx+1}'),
            field_type=f_item.get('field_type', 'text').lower(),
            is_required=f_item.get('is_required', False),
            validation_rules=f_item.get('validation_rules', {}),
            order_index=idx + 1
        )
        db.session.add(field)

    db.session.commit()
    log_audit('FORM_CREATED', 'Form', {'form_id': form.id, 'title': title}, user_id=user_id)

    return jsonify({
        'success': True,
        'message': 'Form created successfully',
        'form': form.to_dict(include_fields=True)
    }), 201

@forms_bp.route('/<form_id>', methods=['PUT'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def update_form(form_id):
    user_id = get_jwt_identity()
    form = Form.query.get(form_id)
    if not form:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Form not found'}}), 404

    data = request.get_json() or {}
    if 'title' in data and data['title'].strip():
        form.title = data['title'].strip()
    if 'description' in data:
        form.description = data['description']
    if 'is_published' in data:
        form.is_published = data['is_published']
    if 'is_archived' in data:
        form.is_archived = data['is_archived']

    # Update fields if provided
    if 'fields' in data:
        FormField.query.filter_by(form_id=form.id).delete()
        for idx, f_item in enumerate(data['fields']):
            field = FormField(
                form_id=form.id,
                name=f_item.get('name', f'field_{idx+1}').strip().lower().replace(' ', '_'),
                label=f_item.get('label', f'Field {idx+1}'),
                field_type=f_item.get('field_type', 'text').lower(),
                is_required=f_item.get('is_required', False),
                validation_rules=f_item.get('validation_rules', {}),
                order_index=idx + 1
            )
            db.session.add(field)
        form.version += 1

    db.session.commit()
    log_audit('FORM_UPDATED', 'Form', {'form_id': form.id, 'version': form.version}, user_id=user_id)

    return jsonify({
        'success': True,
        'message': 'Form updated successfully',
        'form': form.to_dict(include_fields=True)
    }), 200

@forms_bp.route('/<form_id>/publish', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def publish_form(form_id):
    user_id = get_jwt_identity()
    form = Form.query.get(form_id)
    if not form:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Form not found'}}), 404

    form.is_published = True
    form.is_archived = False
    db.session.commit()

    log_audit('FORM_PUBLISHED', 'Form', {'form_id': form.id}, user_id=user_id)
    return jsonify({'success': True, 'message': 'Form published successfully', 'form': form.to_dict()}), 200

@forms_bp.route('/<form_id>/archive', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def archive_form(form_id):
    user_id = get_jwt_identity()
    form = Form.query.get(form_id)
    if not form:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Form not found'}}), 404

    form.is_archived = True
    form.is_published = False
    db.session.commit()

    log_audit('FORM_ARCHIVED', 'Form', {'form_id': form.id}, user_id=user_id)
    return jsonify({'success': True, 'message': 'Form archived successfully', 'form': form.to_dict()}), 200
