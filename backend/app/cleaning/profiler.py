import pandas as pd
import numpy as np
from app.services.dataset_service import infer_column_type

class DataProfiler:
    @staticmethod
    def profile_dataframe(df):
        total_rows, total_cols = df.shape
        if total_rows == 0:
            return {
                'row_count': 0,
                'column_count': total_cols,
                'missing_summary': {'total_missing': 0, 'missing_percentage': 0.0, 'columns': {}},
                'duplicate_summary': {'duplicate_count': 0, 'duplicate_percentage': 0.0},
                'columns_profile': {},
                'quality_score': 100.0,
                'quality_breakdown': {'completeness': 100, 'uniqueness': 100, 'validity': 100}
            }

        # 1. Missing Values Analysis
        null_counts = df.isnull().sum()
        total_missing = int(null_counts.sum())
        total_cells = total_rows * total_cols
        missing_pct = round((total_missing / max(total_cells, 1)) * 100, 2)

        missing_by_col = {}
        for col in df.columns:
            cnt = int(null_counts[col])
            pct = round((cnt / total_rows) * 100, 2)
            if cnt > 0:
                missing_by_col[col] = {'count': cnt, 'percentage': pct}

        # 2. Duplicate Records Analysis
        duplicate_mask = df.duplicated()
        duplicate_count = int(duplicate_mask.sum())
        duplicate_pct = round((duplicate_count / total_rows) * 100, 2)

        # 3. Column-Level Profiling (Data types, Invalid values, Outliers, Inconsistent categories)
        columns_profile = {}
        total_outliers_detected = 0
        inconsistent_categories_detected = 0
        invalid_values_detected = 0

        for col in df.columns:
            series = df[col]
            inferred_type = infer_column_type(series)
            non_null = series.dropna()
            unique_cnt = int(non_null.nunique())

            col_profile = {
                'type': inferred_type,
                'null_count': int(null_counts[col]),
                'null_percentage': round((int(null_counts[col]) / total_rows) * 100, 2),
                'unique_count': unique_cnt,
                'outliers': {'iqr_count': 0, 'zscore_count': 0, 'lower_bound': None, 'upper_bound': None, 'sample_outliers': []},
                'inconsistent_categories': [],
                'invalid_values': {'count': 0, 'reasons': []}
            }

            # Outlier & Numeric Checks for Numerical Columns
            if inferred_type in ['integer', 'float'] and len(non_null) > 0:
                num_series = pd.to_numeric(non_null, errors='coerce').dropna()
                if len(num_series) > 4:
                    q1 = float(num_series.quantile(0.25))
                    q3 = float(num_series.quantile(0.75))
                    iqr = q3 - q1
                    lower_bound = q1 - 1.5 * iqr
                    upper_bound = q3 + 1.5 * iqr

                    iqr_outliers = num_series[(num_series < lower_bound) | (num_series > upper_bound)]
                    iqr_count = len(iqr_outliers)

                    # Z-Score check
                    mean = float(num_series.mean())
                    std = float(num_series.std())
                    zscore_count = 0
                    if std > 0:
                        z_scores = np.abs((num_series - mean) / std)
                        zscore_count = int((z_scores > 3.0).sum())

                    col_profile['outliers'] = {
                        'iqr_count': int(iqr_count),
                        'zscore_count': int(zscore_count),
                        'lower_bound': round(lower_bound, 3),
                        'upper_bound': round(upper_bound, 3),
                        'sample_outliers': [round(float(v), 3) for v in iqr_outliers.head(5).tolist()]
                    }
                    total_outliers_detected += iqr_count

                # Inappropriate negative check for likely non-negative columns (age, income, price, count, quantity, duration)
                col_lower = col.lower()
                if any(term in col_lower for term in ['age', 'income', 'salary', 'price', 'cost', 'count', 'quantity', 'qty', 'year', 'experience']):
                    negative_count = int((num_series < 0).sum())
                    if negative_count > 0:
                        col_profile['invalid_values']['count'] += negative_count
                        col_profile['invalid_values']['reasons'].append(f"{negative_count} negative values detected in non-negative domain field.")
                        invalid_values_detected += negative_count

            # Inconsistent categorical values detection
            elif inferred_type in ['string', 'categorical'] and len(non_null) > 0:
                str_series = non_null.astype(str).str.strip()
                val_counts = str_series.value_counts().to_dict()

                # Group by normalized lowercase representation
                normalized_map = {}
                for raw_val in val_counts.keys():
                    norm = raw_val.lower().replace('-', '').replace('_', '').replace(' ', '')
                    normalized_map.setdefault(norm, []).append(raw_val)

                inconsistent_clusters = []
                for norm_key, variants in normalized_map.items():
                    if len(variants) > 1:
                        inconsistent_clusters.append({
                            'variants': variants,
                            'total_frequency': sum(val_counts[v] for v in variants),
                            'suggested_canonical': max(variants, key=lambda v: val_counts[v])
                        })
                        inconsistent_categories_detected += 1

                col_profile['inconsistent_categories'] = inconsistent_clusters

            columns_profile[col] = col_profile

        # 4. Transparent Data Quality Score Calculation
        # Completeness: based on missing cell percentage (weight: 40%)
        completeness_score = max(0.0, 100.0 - (missing_pct * 2.5))
        # Uniqueness: based on duplicate row percentage (weight: 30%)
        uniqueness_score = max(0.0, 100.0 - (duplicate_pct * 3.0))
        # Validity: based on invalid values and severe outliers (weight: 30%)
        invalid_ratio = (invalid_values_detected + min(total_outliers_detected, total_rows * 0.1)) / max(total_rows, 1)
        validity_score = max(0.0, 100.0 - (invalid_ratio * 100.0))

        quality_score = round(
            (completeness_score * 0.4) + (uniqueness_score * 0.3) + (validity_score * 0.3),
            1
        )

        return {
            'row_count': total_rows,
            'column_count': total_cols,
            'missing_summary': {
                'total_missing': total_missing,
                'missing_percentage': missing_pct,
                'columns_affected_count': len(missing_by_col),
                'columns': missing_by_col
            },
            'duplicate_summary': {
                'duplicate_count': duplicate_count,
                'duplicate_percentage': duplicate_pct
            },
            'outliers_summary': {
                'total_outliers_flagged': total_outliers_detected
            },
            'inconsistent_categories_summary': {
                'total_inconsistent_clusters': inconsistent_categories_detected
            },
            'columns_profile': columns_profile,
            'quality_score': quality_score,
            'quality_breakdown': {
                'completeness': round(completeness_score, 1),
                'uniqueness': round(uniqueness_score, 1),
                'validity': round(validity_score, 1)
            }
        }
