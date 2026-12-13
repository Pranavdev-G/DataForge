import os
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from app.config import Config
from app.models import db, Role, User

jwt = JWTManager()
migrate = Migrate()

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Enable CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Initialize Extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # Ensure required directories exist
    os.makedirs(app.config['UPLOAD_DIRECTORY'], exist_ok=True)
    os.makedirs(app.config['PROCESSED_DIRECTORY'], exist_ok=True)
    os.makedirs(app.config['REPORTS_DIRECTORY'], exist_ok=True)
    os.makedirs(app.config['TEMP_DIRECTORY'], exist_ok=True)

    # Register JWT error handlers
    @jwt.unauthorized_loader
    def unauthorized_callback(callback):
        return jsonify({
            'success': False,
            'error': {'code': 'UNAUTHORIZED', 'message': 'Missing or invalid Authorization header'}
        }), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(callback):
        return jsonify({
            'success': False,
            'error': {'code': 'INVALID_TOKEN', 'message': 'Signature verification failed or token is malformed'}
        }), 401

    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({
            'success': False,
            'error': {'code': 'TOKEN_EXPIRED', 'message': 'Authentication token has expired'}
        }), 401

    # Register Global HTTP Error Handlers
    @app.errorhandler(400)
    def bad_request(e):
        return jsonify({'success': False, 'error': {'code': 'BAD_REQUEST', 'message': str(e)}}), 400

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({'success': False, 'error': {'code': 'NOT_FOUND', 'message': 'Resource not found'}}), 404

    @app.errorhandler(413)
    def request_entity_too_large(e):
        return jsonify({'success': False, 'error': {'code': 'PAYLOAD_TOO_LARGE', 'message': 'File exceeds maximum upload size (500MB)'}}), 413

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({'success': False, 'error': {'code': 'INTERNAL_SERVER_ERROR', 'message': 'An unexpected server error occurred'}}), 500

    # Register Blueprints
    from app.routes.auth import auth_bp
    from app.routes.projects import projects_bp
    from app.routes.forms import forms_bp
    from app.routes.submissions import submissions_bp
    from app.routes.datasets import datasets_bp
    from app.routes.cleaning import cleaning_bp
    from app.routes.processing import processing_bp
    from app.routes.analytics import analytics_bp
    from app.routes.reports import reports_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(projects_bp, url_prefix='/api/projects')
    app.register_blueprint(forms_bp, url_prefix='/api/forms')
    app.register_blueprint(submissions_bp, url_prefix='/api/submissions')
    app.register_blueprint(datasets_bp, url_prefix='/api/datasets')
    app.register_blueprint(cleaning_bp, url_prefix='/api/cleaning')
    app.register_blueprint(processing_bp, url_prefix='/api/processing')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(reports_bp, url_prefix='/api/reports')

    @app.route('/api/health', methods=['GET'])
    def health_check():
        return jsonify({
            'success': True,
            'status': 'healthy',
            'platform': 'DataForge',
            'version': '1.0.0',
            'storage': {
                'raw': os.path.exists(app.config['UPLOAD_DIRECTORY']),
                'processed': os.path.exists(app.config['PROCESSED_DIRECTORY']),
                'reports': os.path.exists(app.config['REPORTS_DIRECTORY'])
            }
        }), 200

    # Auto seed roles and admin on startup if tables are created
    with app.app_context():
        try:
            db.create_all()
            from app.utils.seed import seed_initial_roles_and_admin
            seed_initial_roles_and_admin()
        except Exception as e:
            app.logger.warning(f"Database initialization note: {e}")

    return app
