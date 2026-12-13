import os
import random
import numpy as np
import pandas as pd
from datetime import datetime, timedelta

class SampleDataGenerator:
    @staticmethod
    def generate_student_performance(num_rows=500):
        np.random.seed(42)
        random.seed(42)

        student_ids = [f"STU_{1000+i}" for i in range(num_rows)]
        genders = [random.choice(['Female', 'Male', 'female', 'M', 'F']) for _ in range(num_rows)] # Inconsistent categories
        study_hours = np.random.normal(loc=15, scale=5, size=num_rows).round(1)
        attendance_pct = np.clip(np.random.normal(loc=85, scale=12, size=num_rows).round(1), 30, 100)
        previous_gpa = np.clip(np.random.normal(loc=3.2, scale=0.5, size=num_rows).round(2), 1.0, 4.0)
        parent_education = [random.choice(['High School', 'Bachelor', 'Master', 'Doctorate', 'Some College']) for _ in range(num_rows)]

        # Exam score correlates with study hours and attendance
        exam_scores = (study_hours * 2.2 + attendance_pct * 0.4 + previous_gpa * 8 + np.random.normal(0, 4, num_rows)).round(1)
        exam_scores = np.clip(exam_scores, 20, 100)

        # Introduce outliers
        exam_scores[5] = 145.0 # Invalid score outlier
        study_hours[12] = 85.0 # Extreme outlier

        df = pd.DataFrame({
            'student_id': student_ids,
            'gender': genders,
            'study_hours_weekly': study_hours,
            'attendance_percentage': attendance_pct,
            'previous_gpa': previous_gpa,
            'parent_education': parent_education,
            'final_exam_score': exam_scores,
            'passed': [1 if s >= 60 else 0 for s in exam_scores]
        })

        # Inject realistic missing values (5-10%)
        mask_missing = np.random.rand(*df[['study_hours_weekly', 'parent_education', 'previous_gpa']].shape) < 0.08
        df.loc[mask_missing[:, 0], 'study_hours_weekly'] = np.nan
        df.loc[mask_missing[:, 1], 'parent_education'] = np.nan
        df.loc[mask_missing[:, 2], 'previous_gpa'] = np.nan

        # Inject 10 duplicate rows
        duplicates = df.head(10).copy()
        df = pd.concat([df, duplicates], ignore_index=True)

        return df

    @staticmethod
    def generate_customer_churn(num_rows=1000):
        np.random.seed(101)
        random.seed(101)

        customer_ids = [f"CUST_{20000+i}" for i in range(num_rows)]
        ages = np.random.randint(18, 75, size=num_rows)
        tenure_months = np.random.randint(1, 72, size=num_rows)
        monthly_charges = np.random.normal(loc=65, scale=25, size=num_rows).round(2)
        monthly_charges = np.clip(monthly_charges, 18.0, 150.0)
        total_charges = (monthly_charges * tenure_months + np.random.normal(0, 10, num_rows)).round(2)
        contract_types = [random.choice(['Month-to-Month', 'One Year', 'Two Year', 'month-to-month']) for _ in range(num_rows)]
        payment_method = [random.choice(['Electronic Check', 'Mailed Check', 'Bank Transfer', 'Credit Card']) for _ in range(num_rows)]

        # Churn probability higher for month-to-month and high monthly charges
        churn_prob = (monthly_charges / 150.0) * 0.4 + (1 / np.maximum(tenure_months, 1)) * 0.4
        churn = [1 if np.random.rand() < p else 0 for p in churn_prob]

        df = pd.DataFrame({
            'customer_id': customer_ids,
            'age': ages,
            'tenure_months': tenure_months,
            'monthly_charges': monthly_charges,
            'total_charges': total_charges,
            'contract_type': contract_types,
            'payment_method': payment_method,
            'churn': churn
        })

        # Inject missing values
        df.loc[np.random.rand(num_rows) < 0.05, 'total_charges'] = np.nan
        df.loc[np.random.rand(num_rows) < 0.04, 'payment_method'] = np.nan

        return df

    @staticmethod
    def generate_iot_sensor_telemetry(num_rows=2000):
        np.random.seed(202)
        base_time = datetime(2025, 1, 1, 0, 0, 0)
        timestamps = [base_time + timedelta(seconds=i*30) for i in range(num_rows)]
        device_ids = [f"SENSOR_NODE_{i%8 + 1}" for i in range(num_rows)]
        
        temperature = np.random.normal(loc=42.0, scale=4.5, size=num_rows).round(2)
        vibration_hz = np.random.normal(loc=120.0, scale=15.0, size=num_rows).round(2)
        pressure_psi = np.random.normal(loc=35.0, scale=2.5, size=num_rows).round(2)
        status = [random.choice(['NORMAL', 'NORMAL', 'NORMAL', 'WARNING', 'CRITICAL']) for _ in range(num_rows)]

        # Sensor anomalies
        temperature[40:45] = 98.5
        vibration_hz[120:124] = 420.0

        df = pd.DataFrame({
            'timestamp': [t.isoformat() for t in timestamps],
            'device_id': device_ids,
            'temperature_celsius': temperature,
            'vibration_hz': vibration_hz,
            'pressure_psi': pressure_psi,
            'operational_status': status
        })
        return df

    @staticmethod
    def generate_scalable_synthetic_dataset(num_rows=50000, num_numerical=5, num_categorical=3, missing_pct=5.0, outlier_pct=2.0):
        """
        Scalable synthetic dataset generator for benchmarking large datasets (10k to 1M+ rows).
        """
        data = {'id': [f"REC_{i+1:08d}" for i in range(num_rows)]}

        for n_i in range(num_numerical):
            col_name = f"metric_{chr(65+n_i)}"
            col_data = np.random.normal(loc=100.0 * (n_i + 1), scale=15.0 * (n_i + 1), size=num_rows).round(3).astype(float)
            # Add outliers
            num_outliers = int(num_rows * (outlier_pct / 100.0))
            if num_outliers > 0:
                outlier_indices = np.random.choice(num_rows, size=num_outliers, replace=False)
                col_data[outlier_indices] = col_data[outlier_indices] * random.choice([4.0, -2.5, 6.0])
            # Add missing values
            num_miss = int(num_rows * (missing_pct / 100.0))
            if num_miss > 0:
                miss_indices = np.random.choice(num_rows, size=num_miss, replace=False)
                col_data[miss_indices] = np.nan
            data[col_name] = col_data

        categories_pool = ['Cohort_Alpha', 'Cohort_Beta', 'Cohort_Gamma', 'Cohort_Delta', 'Cohort_Epsilon']
        for c_i in range(num_categorical):
            col_name = f"category_{chr(88+c_i)}"
            cats = np.random.choice(categories_pool[:c_i + 3], size=num_rows)
            data[col_name] = cats

        return pd.DataFrame(data)

