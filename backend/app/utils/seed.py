from app.models import db, Role, User, Project, Form, FormField

def seed_initial_roles_and_admin():
    roles_data = [
        {'name': 'ADMIN', 'description': 'Full system control, user and workspace management', 'permissions': {'all': True}},
        {'name': 'RESEARCHER', 'description': 'Create forms, upload datasets, clean data, run analytics and reports', 'permissions': {'manage_projects': True, 'clean_data': True, 'analytics': True, 'reports': True}},
        {'name': 'DATA_COLLECTOR', 'description': 'Access assigned forms, offline sync and submit field data', 'permissions': {'submit_forms': True, 'view_assigned': True}},
        {'name': 'VIEWER', 'description': 'Read-only access to published analytics and reports', 'permissions': {'read_only': True}}
    ]

    for r_info in roles_data:
        role = Role.query.filter_by(name=r_info['name']).first()
        if not role:
            role = Role(name=r_info['name'], description=r_info['description'], permissions=r_info['permissions'])
            db.session.add(role)
    
    db.session.commit()

    admin_role = Role.query.filter_by(name='ADMIN').first()
    researcher_role = Role.query.filter_by(name='RESEARCHER').first()
    collector_role = Role.query.filter_by(name='DATA_COLLECTOR').first()

    # Create default Admin if not exists
    admin_user = User.query.filter_by(email='admin@dataforge.io').first()
    if not admin_user and admin_role:
        admin_user = User(
            username='admin',
            email='admin@dataforge.io',
            full_name='System Administrator',
            role_id=admin_role.id
        )
        admin_user.set_password('Admin1234!')
        db.session.add(admin_user)

    # Create default Researcher
    researcher_user = User.query.filter_by(email='researcher@dataforge.io').first()
    if not researcher_user and researcher_role:
        researcher_user = User(
            username='dr_chen',
            email='researcher@dataforge.io',
            full_name='Dr. Aris Chen (Lead Investigator)',
            role_id=researcher_role.id
        )
        researcher_user.set_password('Research1234!')
        db.session.add(researcher_user)

    # Create default Field Collector
    collector_user = User.query.filter_by(email='collector@dataforge.io').first()
    if not collector_user and collector_role:
        collector_user = User(
            username='field_agent_01',
            email='collector@dataforge.io',
            full_name='Alex Rivera (Field Collector)',
            role_id=collector_role.id
        )
        collector_user.set_password('Collector1234!')
        db.session.add(collector_user)

    db.session.commit()

    # Create sample project and form if none exist
    if admin_user and Project.query.count() == 0:
        proj = Project(
            title='National Public Health & Demographics Survey',
            description='Longitudinal academic survey capturing regional socio-economic status, health metrics, and healthcare accessibility.',
            status='ACTIVE',
            owner_id=admin_user.id
        )
        db.session.add(proj)
        db.session.commit()

        # Create dynamic form
        form = Form(
            project_id=proj.id,
            title='Household Health & Income Assessment',
            description='Standardized questionnaire for field agents collecting household demographics and physical wellness indicators.',
            version=1,
            is_published=True
        )
        db.session.add(form)
        db.session.commit()

        # Fields: Name, Age, Gender, Income, Location, Health Status, Notes
        fields = [
            FormField(form_id=form.id, name='participant_name', label='Full Name of Participant', field_type='text', is_required=True, order_index=1),
            FormField(form_id=form.id, name='age', label='Age (Years)', field_type='number', is_required=True, validation_rules={'min': 1, 'max': 120}, order_index=2),
            FormField(form_id=form.id, name='gender', label='Gender', field_type='single_select', is_required=True, validation_rules={'options': ['Female', 'Male', 'Non-Binary', 'Prefer not to say']}, order_index=3),
            FormField(form_id=form.id, name='annual_income', label='Estimated Annual Income ($USD)', field_type='decimal', is_required=False, validation_rules={'min': 0, 'max': 1000000}, order_index=4),
            FormField(form_id=form.id, name='region', label='Geographic Region / City', field_type='single_select', is_required=True, validation_rules={'options': ['North District', 'South Metropolitan', 'East Suburbs', 'West Industrial', 'Central Rural']}, order_index=5),
            FormField(form_id=form.id, name='chronic_conditions', label='Reported Health Conditions', field_type='multi_select', is_required=False, validation_rules={'options': ['None', 'Hypertension', 'Type 2 Diabetes', 'Asthma', 'Arthritis', 'Cardiovascular']}, order_index=6),
            FormField(form_id=form.id, name='last_checkup_date', label='Date of Last Medical Checkup', field_type='date', is_required=False, order_index=7),
            FormField(form_id=form.id, name='field_notes', label='Observations & Field Notes', field_type='long_text', is_required=False, order_index=8)
        ]
        for f in fields:
            db.session.add(f)
        
        db.session.commit()
