import os
import uuid
import pandas as pd
import numpy as np
import polars as pl
from flask import current_app
from app.models import db, Dataset, DatasetVersion, Submission, Form

def infer_column_type(series):
    """Accurately infers column data type for profiling & schema tracking"""
    non_null = series.dropna()
    if len(non_null) == 0:
        return 'string'

    if pd.api.types.is_bool_dtype(series):
        return 'boolean'
    if pd.api.types.is_integer_dtype(series):
        return 'integer'
    if pd.api.types.is_float_dtype(series):
        return 'float'
    if pd.api.types.is_datetime64_any_dtype(series):
        return 'datetime'
    
    # Try datetime parse sample
    sample = non_null.astype(str).head(50)
    try:
        pd.to_datetime(sample)
        return 'datetime'
    except (ValueError, TypeError):
        pass

    # Check cardinality for categorical
    unique_count = non_null.nunique()
    if unique_count / max(len(non_null), 1) < 0.2 and unique_count < 50:
        return 'categorical'

    return 'string'

class DatasetService:
    @staticmethod
    def load_dataframe(file_path, file_format=None, nrows=None):
        """Loads a file into a Pandas DataFrame safely"""
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")

        fmt = file_format.lower() if file_format else file_path.split('.')[-1].lower()

        if fmt == 'csv':
            try:
                return pd.read_csv(file_path, nrows=nrows, low_memory=False, encoding='utf-8')
            except UnicodeDecodeError:
                return pd.read_csv(file_path, nrows=nrows, low_memory=False, encoding='latin1')
        elif fmt in ['xlsx', 'xls']:
            return pd.read_excel(file_path, nrows=nrows)
        elif fmt == 'json':
            return pd.read_json(file_path)
        elif fmt == 'parquet':
            return pd.read_parquet(file_path)
        else:
            raise ValueError(f"Unsupported file format: {fmt}")

    @staticmethod
    def save_dataframe_as_parquet(df, target_path):
        """Saves a DataFrame cleanly to Parquet for high-speed analytical reads"""
        os.makedirs(os.path.dirname(target_path), exist_ok=True)
        # Ensure object columns with mixed types are cast cleanly to string for parquet serialization
        df_clean = df.copy()
        for col in df_clean.columns:
            if df_clean[col].dtype == 'object':
                df_clean[col] = df_clean[col].astype(str).replace('nan', None).replace('None', None)
        df_clean.to_parquet(target_path, index=False, engine='pyarrow')

    @staticmethod
    def extract_columns_metadata(df):
        metadata = []
        for col in df.columns:
            inferred = infer_column_type(df[col])
            metadata.append({
                'name': col,
                'type': inferred,
                'null_count': int(df[col].isnull().sum()),
                'unique_count': int(df[col].nunique())
            })
        return metadata

    @staticmethod
    def create_dataset_from_file(project_id, user_id, name, description, file_obj, filename):
        ext = filename.rsplit('.', 1)[-1].lower()
        if ext not in ['csv', 'xlsx', 'xls', 'json', 'parquet']:
            raise ValueError(f"Unsupported file format '.{ext}'. Supported: CSV, XLSX, JSON, Parquet")

        raw_dir = current_app.config['UPLOAD_DIRECTORY']
        proc_dir = current_app.config['PROCESSED_DIRECTORY']
        
        file_uuid = str(uuid.uuid4())
        saved_filename = f"{file_uuid}_{filename}"
        raw_path = os.path.join(raw_dir, saved_filename)
        file_obj.save(raw_path)

        file_size = os.path.getsize(raw_path)
        df = DatasetService.load_dataframe(raw_path, ext)
        row_count, col_count = df.shape
        cols_meta = DatasetService.extract_columns_metadata(df)

        # Create base Dataset record
        dataset = Dataset(
            project_id=project_id,
            user_id=user_id,
            name=name,
            description=description,
            source_type='UPLOAD',
            raw_file_path=raw_path,
            file_format=ext,
            row_count=row_count,
            column_count=col_count,
            file_size_bytes=file_size,
            columns_metadata=cols_meta
        )
        db.session.add(dataset)
        db.session.commit()

        # Create RAW Version 1 (Parquet storage)
        v1_filename = f"{dataset.id}_v1_raw.parquet"
        v1_path = os.path.join(proc_dir, v1_filename)
        DatasetService.save_dataframe_as_parquet(df, v1_path)

        v1_id = str(uuid.uuid4())
        v1 = DatasetVersion(
            id=v1_id,
            dataset_id=dataset.id,
            version_number=1,
            version_type='RAW',
            file_path=v1_path,
            file_format='parquet',
            row_count=row_count,
            column_count=col_count,
            file_size_bytes=os.path.getsize(v1_path)
        )
        db.session.add(v1)
        db.session.commit()

        dataset.current_version_id = v1.id
        db.session.commit()

        return dataset, v1

    @staticmethod
    def create_dataset_from_form_submissions(form_id, user_id, dataset_name):
        form = Form.query.get(form_id)
        if not form:
            raise ValueError("Form not found")

        submissions = Submission.query.filter_by(form_id=form.id).all()
        if not submissions:
            raise ValueError("No submissions available to convert to dataset")

        records = [s.submission_data for s in submissions]
        df = pd.DataFrame(records)

        proc_dir = current_app.config['PROCESSED_DIRECTORY']
        dataset_id = str(uuid.uuid4())
        v1_filename = f"{dataset_id}_v1_raw.parquet"
        v1_path = os.path.join(proc_dir, v1_filename)

        DatasetService.save_dataframe_as_parquet(df, v1_path)
        row_count, col_count = df.shape
        cols_meta = DatasetService.extract_columns_metadata(df)

        dataset = Dataset(
            id=dataset_id,
            project_id=form.project_id,
            user_id=user_id,
            name=dataset_name or f"Survey Dataset: {form.title}",
            description=f"Generated from {len(submissions)} submissions of form '{form.title}'.",
            source_type='FORM_SUBMISSION',
            raw_file_path=v1_path,
            file_format='parquet',
            row_count=row_count,
            column_count=col_count,
            file_size_bytes=os.path.getsize(v1_path),
            columns_metadata=cols_meta
        )
        db.session.add(dataset)
        db.session.commit()

        v1_id = str(uuid.uuid4())
        v1 = DatasetVersion(
            id=v1_id,
            dataset_id=dataset.id,
            version_number=1,
            version_type='RAW',
            file_path=v1_path,
            file_format='parquet',
            row_count=row_count,
            column_count=col_count,
            file_size_bytes=os.path.getsize(v1_path)
        )
        db.session.add(v1)
        dataset.current_version_id = v1.id
        db.session.commit()


        return dataset

    @staticmethod
    def get_paginated_records(version, page=1, limit=50, sort_by=None, sort_dir='asc', search=None, filters=None):
        """
        Efficiently fetches paginated records from a dataset version with server-side filter, search and sort.
        """
        df = DatasetService.load_dataframe(version.file_path, version.file_format)
        
        # Apply global text search across columns
        if search and search.strip():
            query_str = search.strip().lower()
            mask = df.astype(str).apply(lambda row: row.str.lower().str.contains(query_str, regex=False)).any(axis=1)
            df = df[mask]

        # Apply column filters if provided
        if filters and isinstance(filters, dict):
            for col, filter_val in filters.items():
                if col in df.columns and filter_val is not None:
                    df = df[df[col].astype(str).str.contains(str(filter_val), case=False, na=False)]

        total_records = len(df)

        # Apply sorting
        if sort_by and sort_by in df.columns:
            ascending = (sort_dir.lower() != 'desc')
            df = df.sort_values(by=sort_by, ascending=ascending)

        # Apply pagination slice
        start_idx = (page - 1) * limit
        end_idx = start_idx + limit
        paginated_df = df.iloc[start_idx:end_idx]

        # Convert to JSON serializable dictionaries (handle NaN, NaT, Inf)
        records = paginated_df.replace({np.nan: None, np.inf: None, -np.inf: None}).to_dict(orient='records')

        return {
            'records': records,
            'total': total_records,
            'page': page,
            'limit': limit,
            'columns': list(df.columns)
        }
