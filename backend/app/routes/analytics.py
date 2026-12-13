from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import db, Dataset, DatasetVersion, AnalysisResult
from app.services.dataset_service import DatasetService
from app.analytics.eda import ExploratoryAnalysis
from app.analytics.stats import StatisticalEngine
from app.analytics.ml import MachineLearningEngine
from app.analytics.insights import InsightEngine
from app.auth.security import role_required, log_audit

analytics_bp = Blueprint('analytics', __name__)

def get_target_dataframe(dataset_id, version_id=None):
    dataset = Dataset.query.get(dataset_id)
    if not dataset:
        raise ValueError("Dataset not found")
    
    target_v_id = version_id or dataset.current_version_id
    version = DatasetVersion.query.get(target_v_id)
    if not version or version.dataset_id != dataset.id:
        raise ValueError("Dataset version not found")

    df = DatasetService.load_dataframe(version.file_path, version.file_format)
    return dataset, version, df

@analytics_bp.route('/<dataset_id>/descriptive', methods=['GET'])
@jwt_required()
def get_descriptive_stats(dataset_id):
    version_id = request.args.get('version_id')
    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)
        stats_data = ExploratoryAnalysis.calculate_descriptive_statistics(df)
        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version_id': version.id,
            'stats': stats_data
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'ANALYSIS_ERROR', 'message': str(e)}}), 400

@analytics_bp.route('/<dataset_id>/correlations', methods=['GET'])
@jwt_required()
def get_correlations(dataset_id):
    version_id = request.args.get('version_id')
    method = request.args.get('method', 'pearson')
    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)
        corr_data = StatisticalEngine.calculate_correlation_matrix(df, method=method)
        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version_id': version.id,
            'correlations': corr_data
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'ANALYSIS_ERROR', 'message': str(e)}}), 400

@analytics_bp.route('/<dataset_id>/recommendations', methods=['GET'])
@jwt_required()
def get_chart_recommendations(dataset_id):
    version_id = request.args.get('version_id')
    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)
        recs = ExploratoryAnalysis.recommend_visualizations(df)
        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version_id': version.id,
            'recommendations': recs
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'ANALYSIS_ERROR', 'message': str(e)}}), 400

@analytics_bp.route('/<dataset_id>/chart-data', methods=['POST'])
@jwt_required()
def get_chart_data(dataset_id):
    version_id = request.args.get('version_id')
    data = request.get_json() or {}
    chart_type = data.get('chart_type', 'bar')
    x_col = data.get('x_col')
    y_col = data.get('y_col')
    aggregation = data.get('aggregation', 'count') # count, mean, sum, median
    group_by = data.get('group_by')
    limit = min(int(data.get('limit', 50)), 500)

    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)

        # Histogram calculation
        if chart_type == 'histogram' and x_col and x_col in df.columns:
            s = pd.to_numeric(df[x_col], errors='coerce').dropna()
            counts, bin_edges = np.histogram(s, bins=15)
            bins_data = []
            for i in range(len(counts)):
                bins_data.append({
                    'bin_range': f"{round(bin_edges[i], 1)} - {round(bin_edges[i+1], 1)}",
                    'count': int(counts[i]),
                    'bin_start': round(float(bin_edges[i]), 2),
                    'bin_end': round(float(bin_edges[i+1]), 2)
                })
            return jsonify({'success': True, 'chart_type': 'histogram', 'data': bins_data}), 200

        # Scatter plot calculation
        elif chart_type == 'scatter' and x_col in df.columns and y_col in df.columns:
            sub_df = df[[x_col, y_col]].dropna().head(limit)
            points = []
            for _, row in sub_df.iterrows():
                points.append({'x': row[x_col], 'y': row[y_col]})
            return jsonify({'success': True, 'chart_type': 'scatter', 'data': points}), 200

        # Bar / Line / Pie aggregations
        elif x_col and x_col in df.columns:
            if y_col and y_col in df.columns and aggregation != 'count':
                df[y_col] = pd.to_numeric(df[y_col], errors='coerce')
                if aggregation == 'mean':
                    grouped = df.groupby(x_col)[y_col].mean().reset_index()
                elif aggregation == 'sum':
                    grouped = df.groupby(x_col)[y_col].sum().reset_index()
                elif aggregation == 'median':
                    grouped = df.groupby(x_col)[y_col].median().reset_index()
                else:
                    grouped = df.groupby(x_col)[y_col].count().reset_index()
                grouped = grouped.sort_values(by=y_col, ascending=False).head(limit)
                records = grouped.rename(columns={x_col: 'name', y_col: 'value'}).to_dict(orient='records')
            else:
                top_counts = df[x_col].value_counts().head(limit).reset_index()
                top_counts.columns = ['name', 'value']
                records = top_counts.to_dict(orient='records')

            return jsonify({'success': True, 'chart_type': chart_type, 'data': records}), 200

        else:
            return jsonify({'success': False, 'error': {'code': 'INVALID_PARAMS', 'message': 'Invalid chart column parameters'}}), 400

    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'CHART_DATA_ERROR', 'message': str(e)}}), 400

