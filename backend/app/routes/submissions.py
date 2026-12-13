import re
from datetime import datetime, timezone
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Form, FormField, Submission, ValidationError, Dataset, DatasetVersion, User
from app.auth.security import log_audit, get_current_user

submissions_bp = Blueprint('submissions', __name__)

EMAIL_REGEX = re.compile(r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$')

def validate_field_value(field, value):
    """
    Validates a single dynamic form field value against its schema rules.
    Returns: (is_valid: bool, error_message: str or None, sanitized_value)
    """
    rules = field.validation_rules or {}
    field_name = field.label or field.name
    field_type = (field.field_type or 'text').lower()

    # Required check
    if field.is_required:
        if value is None or (isinstance(value, str) and not value.strip()) or (isinstance(value, list) and len(value) == 0):
            return False, f"Field '{field_name}' is required.", None

    # Optional empty check
    if value is None or (isinstance(value, str) and not value.strip()):
        return True, None, None

    # Type & Range Checks
    if field_type in ['number', 'integer']:
        try:
            val_num = int(value)
            if 'min' in rules and val_num < rules['min']:
                return False, f"Field '{field_name}' ({val_num}) is below minimum allowed value ({rules['min']}).", None
            if 'max' in rules and val_num > rules['max']:
                return False, f"Field '{field_name}' ({val_num}) exceeds maximum allowed value ({rules['max']}).", None
            return True, None, val_num
        except (ValueError, TypeError):
            return False, f"Field '{field_name}' expected integer value, got '{value}'.", None

    elif field_type in ['decimal', 'float']:
        try:
            val_float = float(value)
            if 'min' in rules and val_float < rules['min']:
                return False, f"Field '{field_name}' ({val_float}) is below minimum allowed value ({rules['min']}).", None
            if 'max' in rules and val_float > rules['max']:
                return False, f"Field '{field_name}' ({val_float}) exceeds maximum allowed value ({rules['max']}).", None
            return True, None, val_float
        except (ValueError, TypeError):
            return False, f"Field '{field_name}' expected decimal number, got '{value}'.", None

    elif field_type == 'email':
        val_str = str(value).strip()
        if not EMAIL_REGEX.match(val_str):
            return False, f"Field '{field_name}' contains invalid email address format: '{val_str}'.", None
        return True, None, val_str

    elif field_type == 'boolean':
        if isinstance(value, bool):
            return True, None, value
        val_str = str(value).lower()
        if val_str in ['true', '1', 'yes']:
            return True, None, True
        elif val_str in ['false', '0', 'no']:
            return True, None, False
        return False, f"Field '{field_name}' must be true or false.", None

    elif field_type == 'single_select':
        allowed_options = rules.get('options', [])
        if allowed_options and str(value) not in [str(opt) for opt in allowed_options]:
            return False, f"Field '{field_name}' value '{value}' is not among allowed choices: {', '.join(map(str, allowed_options))}.", None
        return True, None, str(value)

    elif field_type == 'multi_select':
        allowed_options = rules.get('options', [])
        if isinstance(value, list):
            for item in value:
                if allowed_options and str(item) not in [str(opt) for opt in allowed_options]:
                    return False, f"Field '{field_name}' invalid option '{item}'.", None
            return True, None, value
        else:
            if allowed_options and str(value) not in [str(opt) for opt in allowed_options]:
                return False, f"Field '{field_name}' invalid option '{value}'.", None
            return True, None, [str(value)]

    elif field_type == 'date':
        try:
            # Validate ISO format or common date
            datetime.fromisoformat(str(value).split('T')[0])
            return True, None, str(value).split('T')[0]
        except ValueError:
            return False, f"Field '{field_name}' expected valid ISO date (YYYY-MM-DD), got '{value}'.", None

    return True, None, str(value)

def validate_submission_payload(form, payload_data):
    errors = []
    sanitized = {}
    
    for field in form.fields:
        val = payload_data.get(field.name)
        is_val, err_msg, clean_val = validate_field_value(field, val)
        if not is_val:
            errors.append({
                'field_name': field.name,
                'field_label': field.label,
                'invalid_value': val,
                'error': err_msg
            })
        else:
            sanitized[field.name] = clean_val
            
    return errors, sanitized

@submissions_bp.route('', methods=['POST'])
@jwt_required(optional=True)
def submit_record():
    user = get_current_user()
    data = request.get_json() or {}
    form_id = data.get('form_id')
    submission_data = data.get('data', {})
    client_id = data.get('client_submission_id')
    device_info = data.get('device_info', {})

    if not form_id:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'form_id is required'}}), 400

    form = Form.query.get(form_id)
    if not form:
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Form not found'}}), 404

    # Check deduplication
    if client_id:
        existing = Submission.query.filter_by(client_submission_id=client_id).first()
        if existing:
            return jsonify({
                'success': True,
                'message': 'Record previously synchronized',
                'submission': existing.to_dict(),
                'duplicate': True
            }), 200

    errors, sanitized = validate_submission_payload(form, submission_data)
    is_valid = len(errors) == 0

    submission = Submission(
        form_id=form.id,
        user_id=user.id if user else None,
        client_submission_id=client_id,
        submission_data=submission_data,
        is_valid=is_valid,
        validation_errors=errors,
        is_synced=True,
        device_info=device_info
    )
    db.session.add(submission)
    db.session.commit()

    if not is_valid:
        for err in errors:
            v_err = ValidationError(
                submission_id=submission.id,
                column_name=err['field_name'],
                invalid_value=str(err['invalid_value']),
                error_reason=err['error']
            )
            db.session.add(v_err)
        db.session.commit()

    return jsonify({
        'success': True,
        'message': 'Submission received successfully' if is_valid else 'Submission received with validation errors',
        'is_valid': is_valid,
        'validation_errors': errors,
        'submission': submission.to_dict()
    }), 201

