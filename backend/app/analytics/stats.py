import pandas as pd
import numpy as np
from scipy import stats

class StatisticalEngine:
    @staticmethod
    def calculate_correlation_matrix(df, method='pearson'):
        numeric_df = df.select_dtypes(include=[np.number])
        if numeric_df.shape[1] < 2:
            return {'columns': list(numeric_df.columns), 'matrix': []}

        corr_matrix = numeric_df.corr(method=method).round(3)
        cols = list(corr_matrix.columns)
        matrix = []

        for r_col in cols:
            row_data = {}
            for c_col in cols:
                val = corr_matrix.loc[r_col, c_col]
                row_data[c_col] = None if np.isnan(val) else float(val)
            matrix.append({'feature': r_col, 'correlations': row_data})

        return {
            'columns': cols,
            'method': method,
            'matrix': matrix
        }

    @staticmethod
    def run_two_sample_ttest(df, num_col, group_col, group_a_val, group_b_val):
        """Two-sample independent t-test between two distinct groups"""
        if num_col not in df.columns or group_col not in df.columns:
            raise ValueError("Specified columns not found in dataset")

        sub_df = df[[num_col, group_col]].dropna()
        group_a = pd.to_numeric(sub_df[sub_df[group_col].astype(str) == str(group_a_val)][num_col], errors='coerce').dropna()
        group_b = pd.to_numeric(sub_df[sub_df[group_col].astype(str) == str(group_b_val)][num_col], errors='coerce').dropna()

        if len(group_a) < 3 or len(group_b) < 3:
            raise ValueError("Both cohorts must have at least 3 valid numerical observations.")

        t_stat, p_val = stats.ttest_ind(group_a, group_b, equal_var=False)

        mean_a = float(group_a.mean())
        mean_b = float(group_b.mean())
        significant = bool(p_val < 0.05)

        return {
            'test_type': "Welch's Two-Sample Independent T-Test",
            'numerical_feature': num_col,
            'grouping_feature': group_col,
            'group_a': {'label': str(group_a_val), 'sample_size': len(group_a), 'mean': round(mean_a, 3), 'std': round(float(group_a.std()), 3)},
            'group_b': {'label': str(group_b_val), 'sample_size': len(group_b), 'mean': round(mean_b, 3), 'std': round(float(group_b.std()), 3)},
            't_statistic': round(float(t_stat), 4),
            'p_value': round(float(p_val), 6),
            'statistically_significant': significant,
            'alpha': 0.05,
            'interpretation': (
                f"Statistically significant difference detected (p = {round(p_val, 4)} < 0.05). "
                f"Mean difference of {round(mean_a - mean_b, 3)} is unlikely to be due to chance alone."
                if significant else
                f"No statistically significant difference found (p = {round(p_val, 4)} >= 0.05). "
                f"Observed variance between group means may be attributable to sampling noise."
            )
        }

    @staticmethod
    def run_one_way_anova(df, num_col, group_col):
        """One-way ANOVA across 3 or more groups"""
        if num_col not in df.columns or group_col not in df.columns:
            raise ValueError("Specified columns not found in dataset")

        sub_df = df[[num_col, group_col]].dropna()
        sub_df[num_col] = pd.to_numeric(sub_df[num_col], errors='coerce')
        sub_df = sub_df.dropna()

        groups = [group[num_col].values for _, group in sub_df.groupby(group_col) if len(group) >= 3]
        if len(groups) < 2:
            raise ValueError("At least 2 groups with >= 3 observations each are required for ANOVA.")

        f_stat, p_val = stats.f_oneway(*groups)
        significant = bool(p_val < 0.05)

        group_summaries = []
        for name, grp in sub_df.groupby(group_col):
            group_summaries.append({
                'group': str(name),
                'size': len(grp),
                'mean': round(float(grp[num_col].mean()), 3),
                'std': round(float(grp[num_col].std()), 3) if len(grp) > 1 else 0.0
            })

        return {
            'test_type': 'One-Way Analysis of Variance (ANOVA)',
            'numerical_feature': num_col,
            'grouping_feature': group_col,
            'f_statistic': round(float(f_stat), 4),
            'p_value': round(float(p_val), 6),
            'statistically_significant': significant,
            'group_summaries': group_summaries,
            'interpretation': (
                f"Significant variance across groups detected (F = {round(f_stat, 3)}, p = {round(p_val, 4)} < 0.05). "
                f"At least one group mean significantly differs from the others."
                if significant else
                f"No significant variance detected between categorical groups (F = {round(f_stat, 3)}, p = {round(p_val, 4)} >= 0.05)."
            )
        }

    @staticmethod
    def run_chi_square_test(df, cat_col_1, cat_col_2):
        """Chi-Square Test of Independence for two categorical variables"""
        if cat_col_1 not in df.columns or cat_col_2 not in df.columns:
            raise ValueError("Specified columns not found in dataset")

        sub_df = df[[cat_col_1, cat_col_2]].dropna()
        contingency_table = pd.crosstab(sub_df[cat_col_1].astype(str), sub_df[cat_col_2].astype(str))

        if contingency_table.shape[0] < 2 or contingency_table.shape[1] < 2:
            raise ValueError("Both variables must possess at least 2 distinct categories for Chi-Square test.")

        chi2, p_val, dof, expected = stats.chi2_contingency(contingency_table)
        n = contingency_table.sum().sum()
        cramers_v = np.sqrt(chi2 / (n * (min(contingency_table.shape) - 1)))
        significant = bool(p_val < 0.05)

        return {
            'test_type': 'Chi-Square Test of Independence',
            'variable_1': cat_col_1,
            'variable_2': cat_col_2,
            'chi2_statistic': round(float(chi2), 4),
            'p_value': round(float(p_val), 6),
            'degrees_of_freedom': int(dof),
            'cramers_v': round(float(cramers_v), 3),
            'statistically_significant': significant,
            'contingency_table': contingency_table.to_dict(),
            'interpretation': (
                f"Significant association found between {cat_col_1} and {cat_col_2} (Chi2 = {round(chi2, 2)}, p < 0.05). "
                f"Cramer's V effect size is {round(cramers_v, 3)}."
                if significant else
                f"No significant association identified between {cat_col_1} and {cat_col_2} (p = {round(p_val, 4)} >= 0.05)."
            )
        }
