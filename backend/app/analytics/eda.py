import pandas as pd
import numpy as np

class ExploratoryAnalysis:
    @staticmethod
    def calculate_descriptive_statistics(df):
        total_rows = len(df)
        numerical_stats = {}
        categorical_stats = {}

        # 1. Numerical Columns
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        for col in numeric_cols:
            series = pd.to_numeric(df[col], errors='coerce').dropna()
            if len(series) > 0:
                q1 = float(series.quantile(0.25))
                q3 = float(series.quantile(0.75))
                iqr = q3 - q1
                numerical_stats[col] = {
                    'count': int(len(series)),
                    'missing_count': int(df[col].isnull().sum()),
                    'mean': round(float(series.mean()), 3),
                    'median': round(float(series.median()), 3),
                    'std': round(float(series.std()), 3) if len(series) > 1 else 0.0,
                    'variance': round(float(series.var()), 3) if len(series) > 1 else 0.0,
                    'min': round(float(series.min()), 3),
                    'max': round(float(series.max()), 3),
                    'q1': round(q1, 3),
                    'q3': round(q3, 3),
                    'iqr': round(iqr, 3),
                    'skewness': round(float(series.skew()), 3) if len(series) > 2 else 0.0
                }

        # 2. Categorical / String Columns
        non_numeric_cols = [c for c in df.columns if c not in numeric_cols]
        for col in non_numeric_cols:
            series = df[col].dropna().astype(str).str.strip()
            if len(series) > 0:
                top_counts = series.value_counts()
                top_cat = top_counts.index[0] if len(top_counts) > 0 else None
                top_freq = int(top_counts.iloc[0]) if len(top_counts) > 0 else 0
                
                # Frequency distribution top 10
                distribution = {}
                for k, v in top_counts.head(10).items():
                    distribution[str(k)] = {
                        'count': int(v),
                        'percentage': round((int(v) / max(len(series), 1)) * 100, 2)
                    }

                categorical_stats[col] = {
                    'count': int(len(series)),
                    'missing_count': int(df[col].isnull().sum()),
                    'unique_count': int(series.nunique()),
                    'most_frequent_category': top_cat,
                    'most_frequent_count': top_freq,
                    'most_frequent_percentage': round((top_freq / max(len(series), 1)) * 100, 2),
                    'distribution': distribution
                }

        return {
            'total_rows': total_rows,
            'numerical_columns': numerical_stats,
            'categorical_columns': categorical_stats
        }

    @staticmethod
    def recommend_visualizations(df):
        numeric_cols = list(df.select_dtypes(include=[np.number]).columns)
        cat_cols = [c for c in df.columns if c not in numeric_cols]
        recommendations = []

        # 1. Distribution recommendations (Histograms)
        for col in numeric_cols[:4]:
            recommendations.append({
                'chart_type': 'histogram',
                'title': f'Distribution of {col}',
                'x_axis': col,
                'y_axis': 'Frequency',
                'reason': f'Numerical column with continuous spread suitable for density and skewness observation.'
            })

        # 2. Categorical Frequencies (Bar Charts)
        for col in cat_cols[:4]:
            unique_cnt = df[col].nunique()
            if 1 < unique_cnt <= 15:
                recommendations.append({
                    'chart_type': 'bar',
                    'title': f'Category Breakdown of {col}',
                    'x_axis': col,
                    'y_axis': 'Count',
                    'reason': f'Categorical column with {unique_cnt} distinct classes ideal for frequency comparison.'
                })

        # 3. Numerical vs Numerical (Scatter Plots)
        if len(numeric_cols) >= 2:
            recommendations.append({
                'chart_type': 'scatter',
                'title': f'{numeric_cols[0]} vs {numeric_cols[1]} Correlation',
                'x_axis': numeric_cols[0],
                'y_axis': numeric_cols[1],
                'reason': 'Pairwise numerical comparison to detect linear/non-linear clusters and relationships.'
            })

        # 4. Box plots (Outlier / Spread by Category)
        if len(numeric_cols) >= 1 and len(cat_cols) >= 1:
            cat_candidates = [c for c in cat_cols if df[c].nunique() <= 8]
            if cat_candidates:
                recommendations.append({
                    'chart_type': 'box',
                    'title': f'{numeric_cols[0]} Distribution by {cat_candidates[0]}',
                    'x_axis': cat_candidates[0],
                    'y_axis': numeric_cols[0],
                    'reason': 'Box plot reveals quartile dispersion and outlier variance across categorical cohorts.'
                })

        # 5. Correlation Heatmap
        if len(numeric_cols) >= 2:
            recommendations.append({
                'chart_type': 'heatmap',
                'title': 'Feature Pearson Correlation Matrix',
                'features': numeric_cols[:8],
                'reason': 'Comprehensive multi-variable correlation analysis across all numerical metrics.'
            })

        return recommendations