@submissions_bp.route('/sync', methods=['POST'])
@jwt_required(optional=True)
def sync_batch_submissions():
    """
    Offline sync endpoint for mobile clients to upload multiple queued records.
    """
    user = get_current_user()
    payload = request.get_json() or {}
    items = payload.get('submissions', [])

    if not isinstance(items, list):
        return jsonify({'success': False, 'error': {'code': 'INVALID_PAYLOAD', 'message': 'Expected list of submissions'}}), 400

    results = []
    synced_count = 0
    failed_count = 0

    for item in items:
        form_id = item.get('form_id')
        client_id = item.get('client_submission_id')
        sub_data = item.get('data', {})
        device_info = item.get('device_info', {})

        if not form_id:
            results.append({'client_submission_id': client_id, 'status': 'FAILED', 'error': 'Missing form_id'})
            failed_count += 1
            continue

        form = Form.query.get(form_id)
        if not form:
            results.append({'client_submission_id': client_id, 'status': 'FAILED', 'error': 'Form not found'})
            failed_count += 1
            continue

        # Deduplication check
        if client_id:
            existing = Submission.query.filter_by(client_submission_id=client_id).first()
            if existing:
                results.append({
                    'client_submission_id': client_id,
                    'server_id': existing.id,
                    'status': 'SYNCED',
                    'is_valid': existing.is_valid,
                    'is_duplicate': True
                })
                synced_count += 1
                continue

        errors, sanitized = validate_submission_payload(form, sub_data)
        is_valid = len(errors) == 0

        sub = Submission(
            form_id=form.id,
            user_id=user.id if user else None,
            client_submission_id=client_id,
            submission_data=sub_data,
            is_valid=is_valid,
            validation_errors=errors,
            is_synced=True,
            device_info=device_info
        )
        db.session.add(sub)
        db.session.commit()

        if not is_valid:
            for err in errors:
                db.session.add(ValidationError(
                    submission_id=sub.id,
                    column_name=err['field_name'],
                    invalid_value=str(err['invalid_value']),
                    error_reason=err['error']
                ))
            db.session.commit()

        results.append({
            'client_submission_id': client_id,
            'server_id': sub.id,
            'status': 'SYNCED' if is_valid else 'INVALID',
            'is_valid': is_valid,
            'errors': errors
        })
        synced_count += 1

    return jsonify({
        'success': True,
        'synced_count': synced_count,
        'failed_count': failed_count,
        'results': results
    }), 200

@submissions_bp.route('', methods=['GET'])
@jwt_required()
def list_submissions():
    form_id = request.args.get('form_id')
    page = int(request.args.get('page', 1))
    limit = min(int(request.args.get('limit', 50)), 200)

    query = Submission.query
    if form_id:
        query = query.filter_by(form_id=form_id)

    total = query.count()
    items = query.order_by(Submission.created_at.desc()).offset((page - 1) * limit).limit(limit).all()

    return jsonify({
        'success': True,
        'total': total,
        'page': page,
        'limit': limit,
        'submissions': [s.to_dict() for s in items]
    }), 200
