from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from app.models import db, User, Role
from app.auth.security import log_audit, role_required

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    username = data.get('username', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    full_name = data.get('full_name', '').strip()
    role_name = data.get('role', 'RESEARCHER').upper()

    if not username or not email or not password:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Username, email, and password are required'}}), 400

    if len(password) < 6:
        return jsonify({'success': False, 'error': {'code': 'VALIDATION_ERROR', 'message': 'Password must be at least 6 characters long'}}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({'success': False, 'error': {'code': 'USER_EXISTS', 'message': 'Username is already taken'}}), 409

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'error': {'code': 'EMAIL_EXISTS', 'message': 'Email is already registered'}}), 409

    role = Role.query.filter_by(name=role_name).first()
    if not role:
        role = Role.query.filter_by(name='RESEARCHER').first()

    new_user = User(
        username=username,
        email=email,
        full_name=full_name or username,
        role_id=role.id
    )
    new_user.set_password(password)
    db.session.add(new_user)
    db.session.commit()

    log_audit('USER_REGISTERED', 'User', {'username': username, 'email': email, 'role': role.name}, user_id=new_user.id)

    access_token = create_access_token(identity=new_user.id)
    return jsonify({
        'success': True,
        'message': 'Registration successful',
        'token': access_token,
        'user': new_user.to_dict()
    }), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    identifier = data.get('email') or data.get('username', '')
    password = data.get('password', '')

    if not identifier or not password:
        return jsonify({'success': False, 'error': {'code': 'INVALID_CREDENTIALS', 'message': 'Username/email and password required'}}), 400

    identifier = identifier.strip()
    user = User.query.filter((User.email == identifier.lower()) | (User.username == identifier)).first()

    if not user or not user.check_password(password):
        return jsonify({'success': False, 'error': {'code': 'INVALID_CREDENTIALS', 'message': 'Invalid credentials provided'}}), 401

    if not user.is_active:
        return jsonify({'success': False, 'error': {'code': 'ACCOUNT_INACTIVE', 'message': 'Your account has been deactivated'}}), 403

    access_token = create_access_token(identity=user.id)
    log_audit('USER_LOGIN', 'User', {'username': user.username}, user_id=user.id)

    return jsonify({
        'success': True,
        'token': access_token,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({'success': False, 'error': {'code': 'USER_NOT_FOUND', 'message': 'User does not exist'}}), 404

    return jsonify({
        'success': True,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/users', methods=['GET'])
@jwt_required()
@role_required(['ADMIN'])
def list_users():
    users = User.query.order_by(User.created_at.desc()).all()
    return jsonify({
        'success': True,
        'users': [u.to_dict() for u in users]
    }), 200

@auth_bp.route('/roles', methods=['GET'])
def list_roles():
    roles = Role.query.all()
    return jsonify({
        'success': True,
        'roles': [r.to_dict() for r in roles]
    }), 200
