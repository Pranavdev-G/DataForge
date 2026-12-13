import numpy as np
import pandas as pd

class InsightEngine:
    @staticmethod
    def generate_insights(df, profile=None):
        """
        Generates grounded, rigorous academic insights from dataset distributions,
        correlations, missingness, and outliers without hallucination.
        """
        insights = []
        total_rows = len(df)
        if total_rows == 0:
            return [{'category': 'GENERAL', 'severity': 'INFO', 'title': 'Empty Dataset', 'message': 'Dataset contains zero records.'}]

        # 1. Quality & Missingness Insights
        null_counts = df.isnull().sum()
        high_missing = [col for col in df.columns if (null_counts[col] / total_rows) > 0.15]
        if high_missing:
            insights.append({
                'category': 'DATA_QUALITY',
                'severity': 'WARNING',
                'title': 'High Proportion of Missing Observations',
                'message': f"Columns {', '.join(high_missing)} exhibit over 15% missing values. Imputation or column omission should be evaluated before econometric modeling.",
                'affected_columns': high_missing
            })

        # 2. Duplicate Records Insights
        dup_count = int(df.duplicated().sum())
        if dup_count > 0:
            dup_pct = round((dup_count / total_rows) * 100, 1)
            insights.append({
                'category': 'DATA_QUALITY',
                'severity': 'INFO' if dup_pct < 5 else 'WARNING',
                'title': 'Duplicate Records Detected',
                'message': f"Found {dup_count} duplicate rows ({dup_pct}% of total sample). Deduplication is advised to eliminate sample weighting bias."
            })

        # 3. Correlation Associations
        numeric_df = df.select_dtypes(include=[np.number])
        if numeric_df.shape[1] >= 2:
            corr = numeric_df.corr().abs()
            np.fill_diagonal(corr.values, 0)
            
            strong_pairs = []
            for i in range(len(corr.columns)):
                for j in range(i + 1, len(corr.columns)):
                    c_val = corr.iloc[i, j]
                    if c_val >= 0.65:
                        strong_pairs.append((corr.columns[i], corr.columns[j], round(c_val, 2)))

            for f1, f2, r_val in strong_pairs[:3]:
                insights.append({
                    'category': 'STATISTICAL_ASSOCIATION',
                    'severity': 'INFO',
                    'title': f'Strong Correlation: {f1} & {f2}',
                    'message': f"Variables '{f1}' and '{f2}' show a strong linear association (|r| = {r_val}). Note that correlation indicates mutual covariance rather than direct causation.",
                    'affected_columns': [f1, f2]
                })

        # 4. Outlier & Skewness Insights
        for col in numeric_df.columns:
            series = numeric_df[col].dropna()
            if len(series) > 10:
                skew = series.skew()
                if abs(skew) > 1.5:
                    direction = 'right-skewed (positive tail)' if skew > 0 else 'left-skewed (negative tail)'
                    insights.append({
                        'category': 'DISTRIBUTION',
                        'severity': 'INFO',
                        'title': f'Substantial Skewness in {col}',
                        'message': f"The distribution of '{col}' is markedly {direction} (skewness = {round(skew, 2)}). Logarithmic or Box-Cox transformations may normalize distribution for parametric tests.",
                        'affected_columns': [col]
                    })

        # 5. Categorical Class Imbalance
        cat_cols = [c for c in df.columns if c not in numeric_df.columns]
        for col in cat_cols:
            s = df[col].dropna()
            if len(s) > 0 and 1 < s.nunique() <= 10:
                top_freq_pct = (s.value_counts().iloc[0] / len(s)) * 100
                if top_freq_pct > 80:
                    top_name = s.value_counts().index[0]
                    insights.append({
                        'category': 'CLASS_BALANCE',
                        'severity': 'WARNING',
                        'title': f'Severe Imbalance in Category: {col}',
                        'message': f"The majority class '{top_name}' accounts for {round(top_freq_pct, 1)}% of observations in '{col}'. Models trained on this feature may suffer from majority class bias.",
                        'affected_columns': [col]
                    })

        if not insights:
            insights.append({
                'category': 'GENERAL',
                'severity': 'INFO',
                'title': 'Balanced Dataset Profile',
                'message': 'No critical anomalies, severe collinearity, or extreme missingness detected in preliminary automated scan.'
            })

        return insights
