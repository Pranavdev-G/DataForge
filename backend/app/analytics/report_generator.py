import os
import uuid
from datetime import datetime, timezone
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
from app.services.dataset_service import DatasetService
from app.cleaning.profiler import DataProfiler
from app.analytics.eda import ExploratoryAnalysis
from app.analytics.insights import InsightEngine

class PDFReportGenerator:
    @staticmethod
    def generate_analytical_report(project, dataset, version, output_dir, title=None):
        os.makedirs(output_dir, exist_ok=True)
        report_id = str(uuid.uuid4())
        filename = f"DataForge_Report_{dataset.name.replace(' ', '_')}_{report_id[:8]}.pdf"
        file_path = os.path.join(output_dir, filename)

        doc = SimpleDocTemplate(
            file_path,
            pagesize=letter,
            rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40
        )

        styles = getSampleStyleSheet()
        # Custom palette styling
        title_style = ParagraphStyle(
            'ReportTitle',
            parent=styles['Heading1'],
            fontSize=22,
            leading=26,
            textColor=colors.HexColor('#0f172a'),
            fontName='Helvetica-Bold'
        )
        subtitle_style = ParagraphStyle(
            'ReportSubtitle',
            parent=styles['Normal'],
            fontSize=11,
            leading=14,
            textColor=colors.HexColor('#0284c7'),
            fontName='Helvetica'
        )
        heading2_style = ParagraphStyle(
            'SectionHeader',
            parent=styles['Heading2'],
            fontSize=14,
            leading=18,
            textColor=colors.HexColor('#1e293b'),
            fontName='Helvetica-Bold',
            spaceBefore=12,
            spaceAfter=6
        )
        body_style = ParagraphStyle(
            'BodyTextCustom',
            parent=styles['Normal'],
            fontSize=9,
            leading=13,
            textColor=colors.HexColor('#334155'),
            fontName='Helvetica'
        )
        table_cell_style = ParagraphStyle(
            'TableCell',
            parent=styles['Normal'],
            fontSize=8,
            leading=10,
            textColor=colors.HexColor('#1e293b'),
            fontName='Helvetica'
        )
        table_cell_header = ParagraphStyle(
            'TableHeaderCell',
            parent=styles['Normal'],
            fontSize=8,
            leading=10,
            textColor=colors.white,
            fontName='Helvetica-Bold'
        )

        elements = []

        # 1. Header Banner
        report_title = title or f"Empirical Data Quality & Analytical Report: {dataset.name}"
        elements.append(Paragraph(report_title, title_style))
        elements.append(Paragraph(f"DataForge Platform • Academic Research Infrastructure • {datetime.now(timezone.utc).strftime('%B %d, %Y %H:%M UTC')}", subtitle_style))
        elements.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#0284c7'), spaceBefore=8, spaceAfter=14))

        # 2. Metadata Overview Table
        elements.append(Paragraph("1. Project & Dataset Metadata", heading2_style))
        meta_data = [
            [Paragraph("<b>Project Workspace:</b>", table_cell_style), Paragraph(project.title if project else "General Workspace", table_cell_style),
             Paragraph("<b>Dataset Identifier:</b>", table_cell_style), Paragraph(str(dataset.id)[:18] + '...', table_cell_style)],
            [Paragraph("<b>Dataset Name:</b>", table_cell_style), Paragraph(dataset.name, table_cell_style),
             Paragraph("<b>Active Lineage Version:</b>", table_cell_style), Paragraph(f"v{version.version_number} ({version.version_type})", table_cell_style)],
            [Paragraph("<b>Total Sample Rows:</b>", table_cell_style), Paragraph(f"{version.row_count:,}", table_cell_style),
             Paragraph("<b>Feature Columns:</b>", table_cell_style), Paragraph(f"{version.column_count}", table_cell_style)],
            [Paragraph("<b>Source Storage Format:</b>", table_cell_style), Paragraph(version.file_format.upper(), table_cell_style),
             Paragraph("<b>Data Quality Score:</b>", table_cell_style), Paragraph(f"{version.quality_score:.1f} / 100.0", table_cell_style)]
        ]
        t_meta = Table(meta_data, colWidths=[110, 150, 110, 150])
        t_meta.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#f8fafc')),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
            ('PADDING', (0,0), (-1,-1), 5),
        ]))
        elements.append(t_meta)
        elements.append(Spacer(1, 12))

        # 3. Data Quality & Health Breakdown
        elements.append(Paragraph("2. Data Quality & Integrity Health", heading2_style))
        df = DatasetService.load_dataframe(version.file_path, version.file_format)
        profile = version.profile_summary or DataProfiler.profile_dataframe(df)

        missing_sum = profile.get('missing_summary', {})
        dup_sum = profile.get('duplicate_summary', {})
        q_breakdown = profile.get('quality_breakdown', {})

        quality_text = (
            f"The overall data quality score is evaluated at <b>{profile.get('quality_score', 100.0)}%</b>. "
            f"Completeness is rated at <b>{q_breakdown.get('completeness', 100)}%</b> ({missing_sum.get('total_missing', 0):,} missing cells; {missing_sum.get('missing_percentage', 0.0)}% missingness). "
            f"Uniqueness is rated at <b>{q_breakdown.get('uniqueness', 100)}%</b> ({dup_sum.get('duplicate_count', 0):,} duplicate records). "
            f"Validity is rated at <b>{q_breakdown.get('validity', 100)}%</b> across type conformity, bound ranges, and outlier bounds."
        )
        elements.append(Paragraph(quality_text, body_style))
        elements.append(Spacer(1, 10))

        # 4. Descriptive Statistics Table (Numerical)
        elements.append(Paragraph("3. Descriptive Statistics Summary", heading2_style))
        stats_data = ExploratoryAnalysis.calculate_descriptive_statistics(df)
        num_stats = stats_data.get('numerical_columns', {})

        if num_stats:
            stats_table_data = [[
                Paragraph("Feature Column", table_cell_header),
                Paragraph("Count", table_cell_header),
                Paragraph("Mean", table_cell_header),
                Paragraph("Std Dev", table_cell_header),
                Paragraph("Min", table_cell_header),
                Paragraph("Median", table_cell_header),
                Paragraph("Max", table_cell_header),
                Paragraph("IQR", table_cell_header),
                Paragraph("Skew", table_cell_header)
            ]]
            for col_name, s_info in list(num_stats.items())[:12]:
                stats_table_data.append([
                    Paragraph(col_name, table_cell_style),
                    Paragraph(f"{s_info['count']:,}", table_cell_style),
                    Paragraph(str(s_info['mean']), table_cell_style),
                    Paragraph(str(s_info['std']), table_cell_style),
                    Paragraph(str(s_info['min']), table_cell_style),
                    Paragraph(str(s_info['median']), table_cell_style),
                    Paragraph(str(s_info['max']), table_cell_style),
                    Paragraph(str(s_info['iqr']), table_cell_style),
                    Paragraph(str(s_info['skewness']), table_cell_style)
                ])
            t_stats = Table(stats_table_data, colWidths=[100, 45, 50, 50, 45, 50, 45, 45, 45])
            t_stats.setStyle(TableStyle([
                ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#0f172a')),
                ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#f1f5f9')]),
                ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#cbd5e1')),
                ('PADDING', (0,0), (-1,-1), 4),
            ]))
            elements.append(t_stats)
            elements.append(Spacer(1, 12))

        # 5. Rule-Based Empirical Insights
        elements.append(Paragraph("4. Automated Empirical Insights", heading2_style))
        insights = InsightEngine.generate_insights(df, profile)
        for ins in insights:
            p_text = f"• <b>[{ins.get('category', 'GENERAL')}] {ins.get('title')}</b>: {ins.get('message')}"
            elements.append(Paragraph(p_text, body_style))
            elements.append(Spacer(1, 4))
        elements.append(Spacer(1, 8))

        # 6. Cleaning Lineage & Provenance Log
        elements.append(Paragraph("5. Transformation Lineage & Audit Trail", heading2_style))
        cleaning_logs = dataset.versions
        lineage_text = (
            f"This dataset contains <b>{len(dataset.versions)} recorded version iterations</b>. "
            f"Source raw data ({dataset.file_format.upper()}) is preserved immutably at <code>{dataset.raw_file_path}</code>. "
            f"Active analysis is executed against derived Parquet artifacts with complete traceability."
        )
        elements.append(Paragraph(lineage_text, body_style))
        elements.append(Spacer(1, 10))

        # 7. Academic Research Notice
        elements.append(Paragraph("6. Methodological Disclaimers & Reproducibility", heading2_style))
        disclaimer = (
            "<b>Reproducibility Statement:</b> All metrics, statistical hypothesis tests, and exploratory aggregations "
            "are calculated directly against active tabular representations without synthetic extrapolation. "
            "Correlation indicators denote mathematical covariance and should not be conflated with causal relationships "
            "without controlled experimental design or instrumental variable identification."
        )
        elements.append(Paragraph(disclaimer, body_style))

        # Build document
        doc.build(elements)

        return file_path, filename
