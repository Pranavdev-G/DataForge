import time
import os
import pandas as pd
import numpy as np

class ChunkProcessor:
    @staticmethod
    def process_large_csv(file_path, chunk_size=50000, operations=None, progress_callback=None):
        """
        Processes large CSV files incrementally in memory-bounded chunks.
        Tracks total rows, execution time, throughput, and running statistics.
        """
        start_time = time.time()
        if not os.path.exists(file_path):
            raise FileNotFoundError(f"File not found: {file_path}")

        total_rows_processed = 0
        chunk_count = 0
        file_size_bytes = os.path.getsize(file_path)

        running_counts = {}
        running_sums = {}
        running_mins = {}
        running_maxs = {}
        column_types = {}

        # Count total rows for percentage if possible or stream
        for chunk in pd.read_csv(file_path, chunksize=chunk_size, low_memory=False):
            chunk_rows = len(chunk)
            total_rows_processed += chunk_rows
            chunk_count += 1

            # Update numeric column running metrics
            numeric_cols = chunk.select_dtypes(include=[np.number]).columns
            for col in numeric_cols:
                valid_vals = chunk[col].dropna()
                c_cnt = len(valid_vals)
                c_sum = float(valid_vals.sum())
                c_min = float(valid_vals.min()) if c_cnt > 0 else None
                c_max = float(valid_vals.max()) if c_cnt > 0 else None

                running_counts[col] = running_counts.get(col, 0) + c_cnt
                running_sums[col] = running_sums.get(col, 0.0) + c_sum

                if c_min is not None:
                    running_mins[col] = min(running_mins.get(col, float('inf')), c_min)
                if c_max is not None:
                    running_maxs[col] = max(running_maxs.get(col, float('-inf')), c_max)

            for col in chunk.columns:
                if col not in column_types:
                    column_types[col] = str(chunk[col].dtype)

            if progress_callback:
                progress_callback({
                    'chunk_index': chunk_count,
                    'rows_processed': total_rows_processed,
                    'elapsed_sec': time.time() - start_time
                })

        elapsed_time = max(time.time() - start_time, 0.001)
        throughput = round(total_rows_processed / elapsed_time, 2)

        # Compute combined means
        combined_stats = {}
        for col in running_counts:
            cnt = running_counts[col]
            combined_stats[col] = {
                'count': cnt,
                'sum': round(running_sums[col], 3),
                'mean': round(running_sums[col] / cnt, 3) if cnt > 0 else 0,
                'min': running_mins.get(col),
                'max': running_maxs.get(col)
            }

        return {
            'processing_method': 'Chunk Processing (Pandas Stream)',
            'chunk_size': chunk_size,
            'chunks_evaluated': chunk_count,
            'total_rows_processed': total_rows_processed,
            'file_size_bytes': file_size_bytes,
            'processing_time_sec': round(elapsed_time, 4),
            'throughput_rows_per_sec': throughput,
            'column_types': column_types,
            'aggregated_statistics': combined_stats
        }
