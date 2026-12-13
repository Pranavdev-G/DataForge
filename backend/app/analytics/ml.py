import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score, confusion_matrix,
    mean_absolute_error, mean_squared_error, r2_score
)
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.cluster import KMeans

class MachineLearningEngine:
    @staticmethod
    def train_model(df, task_type, model_name, target_col=None, feature_cols=None, test_size=0.2, random_state=42, n_clusters=3):
        """
        Trains and evaluates an ML model with feature preprocessing and train/test split metrics.
        Supported task_types: 'classification', 'regression', 'clustering'
        """
        if feature_cols is None or len(feature_cols) == 0:
            feature_cols = [c for c in df.columns if c != target_col]

        # Check required columns
        all_req_cols = feature_cols + ([target_col] if target_col else [])
        work_df = df[all_req_cols].dropna().copy()

        if len(work_df) < 10:
            raise ValueError(f"Insufficient non-null samples ({len(work_df)}) to train model. Minimum 10 samples required.")

        # Encode categorical feature columns
        X = pd.DataFrame()
        label_encoders = {}
        for col in feature_cols:
            if work_df[col].dtype == 'object' or str(work_df[col].dtype) == 'category':
                le = LabelEncoder()
                X[col] = le.fit_transform(work_df[col].astype(str))
                label_encoders[col] = le
            else:
                X[col] = pd.to_numeric(work_df[col], errors='coerce').fillna(0)

        # Scale features
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(X)

        # 1. CLUSTERING
        if task_type == 'clustering':
            kmeans = KMeans(n_clusters=n_clusters, random_state=random_state, n_init=10)
            clusters = kmeans.fit_predict(X_scaled)
            inertia = float(kmeans.inertia_)
            
            cluster_distribution = {}
            for c_id in range(n_clusters):
                cluster_distribution[f"Cluster {c_id}"] = int((clusters == c_id).sum())

            return {
                'task_type': 'clustering',
                'model_name': f'K-Means (k={n_clusters})',
                'sample_count': len(work_df),
                'features': feature_cols,
                'metrics': {
                    'inertia': round(inertia, 2),
                    'n_clusters': n_clusters,
                    'cluster_distribution': cluster_distribution
                },
                'cluster_centers': kmeans.cluster_centers_.tolist()
            }

        if not target_col:
            raise ValueError("Target column is required for supervised learning tasks.")

        # 2. SUPERVISED LEARNING (Classification / Regression)
        y_raw = work_df[target_col]

        if task_type == 'classification':
            le_target = LabelEncoder()
            y = le_target.fit_transform(y_raw.astype(str))
            classes = [str(c) for c in le_target.classes_]

            if len(classes) < 2:
                raise ValueError("Classification target must have at least 2 distinct classes.")

            X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=test_size, random_state=random_state)

            if model_name == 'Logistic Regression':
                clf = LogisticRegression(max_iter=1000, random_state=random_state)
            elif model_name == 'Decision Tree':
                clf = DecisionTreeClassifier(max_depth=5, random_state=random_state)
            elif model_name == 'Random Forest':
                clf = RandomForestClassifier(n_estimators=100, max_depth=6, random_state=random_state)
            else:
                clf = RandomForestClassifier(n_estimators=50, random_state=random_state)

            clf.fit(X_train, y_train)
            y_pred = clf.predict(X_test)

            acc = float(accuracy_score(y_test, y_pred))
            prec = float(precision_score(y_test, y_pred, average='weighted', zero_division=0))
            rec = float(recall_score(y_test, y_pred, average='weighted', zero_division=0))
            f1 = float(f1_score(y_test, y_pred, average='weighted', zero_division=0))
            cm = confusion_matrix(y_test, y_pred).tolist()

            # Feature importance if available
            feature_importances = {}
            if hasattr(clf, 'feature_importances_'):
                for f_name, imp in zip(feature_cols, clf.feature_importances_):
                    feature_importances[f_name] = round(float(imp), 4)

            return {
                'task_type': 'classification',
                'model_name': model_name,
                'target': target_col,
                'features': feature_cols,
                'classes': classes,
                'train_samples': len(X_train),
                'test_samples': len(X_test),
                'metrics': {
                    'accuracy': round(acc, 4),
                    'precision': round(prec, 4),
                    'recall': round(rec, 4),
                    'f1_score': round(f1, 4)
                },
                'confusion_matrix': {
                    'labels': classes,
                    'matrix': cm
                },
                'feature_importances': feature_importances
            }

        elif task_type == 'regression':
            y = pd.to_numeric(y_raw, errors='coerce').fillna(0).values

            X_train, X_test, y_train, y_test = train_test_split(X_scaled, y, test_size=test_size, random_state=random_state)

            if model_name == 'Linear Regression':
                reg = LinearRegression()
            elif model_name == 'Decision Tree':
                reg = DecisionTreeRegressor(max_depth=5, random_state=random_state)
            elif model_name == 'Random Forest':
                reg = RandomForestRegressor(n_estimators=100, max_depth=6, random_state=random_state)
            else:
                reg = LinearRegression()

            reg.fit(X_train, y_train)
            y_pred = reg.predict(X_test)

            mae = float(mean_absolute_error(y_test, y_pred))
            mse = float(mean_squared_error(y_test, y_pred))
            rmse = float(np.sqrt(mse))
            r2 = float(r2_score(y_test, y_pred))

            feature_importances = {}
            if hasattr(reg, 'feature_importances_'):
                for f_name, imp in zip(feature_cols, reg.feature_importances_):
                    feature_importances[f_name] = round(float(imp), 4)
            elif hasattr(reg, 'coef_'):
                for f_name, c_val in zip(feature_cols, reg.coef_):
                    feature_importances[f_name] = round(float(abs(c_val)), 4)

            return {
                'task_type': 'regression',
                'model_name': model_name,
                'target': target_col,
                'features': feature_cols,
                'train_samples': len(X_train),
                'test_samples': len(X_test),
                'metrics': {
                    'mae': round(mae, 4),
                    'mse': round(mse, 4),
                    'rmse': round(rmse, 4),
                    'r2_score': round(r2, 4)
                },
                'feature_importances': feature_importances
            }
        else:
            raise ValueError(f"Unknown task_type: {task_type}")
