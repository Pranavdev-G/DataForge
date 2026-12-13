import os
import pandas as pd
import numpy as np
from flask import current_app
from app.models import db, Dataset, DatasetVersion, CleaningLog
from app.services.dataset_service import DatasetService
from app.cleaning.profiler import DataProfiler

class DataCleaner:
    @staticmethod
    def apply_cleaning_operations(dataset_id, user_id, operations):
        """
        Executes a sequence of user-specified cleaning operations on the current dataset version.
        Creates a new immutable DatasetVersion and logs each operation in CleaningLog.
        Never modifies raw or prior versions in-place.
        """
        dataset = Dataset.query.get(dataset_id)
        if not dataset:
            raise ValueError("Dataset not found")

        current_version = DatasetVersion.query.get(dataset.current_version_id)
        if not current_version:
            raise ValueError("Current dataset version not found")

        df = DatasetService.load_dataframe(current_version.file_path, current_version.file_format)
        initial_row_count = len(df)
        applied_logs = []

        for op in operations:
            op_type = op.get('type')
            col = op.get('column')
            params = op.get('params', {})

            if op_type == 'REMOVE_DUPLICATES':
                before_cnt = len(df)
                subset = params.get('subset')
                df = df.drop_duplicates(subset=subset, keep='first')
                affected = before_cnt - len(df)
                applied_logs.append({
                    'operation': 'REMOVE_DUPLICATES',
                    'column': ','.join(subset) if subset else 'ALL',
                    'before_rule': {'row_count_before': before_cnt},
                    'after_rule': {'row_count_after': len(df)},
                    'affected_rows': affected
                })

            elif op_type == 'FILL_MISSING':
                strategy = params.get('strategy', 'mean') # mean, median, mode, constant, forward_fill, backward_fill
                if col and col in df.columns:
                    before_nulls = int(df[col].isnull().sum())
                    if strategy == 'mean' and pd.api.types.is_numeric_dtype(df[col]):
                        val = float(df[col].mean())
                        df[col] = df[col].fillna(val)
                    elif strategy == 'median' and pd.api.types.is_numeric_dtype(df[col]):
                        val = float(df[col].median())
                        df[col] = df[col].fillna(val)
                    elif strategy == 'mode':
                        mode_val = df[col].mode()
                        val = mode_val[0] if len(mode_val) > 0 else None
                        if val is not None:
                            df[col] = df[col].fillna(val)
                    elif strategy == 'constant':
                        const_val = params.get('value', '')
                        df[col] = df[col].fillna(const_val)
                    elif strategy == 'forward_fill':
                        df[col] = df[col].ffill()
                    elif strategy == 'backward_fill':
                        df[col] = df[col].bfill()

                    applied_logs.append({
                        'operation': f'FILL_MISSING_{strategy.upper()}',
                        'column': col,
                        'before_rule': {'missing_count': before_nulls},
                        'after_rule': {'strategy': strategy, 'value_applied': str(params.get('value', strategy))},
                        'affected_rows': before_nulls - int(df[col].isnull().sum())
                    })

            elif op_type == 'DROP_MISSING_ROWS':
                before_cnt = len(df)
                if col and col in df.columns:
                    df = df.dropna(subset=[col])
                else:
                    how = params.get('how', 'any') # any, all
                    df = df.dropna(how=how)
                affected = before_cnt - len(df)
                applied_logs.append({
                    'operation': 'DROP_MISSING_ROWS',
                    'column': col or 'ALL',
                    'before_rule': {'row_count_before': before_cnt},
                    'after_rule': {'row_count_after': len(df)},
                    'affected_rows': affected
                })

            elif op_type == 'STANDARDIZE_CATEGORIES':
                mapping = params.get('mapping', {}) # e.g. {"M": "Male", "male": "Male", "MALE": "Male"}
                to_lower = params.get('to_lowercase', False)
                strip_spaces = params.get('strip_spaces', True)

                if col and col in df.columns:
                    before_sample = df[col].dropna().head(10).tolist()
                    if strip_spaces and pd.api.types.is_object_dtype(df[col]):
                        df[col] = df[col].astype(str).str.strip()
                    if to_lower and pd.api.types.is_object_dtype(df[col]):
                        df[col] = df[col].astype(str).str.lower()
                    if mapping:
                        df[col] = df[col].replace(mapping)

                    applied_logs.append({
                        'operation': 'STANDARDIZE_CATEGORIES',
                        'column': col,
                        'before_rule': {'sample_before': before_sample},
                        'after_rule': {'mapping': mapping, 'to_lowercase': to_lower, 'strip_spaces': strip_spaces},
                        'affected_rows': len(df)
                    })

            elif op_type == 'HANDLE_OUTLIERS':
                method = params.get('method', 'iqr') # iqr, zscore
                action = params.get('action', 'clip') # clip (winsorize) or remove
                if col and col in df.columns and pd.api.types.is_numeric_dtype(df[col]):
                    num_series = pd.to_numeric(df[col], errors='coerce')
                    q1 = float(num_series.quantile(0.25))
                    q3 = float(num_series.quantile(0.75))
                    iqr = q3 - q1
                    lower = q1 - 1.5 * iqr
                    upper = q3 + 1.5 * iqr

                    outlier_mask = (num_series < lower) | (num_series > upper)
                    affected = int(outlier_mask.sum())

                    if action == 'clip':
                        df[col] = num_series.clip(lower=lower, upper=upper)
                    elif action == 'remove':
                        df = df[~outlier_mask]

                    applied_logs.append({
                        'operation': f'HANDLE_OUTLIERS_{action.upper()}',
                        'column': col,
                        'before_rule': {'method': method, 'lower_bound': lower, 'upper_bound': upper},
                        'after_rule': {'action': action},
                        'affected_rows': affected
                    })

            elif op_type == 'CONVERT_TYPE':
                target_type = params.get('target_type') # integer, float, string, datetime
                if col and col in df.columns:
                    try:
                        if target_type == 'integer':
                            df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0).astype(int)
                        elif target_type == 'float':
                            df[col] = pd.to_numeric(df[col], errors='coerce').astype(float)
                        elif target_type == 'string':
                            df[col] = df[col].astype(str)
                        elif target_type == 'datetime':
                            df[col] = pd.to_datetime(df[col], errors='coerce')

                        applied_logs.append({
                            'operation': 'CONVERT_TYPE',
                            'column': col,
                            'before_rule': {'type_before': str(df[col].dtype)},
                            'after_rule': {'target_type': target_type},
                            'affected_rows': len(df)
                        })
                    except Exception as e:
                        pass

            elif op_type == 'RENAME_COLUMN':
                new_name = params.get('new_name')
                if col and col in df.columns and new_name:
                    df = df.rename(columns={col: new_name})
                    applied_logs.append({
                        'operation': 'RENAME_COLUMN',
                        'column': col,
                        'before_rule': {'old_name': col},
                        'after_rule': {'new_name': new_name},
                        'affected_rows': len(df)
                    })

            elif op_type == 'DROP_COLUMN':
                if col and col in df.columns:
                    df = df.drop(columns=[col])
                    applied_logs.append({
                        'operation': 'DROP_COLUMN',
                        'column': col,
                        'before_rule': {'column_dropped': col},
                        'after_rule': {},
                        'affected_rows': len(df)
                    })

        # Profile the newly cleaned dataset
        new_profile = DataProfiler.profile_dataframe(df)
        new_row_count, new_col_count = df.shape
        new_cols_meta = DatasetService.extract_columns_metadata(df)

        # Create new version
        new_version_num = current_version.version_number + 1
        proc_dir = current_app.config['PROCESSED_DIRECTORY']
        new_filename = f"{dataset.id}_v{new_version_num}_clean.parquet"
        new_path = os.path.join(proc_dir, new_filename)
        DatasetService.save_dataframe_as_parquet(df, new_path)

        new_version = DatasetVersion(
            dataset_id=dataset.id,
            version_number=new_version_num,
            version_type='CLEAN',
            file_path=new_path,
            file_format='parquet',
            row_count=new_row_count,
            column_count=new_col_count,
            file_size_bytes=os.path.getsize(new_path),
            parent_version_id=current_version.id,
            profile_summary=new_profile,
            quality_score=new_profile.get('quality_score', 100.0)
        )
        db.session.add(new_version)
        db.session.commit()

        # Update dataset pointer and metadata
        dataset.current_version_id = new_version.id
        dataset.row_count = new_row_count
        dataset.column_count = new_col_count
        dataset.columns_metadata = new_cols_meta
        dataset.file_size_bytes = new_version.file_size_bytes

        # Persist cleaning logs
        for log_entry in applied_logs:
            c_log = CleaningLog(
                dataset_id=dataset.id,
                from_version_id=current_version.id,
                to_version_id=new_version.id,
                user_id=user_id,
                operation=log_entry['operation'],
                column_name=log_entry.get('column'),
                before_rule=log_entry.get('before_rule', {}),
                after_rule=log_entry.get('after_rule', {}),
                affected_rows=log_entry.get('affected_rows', 0)
            )
            db.session.add(c_log)

        db.session.commit()
        return new_version, applied_logs