@analytics_bp.route('/<dataset_id>/hypothesis-test', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def run_hypothesis_test(dataset_id):
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    test_type = data.get('test_type') # 'ttest', 'anova', 'chisquare'
    version_id = data.get('version_id')

    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)

        if test_type == 'ttest':
            results = StatisticalEngine.run_two_sample_ttest(
                df,
                num_col=data.get('numerical_col'),
                group_col=data.get('grouping_col'),
                group_a_val=data.get('group_a'),
                group_b_val=data.get('group_b')
            )
        elif test_type == 'anova':
            results = StatisticalEngine.run_one_way_anova(
                df,
                num_col=data.get('numerical_col'),
                group_col=data.get('grouping_col')
            )
        elif test_type == 'chisquare':
            results = StatisticalEngine.run_chi_square_test(
                df,
                cat_col_1=data.get('var_1'),
                cat_col_2=data.get('var_2')
            )
        else:
            return jsonify({'success': False, 'error': {'code': 'UNKNOWN_TEST', 'message': f'Unsupported test type: {test_type}'}}), 400

        # Save to analysis results
        db.session.add(AnalysisResult(
            dataset_id=dataset.id,
            version_id=version.id,
            user_id=user_id,
            analysis_type='HYPOTHESIS_TEST',
            parameters=data,
            results_data=results
        ))
        db.session.commit()

        return jsonify({'success': True, 'results': results}), 200

    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'HYPOTHESIS_ERROR', 'message': str(e)}}), 400

@analytics_bp.route('/<dataset_id>/ml-train', methods=['POST'])
@jwt_required()
@role_required(['ADMIN', 'RESEARCHER'])
def train_machine_learning_model(dataset_id):
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    task_type = data.get('task_type', 'classification') # classification, regression, clustering
    model_name = data.get('model_name', 'Random Forest')
    target_col = data.get('target_col')
    feature_cols = data.get('feature_cols', [])
    version_id = data.get('version_id')

    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)
        results = MachineLearningEngine.train_model(
            df=df,
            task_type=task_type,
            model_name=model_name,
            target_col=target_col,
            feature_cols=feature_cols,
            test_size=float(data.get('test_size', 0.2)),
            n_clusters=int(data.get('n_clusters', 3))
        )

        db.session.add(AnalysisResult(
            dataset_id=dataset.id,
            version_id=version.id,
            user_id=user_id,
            analysis_type='ML_MODEL',
            parameters=data,
            results_data=results
        ))
        db.session.commit()

        log_audit('ML_MODEL_TRAINED', 'Dataset', {'dataset_id': dataset.id, 'task': task_type, 'model': model_name}, user_id=user_id)

        return jsonify({'success': True, 'results': results}), 200

    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'ML_TRAIN_ERROR', 'message': str(e)}}), 400

@analytics_bp.route('/<dataset_id>/insights', methods=['GET'])
@jwt_required()
def get_insights(dataset_id):
    version_id = request.args.get('version_id')
    try:
        dataset, version, df = get_target_dataframe(dataset_id, version_id)
        insights = InsightEngine.generate_insights(df, version.profile_summary)
        return jsonify({
            'success': True,
            'dataset_id': dataset.id,
            'version_id': version.id,
            'insights': insights
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'error': {'code': 'INSIGHTS_ERROR', 'message': str(e)}}), 400
