import pytest
import os
import tempfile
import pandas as pd
import numpy as np
from app.processing.chunk_processor import ChunkProcessor
from app.processing.spark_engine import SparkProcessingEngine

def test_chunk_csv_processing():
    # Create temp CSV with 5,000 rows
    with tempfile.NamedTemporaryFile(suffix='.csv', delete=False, mode='w', newline='') as f:
        temp_csv = f.name
        df = pd.DataFrame({
            'val_a': np.random.normal(50, 10, 5000),
            'val_b': np.random.uniform(100, 500, 5000),
            'category': np.random.choice(['Group1', 'Group2', 'Group3'], 5000)
        })
        df.to_csv(temp_csv, index=False)

    try:
        results = ChunkProcessor.process_large_csv(temp_csv, chunk_size=1000)
        assert results['total_rows_processed'] == 5000
        assert results['chunks_evaluated'] == 5
        assert results['throughput_rows_per_sec'] > 0
        assert 'val_a' in results['aggregated_statistics']
        assert 'mean' in results['aggregated_statistics']['val_a']

    finally:
        if os.path.exists(temp_csv):
            os.remove(temp_csv)

def test_spark_or_polars_distributed_engine():
    with tempfile.NamedTemporaryFile(suffix='.parquet', delete=False) as f:
        temp_parquet = f.name
        df = pd.DataFrame({
            'metric': np.random.normal(10, 2, 2000),
            'cohort': np.random.choice(['Alpha', 'Beta'], 2000)
        })
        df.to_parquet(temp_parquet, index=False)

    try:
        results = SparkProcessingEngine.process_dataset(
            file_path=temp_parquet,
            group_by_col='cohort',
            agg_col='metric'
        )
        assert results['total_rows_processed'] == 2000
        assert results['throughput_rows_per_sec'] > 0
        assert 'lazy_evaluation_demonstrated' in results

    finally:
        if os.path.exists(temp_parquet):
            os.remove(temp_parquet)
