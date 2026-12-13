import uuid
from datetime import datetime, timezone
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

def generate_uuid():
    return str(uuid.uuid4())

class Role(db.Model):
    __tablename__ = 'roles'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    name = db.Column(db.String(50), unique=True, nullable=False, index=True) # ADMIN, RESEARCHER, DATA_COLLECTOR, VIEWER
    description = db.Column(db.String(255), nullable=True)
    permissions = db.Column(db.JSON, default=dict)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    users = db.relationship('User', back_populates='role', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'permissions': self.permissions
        }

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    username = db.Column(db.String(80), unique=True, nullable=False, index=True)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name = db.Column(db.String(120), nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    role_id = db.Column(db.String(36), db.ForeignKey('roles.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    role = db.relationship('Role', back_populates='users', lazy=True)
    projects = db.relationship('Project', back_populates='owner', lazy=True)
    submissions = db.relationship('Submission', back_populates='submitter', lazy=True)
    datasets = db.relationship('Dataset', back_populates='uploader', lazy=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'full_name': self.full_name,
            'role': self.role.name if self.role else 'VIEWER',
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Project(db.Model):
    __tablename__ = 'projects'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    title = db.Column(db.String(150), nullable=False, index=True)
    description = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), default='ACTIVE', index=True) # ACTIVE, ARCHIVED, COMPLETED
    owner_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    owner = db.relationship('User', back_populates='projects', lazy=True)
    members = db.relationship('ProjectMember', back_populates='project', cascade='all, delete-orphan', lazy=True)
    forms = db.relationship('Form', back_populates='project', cascade='all, delete-orphan', lazy=True)
    datasets = db.relationship('Dataset', back_populates='project', cascade='all, delete-orphan', lazy=True)
    reports = db.relationship('Report', back_populates='project', cascade='all, delete-orphan', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'description': self.description,
            'status': self.status,
            'owner_id': self.owner_id,
            'owner_name': self.owner.full_name or self.owner.username if self.owner else None,
            'form_count': len(self.forms) if self.forms else 0,
            'dataset_count': len(self.datasets) if self.datasets else 0,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class ProjectMember(db.Model):
    __tablename__ = 'project_members'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    project_id = db.Column(db.String(36), db.ForeignKey('projects.id'), nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False, index=True)
    access_role = db.Column(db.String(30), default='MEMBER') # LEAD, MEMBER, COLLECTOR, VIEWER
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    project = db.relationship('Project', back_populates='members', lazy=True)
    user = db.relationship('User', lazy=True)

class Form(db.Model):
    __tablename__ = 'forms'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    project_id = db.Column(db.String(36), db.ForeignKey('projects.id'), nullable=False, index=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    version = db.Column(db.Integer, default=1)
    is_published = db.Column(db.Boolean, default=False, index=True)
    is_archived = db.Column(db.Boolean, default=False, index=True)
    settings = db.Column(db.JSON, default=dict)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    project = db.relationship('Project', back_populates='forms', lazy=True)
    fields = db.relationship('FormField', back_populates='form', cascade='all, delete-orphan', order_by='FormField.order_index', lazy=True)
    submissions = db.relationship('Submission', back_populates='form', cascade='all, delete-orphan', lazy=True)

    def to_dict(self, include_fields=True):
        data = {
            'id': self.id,
            'project_id': self.project_id,
            'project_title': self.project.title if self.project else None,
            'title': self.title,
            'description': self.description,
            'version': self.version,
            'is_published': self.is_published,
            'is_archived': self.is_archived,
            'settings': self.settings,
            'submission_count': len(self.submissions) if self.submissions else 0,
            'field_count': len(self.fields) if self.fields else 0,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
        if include_fields:
            data['fields'] = [f.to_dict() for f in self.fields]
        return data

class FormField(db.Model):
    __tablename__ = 'form_fields'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    form_id = db.Column(db.String(36), db.ForeignKey('forms.id'), nullable=False, index=True)
    name = db.Column(db.String(80), nullable=False) # e.g. "age", "income", "gender"
    label = db.Column(db.String(150), nullable=False)
    field_type = db.Column(db.String(30), nullable=False) # text, number, decimal, email, date, datetime, boolean, single_select, multi_select, long_text
    is_required = db.Column(db.Boolean, default=False)
    validation_rules = db.Column(db.JSON, default=dict) # min, max, regex, options (for select), placeholder
    order_index = db.Column(db.Integer, default=0)

    form = db.relationship('Form', back_populates='fields', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'label': self.label,
            'field_type': self.field_type,
            'is_required': self.is_required,
            'validation_rules': self.validation_rules or {},
            'order_index': self.order_index
        }

class Submission(db.Model):
    __tablename__ = 'submissions'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    form_id = db.Column(db.String(36), db.ForeignKey('forms.id'), nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)
    client_submission_id = db.Column(db.String(64), nullable=True, index=True) # For offline deduplication
    submission_data = db.Column(db.JSON, nullable=False)
    is_valid = db.Column(db.Boolean, default=True)
    validation_errors = db.Column(db.JSON, default=list)
    is_synced = db.Column(db.Boolean, default=True)
    device_info = db.Column(db.JSON, default=dict)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    synced_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    form = db.relationship('Form', back_populates='submissions', lazy=True)
    submitter = db.relationship('User', back_populates='submissions', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'form_id': self.form_id,
            'user_id': self.user_id,
            'client_submission_id': self.client_submission_id,
            'submission_data': self.submission_data,
            'is_valid': self.is_valid,
            'validation_errors': self.validation_errors,
            'is_synced': self.is_synced,
            'device_info': self.device_info,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'synced_at': self.synced_at.isoformat() if self.synced_at else None
        }

class Dataset(db.Model):
    __tablename__ = 'datasets'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    project_id = db.Column(db.String(36), db.ForeignKey('projects.id'), nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)
    source_type = db.Column(db.String(40), default='UPLOAD') # UPLOAD, FORM_SUBMISSION, SYNTHETIC
    raw_file_path = db.Column(db.String(255), nullable=True)
    file_format = db.Column(db.String(20), default='csv') # csv, xlsx, json, parquet
    current_version_id = db.Column(db.String(36), nullable=True)
    row_count = db.Column(db.Integer, default=0)
    column_count = db.Column(db.Integer, default=0)
    file_size_bytes = db.Column(db.BigInteger, default=0)
    columns_metadata = db.Column(db.JSON, default=list)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    project = db.relationship('Project', back_populates='datasets', lazy=True)
    uploader = db.relationship('User', back_populates='datasets', lazy=True)
    versions = db.relationship('DatasetVersion', back_populates='dataset', cascade='all, delete-orphan', lazy=True)
    jobs = db.relationship('ProcessingJob', back_populates='dataset', cascade='all, delete-orphan', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'project_title': self.project.title if self.project else None,
            'user_id': self.user_id,
            'name': self.name,
            'description': self.description,
            'source_type': self.source_type,
            'file_format': self.file_format,
            'current_version_id': self.current_version_id,
            'row_count': self.row_count,
            'column_count': self.column_count,
            'file_size_bytes': self.file_size_bytes,
            'columns_metadata': self.columns_metadata,
            'version_count': len(self.versions) if self.versions else 0,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

class DatasetVersion(db.Model):
    __tablename__ = 'dataset_versions'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    dataset_id = db.Column(db.String(36), db.ForeignKey('datasets.id'), nullable=False, index=True)
    version_number = db.Column(db.Integer, nullable=False)
    version_type = db.Column(db.String(20), default='RAW') # RAW, CLEAN, ANALYSIS
    file_path = db.Column(db.String(255), nullable=False)
    file_format = db.Column(db.String(20), default='parquet') # parquet, csv, json
    row_count = db.Column(db.Integer, default=0)
    column_count = db.Column(db.Integer, default=0)
    file_size_bytes = db.Column(db.BigInteger, default=0)
    parent_version_id = db.Column(db.String(36), nullable=True)
    profile_summary = db.Column(db.JSON, default=dict)
    quality_score = db.Column(db.Float, default=0.0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    dataset = db.relationship('Dataset', back_populates='versions', lazy=True)
    cleaning_logs = db.relationship('CleaningLog', foreign_keys='CleaningLog.to_version_id', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'dataset_id': self.dataset_id,
            'version_number': self.version_number,
            'version_type': self.version_type,
            'file_path': self.file_path,
            'file_format': self.file_format,
            'row_count': self.row_count,
            'column_count': self.column_count,
            'file_size_bytes': self.file_size_bytes,
            'parent_version_id': self.parent_version_id,
            'profile_summary': self.profile_summary or {},
            'quality_score': round(self.quality_score, 1) if self.quality_score else 0.0,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class ProcessingJob(db.Model):
    __tablename__ = 'processing_jobs'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    dataset_id = db.Column(db.String(36), db.ForeignKey('datasets.id'), nullable=True, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=True)
    job_type = db.Column(db.String(50), nullable=False) # PROFILING, CLEANING, CHUNK_PROCESS, SPARK_AGGREGATION, ML_TRAIN
    processing_engine = db.Column(db.String(30), default='PANDAS') # PANDAS, POLARS, PYSPARK
    status = db.Column(db.String(30), default='QUEUED', index=True) # QUEUED, PROCESSING, COMPLETED, FAILED, CANCELLED
    progress_percentage = db.Column(db.Float, default=0.0)
    metrics = db.Column(db.JSON, default=dict) # processing_time_sec, rows_per_sec, chunk_size, partitions, peak_memory_mb
    error_message = db.Column(db.Text, nullable=True)
    started_at = db.Column(db.DateTime, nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    dataset = db.relationship('Dataset', back_populates='jobs', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'dataset_id': self.dataset_id,
            'dataset_name': self.dataset.name if self.dataset else None,
            'user_id': self.user_id,
            'job_type': self.job_type,
            'processing_engine': self.processing_engine,
            'status': self.status,
            'progress_percentage': round(self.progress_percentage, 1),
            'metrics': self.metrics or {},
            'error_message': self.error_message,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class ValidationError(db.Model):
    __tablename__ = 'validation_errors'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    dataset_id = db.Column(db.String(36), db.ForeignKey('datasets.id'), nullable=True, index=True)
    submission_id = db.Column(db.String(36), db.ForeignKey('submissions.id'), nullable=True, index=True)
    row_index = db.Column(db.Integer, nullable=True)
    column_name = db.Column(db.String(80), nullable=True)
    invalid_value = db.Column(db.Text, nullable=True)
    error_reason = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'dataset_id': self.dataset_id,
            'submission_id': self.submission_id,
            'row_index': self.row_index,
            'column_name': self.column_name,
            'invalid_value': self.invalid_value,
            'error_reason': self.error_reason,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class CleaningLog(db.Model):
    __tablename__ = 'cleaning_logs'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    dataset_id = db.Column(db.String(36), db.ForeignKey('datasets.id'), nullable=False, index=True)
    from_version_id = db.Column(db.String(36), db.ForeignKey('dataset_versions.id'), nullable=False)
    to_version_id = db.Column(db.String(36), db.ForeignKey('dataset_versions.id'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    operation = db.Column(db.String(80), nullable=False) # e.g. "FILL_MISSING_MEAN", "REMOVE_DUPLICATES", "STANDARDIZE_CATEGORIES"
    column_name = db.Column(db.String(80), nullable=True)
    before_rule = db.Column(db.JSON, default=dict)
    after_rule = db.Column(db.JSON, default=dict)
    affected_rows = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'dataset_id': self.dataset_id,
            'from_version_id': self.from_version_id,
            'to_version_id': self.to_version_id,
            'user_id': self.user_id,
            'operation': self.operation,
            'column_name': self.column_name,
            'before_rule': self.before_rule,
            'after_rule': self.after_rule,
            'affected_rows': self.affected_rows,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class AnalysisResult(db.Model):
    __tablename__ = 'analysis_results'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    dataset_id = db.Column(db.String(36), db.ForeignKey('datasets.id'), nullable=False, index=True)
    version_id = db.Column(db.String(36), db.ForeignKey('dataset_versions.id'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    analysis_type = db.Column(db.String(50), nullable=False) # DESCRIPTIVE, CORRELATION, HYPOTHESIS_TEST, ML_MODEL, INSIGHTS
    parameters = db.Column(db.JSON, default=dict)
    results_data = db.Column(db.JSON, nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            'id': self.id,
            'dataset_id': self.dataset_id,
            'version_id': self.version_id,
            'user_id': self.user_id,
            'analysis_type': self.analysis_type,
            'parameters': self.parameters,
            'results_data': self.results_data,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class Report(db.Model):
    __tablename__ = 'reports'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    project_id = db.Column(db.String(36), db.ForeignKey('projects.id'), nullable=False, index=True)
    dataset_id = db.Column(db.String(36), db.ForeignKey('datasets.id'), nullable=False, index=True)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(180), nullable=False)
    report_type = db.Column(db.String(20), default='PDF')
    file_path = db.Column(db.String(255), nullable=False)
    metadata_summary = db.Column(db.JSON, default=dict)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    project = db.relationship('Project', back_populates='reports', lazy=True)

    def to_dict(self):
        return {
            'id': self.id,
            'project_id': self.project_id,
            'dataset_id': self.dataset_id,
            'user_id': self.user_id,
            'title': self.title,
            'report_type': self.report_type,
            'file_path': self.file_path,
            'metadata_summary': self.metadata_summary,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class AuditLog(db.Model):
    __tablename__ = 'audit_logs'

    id = db.Column(db.String(36), primary_key=True, default=generate_uuid)
    user_id = db.Column(db.String(36), nullable=True)
    action = db.Column(db.String(80), nullable=False)
    target_resource = db.Column(db.String(80), nullable=True)
    details = db.Column(db.JSON, default=dict)
    ip_address = db.Column(db.String(50), nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
