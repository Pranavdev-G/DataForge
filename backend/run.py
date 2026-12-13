import os
import sys
import argparse
from app import create_app
from app.models import db, User, Project, Dataset, DatasetVersion
from app.services.dataset_service import DatasetService
from app.utils.sample_datasets import SampleDataGenerator
from app.utils.seed import seed_initial_roles_and_admin

app = create_app()

def seed_sample_datasets():
    with app.app_context():
        seed_initial_roles_and_admin()
        admin = User.query.filter_by(email='admin@dataforge.io').first()
        proj = Project.query.first()
        if not proj and admin:
            proj = Project(
                title='National Public Health & Demographics Survey',
                description='Longitudinal academic survey capturing regional socio-economic status and metrics.',
                owner_id=admin.id
            )
            db.session.add(proj)
            db.session.commit()

        if proj and admin and Dataset.query.count() == 0:
            print("[DataForge] Generating Realistic Sample Datasets...")
            
            # 1. Student Performance
            df_student = SampleDataGenerator.generate_student_performance(500)
            raw_path_stu = os.path.join(app.config['UPLOAD_DIRECTORY'], 'student_performance_raw.csv')
            df_student.to_csv(raw_path_stu, index=False)

            with open(raw_path_stu, 'rb') as f:
                # Wrap mock file
                class MockFile:
                    def __init__(self, path):
                        self.path = path
                    def save(self, dest):
                        import shutil
                        shutil.copyfile(self.path, dest)
                
                ds1, v1 = DatasetService.create_dataset_from_file(
                    project_id=proj.id,
                    user_id=admin.id,
                    name='Student Performance & Exam Outcomes Dataset',
                    description='Educational research dataset examining study habits, attendance rates, and parental education vs final test scores.',
                    file_obj=MockFile(raw_path_stu),
                    filename='student_performance_dataset.csv'
                )
                print(f" -> Created Dataset: {ds1.name} (Rows: {ds1.row_count})")

            # 2. Customer Churn & Transactions
            df_churn = SampleDataGenerator.generate_customer_churn(1000)
            raw_path_churn = os.path.join(app.config['UPLOAD_DIRECTORY'], 'customer_churn_raw.csv')
            df_churn.to_csv(raw_path_churn, index=False)

            ds2, v2 = DatasetService.create_dataset_from_file(
                project_id=proj.id,
                user_id=admin.id,
                name='Customer Churn & Behavioral Economics',
                description='Customer subscription profiles, monthly recurring charges, contract tenures, and churn propensity indicators.',
                file_obj=MockFile(raw_path_churn),
                filename='customer_churn_dataset.csv'
            )
            print(f" -> Created Dataset: {ds2.name} (Rows: {ds2.row_count})")

            # 3. IoT Sensor Telemetry
            df_iot = SampleDataGenerator.generate_iot_sensor_telemetry(2000)
            raw_path_iot = os.path.join(app.config['UPLOAD_DIRECTORY'], 'iot_sensor_raw.csv')
            df_iot.to_csv(raw_path_iot, index=False)

            ds3, v3 = DatasetService.create_dataset_from_file(
                project_id=proj.id,
                user_id=admin.id,
                name='Industrial IoT Sensor Telemetry Stream',
                description='High-frequency sensor metrics tracking temperature, vibration harmonics, and operational status.',
                file_obj=MockFile(raw_path_iot),
                filename='iot_sensor_telemetry.csv'
            )
            print(f" -> Created Dataset: {ds3.name} (Rows: {ds3.row_count})")

            print("[DataForge] Sample datasets seeded successfully!")

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='DataForge Application Runner & CLI Tooling')
    parser.add_argument('--seed', action='store_true', help='Seed initial roles, users, and realistic sample datasets')
    parser.add_argument('--port', type=int, default=5000, help='Port to run Flask server on (default: 5000)')
    parser.add_argument('--host', type=str, default='0.0.0.0', help='Host IP to bind (default: 0.0.0.0)')
    args = parser.parse_args()

    if args.seed:
        seed_sample_datasets()
        sys.exit(0)

    # Automatically ensure sample datasets are available on startup
    try:
        seed_sample_datasets()
    except Exception as e:
        print(f"Startup note: {e}")

    print(f"Starting DataForge Backend API Server on http://{args.host}:{args.port} ...")
    app.run(host=args.host, port=args.port, debug=True)
