import pytest
from app.utils.sample_datasets import SampleDataGenerator
from app.analytics.eda import ExploratoryAnalysis
from app.analytics.stats import StatisticalEngine
from app.analytics.ml import MachineLearningEngine
from app.analytics.insights import InsightEngine

def test_descriptive_stats_and_recommendations():
    df = SampleDataGenerator.generate_student_performance(200)
    stats = ExploratoryAnalysis.calculate_descriptive_statistics(df)
    assert 'final_exam_score' in stats['numerical_columns']
    assert 'mean' in stats['numerical_columns']['final_exam_score']
    assert 'median' in stats['numerical_columns']['final_exam_score']

    recs = ExploratoryAnalysis.recommend_visualizations(df)
    assert len(recs) >= 3
    assert any(r['chart_type'] == 'histogram' for r in recs)

def test_hypothesis_testing():
    df = SampleDataGenerator.generate_student_performance(300)
    # T-test
    ttest_res = StatisticalEngine.run_two_sample_ttest(
        df,
        num_col='final_exam_score',
        group_col='parent_education',
        group_a_val='Bachelor',
        group_b_val='High School'
    )
    assert 't_statistic' in ttest_res
    assert 'p_value' in ttest_res

    # ANOVA
    anova_res = StatisticalEngine.run_one_way_anova(
        df,
        num_col='final_exam_score',
        group_col='parent_education'
    )
    assert 'f_statistic' in anova_res
    assert 'p_value' in anova_res

def test_ml_training_classification_and_regression():
    df = SampleDataGenerator.generate_customer_churn(300).dropna()
    
    # Classification
    clf_res = MachineLearningEngine.train_model(
        df,
        task_type='classification',
        model_name='Random Forest',
        target_col='churn',
        feature_cols=['monthly_charges', 'tenure_months', 'age']
    )
    assert 'accuracy' in clf_res['metrics']
    assert 'f1_score' in clf_res['metrics']
    assert clf_res['train_samples'] > 100

    # Regression
    reg_res = MachineLearningEngine.train_model(
        df,
        task_type='regression',
        model_name='Linear Regression',
        target_col='total_charges',
        feature_cols=['monthly_charges', 'tenure_months']
    )
    assert 'r2_score' in reg_res['metrics']
    assert 'rmse' in reg_res['metrics']

def test_grounded_insights_engine():
    df = SampleDataGenerator.generate_student_performance(400)
    insights = InsightEngine.generate_insights(df)
    assert len(insights) > 0
    assert any(ins['category'] in ['DATA_QUALITY', 'STATISTICAL_ASSOCIATION', 'DISTRIBUTION', 'GENERAL'] for ins in insights)
