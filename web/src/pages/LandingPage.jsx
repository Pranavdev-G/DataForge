import React from 'react';
import { Link } from 'react-router-dom';
import { Database, Sparkles, Cpu, BarChart3, ShieldCheck, ArrowRight, Smartphone, Layers, CheckCircle2 } from 'lucide-react';

export const LandingPage = () => {
  return (
    <div className="min-h-screen bg-[#0b0f19] text-white selection:bg-brand-500 selection:text-white">
      {/* Top Navigation */}
      <header className="flex h-20 items-center justify-between px-8 border-b border-slate-800/80 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-brand-600 to-cyan-400 text-white shadow-lg shadow-brand-500/25">
            <Database className="h-6 w-6" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">Data<span className="text-brand-400">Forge</span></span>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/login" className="text-xs font-semibold text-slate-300 hover:text-white px-4 py-2 transition-colors">
            Sign In
          </Link>
          <Link
            to="/register"
            className="rounded-lg bg-gradient-to-r from-brand-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-brand-500/25 transition-all hover:brightness-110"
          >
            Get Started
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-8 max-w-6xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold text-brand-300 mb-6">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Full-Lifecycle Big Data & Field Research Platform</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-tight">
          Collect • Clean • Visualize • Analyze
        </h1>
        <p className="mt-6 text-base sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
          DataForge unifies dynamic mobile field data collection, automated quality profiling, immutable data cleaning, chunk/PySpark distributed processing, and research-grade analytics into a single responsive platform.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/dashboard"
            className="flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-brand-500/30 transition-all hover:bg-brand-400"
          >
            <span>Launch Research Workspace</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/login"
            className="flex items-center gap-2 rounded-xl border border-slate-700 bg-dark-850 px-6 py-3.5 text-sm font-semibold text-slate-200 transition-all hover:border-slate-600 hover:bg-slate-800"
          >
            <span>Collector Login</span>
          </Link>
        </div>
      </section>

      {/* 6 Core Modules Grid */}
      <section className="py-16 px-8 max-w-7xl mx-auto border-t border-slate-800/80">
        <div className="text-center mb-12">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Architected for the Entire Data Lifecycle</h2>
          <p className="mt-2 text-sm text-slate-400">Rigorous research foundations designed for scalable academic and industrial datasets.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="glass-panel p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/30 mb-4">
              <Smartphone className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">1. Field Data Collection</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Dynamic schema form builder with companion mobile app supporting offline SQLite local queue and auto-sync.
            </p>
          </div>

          <div className="glass-panel p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 mb-4">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">2. Multi-Format Ingestion</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Strict schema validators accepting CSV, XLSX, JSON, and Parquet with validation error tracking.
            </p>
          </div>

          <div className="glass-panel p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 mb-4">
              <Sparkles className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">3. Quality & Cleaning Engine</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Automated profiling (missingness, duplicates, outliers, types), transparent quality scores, and immutable version branching.
            </p>
          </div>

          <div className="glass-panel p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-400 border border-violet-500/30 mb-4">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">4. Big Data Engine</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Dual-mode execution (Pandas/Polars stream chunks & PySpark distributed partitions) with real throughput metrics.
            </p>
          </div>

          <div className="glass-panel p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/30 mb-4">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">5. EDA, Stats & Machine Learning</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Automatic chart recommendations, hypothesis testing (t-test, ANOVA), and scikit-learn classification & regression.
            </p>
          </div>

          <div className="glass-panel p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/30 mb-4">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-bold text-white">6. Insights & PDF Reports</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Rule-based empirical insights and automated ReportLab PDF research report generation with complete audit trails.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-8 px-8 text-center text-xs text-slate-400">
        <div>DataForge • Academic Research Infrastructure & Big Data Analytics</div>
        <div className="mt-1 text-[11px] text-slate-400">Demonstrating end-to-end data pipelines from collection to publication.</div>
      </footer>
    </div>
  );
};
