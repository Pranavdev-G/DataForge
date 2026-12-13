from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from app.models import User, Role, AuditLog, db

def role_required(allowed_roles):
    """
    Decorator to restrict endpoint access by user role.
    allowed_roles can be a string or list of strings: ['ADMIN', 'RESEARCHER']
    """
    if isinstance(allowed_roles, str):
        allowed_roles = [allowed_roles]

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(user_id)
            if not user or not user.is_active:
                return jsonify({'success': False, 'error': {'code': 'UNAUTHORIZED', 'message': 'User account inactive or not found'}}), 401
            
            user_role = user.role.name if user.role else 'VIEWER'
            # Admin can access everything
            if user_role != 'ADMIN' and user_role not in allowed_roles:
                return jsonify({'success': False, 'error': {'code': 'FORBIDDEN', 'message': f'Access restricted. Requires one of: {", ".join(allowed_roles)}'}}), 403
            
            return fn(*args, **kwargs)
        return wrapper
    return decorator

def get_current_user():
    """Helper to get current active User model instance"""
    try:
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
        if user_id:
            return User.query.get(user_id)
    except Exception:
        pass
    return None

def log_audit(action, target_resource=None, details=None, user_id=None):
    """Helper to create audit log records safely"""
    try:
        if not user_id:
            curr = get_current_user()
            user_id = curr.id if curr else None
        
        ip_addr = request.remote_addr if request else None
        audit = AuditLog(
            user_id=user_id,
            action=action,
            target_resource=target_resource,
            details=details or {},
            ip_address=ip_addr
        )
        db.session.add(audit)
        db.session.commit()
    except Exception:
        db.session.rollback()
