import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ApiConnectionError,
  getDatasetOverview,
  getModelInfo,
} from '../services/api';
import {
  DatasetGroupRow,
  DatasetOverviewResponse,
  ModelInfoResponse,
} from '../types/api';
import { ApiErrorCard } from './ApiErrorCard';
import { getRiskPalette } from './RiskStyles';

interface InsightsViewProps {
  apiUrl: string;
  hasLatestAnalysis: boolean;
  onOpenMyAnalysis: () => void;
  onOpenApiSettings: () => void;
}

function normalizePct(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return num <= 1 && num >= 0 ? Math.round(num * 100) : Math.round(num);
}

function pickNumber(obj: Record<string, unknown> | undefined, keys: string[]): number | null {
  if (!obj) return null;
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) {
      return Number(v);
    }
  }
  return null;
}

function normalizeGroupRows(rows: Array<Record<string, unknown>> | undefined): DatasetGroupRow[] {
  if (!Array.isArray(rows)) return [];
  return rows.map((row) => {
    const label = String(
      row.label ??
        row.name ??
        row.gender ??
        row.academic_level ??
        row.level ??
        row.age ??
        row.bucket ??
        row.group ??
        ''
    );
    const avg =
      pickNumber(row, ['avg_addiction', 'avg_score', 'mean_addiction', 'score', 'avg']) ?? 0;
    const count = pickNumber(row, ['count', 'students', 'n']) ?? undefined;
    const pctAffected = pickNumber(row, ['pct_affected', 'affected_pct']) ?? undefined;
    return {
      label,
      avg_addiction: Number(avg.toFixed(2)),
      count,
      pct_affected: pctAffected,
    };
  });
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  apiUrl,
  hasLatestAnalysis,
  onOpenMyAnalysis,
  onOpenApiSettings,
}) => {
  const [overview, setOverview] = useState<DatasetOverviewResponse | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [platformMode, setPlatformMode] = useState<'count' | 'avg_addiction'>('count');

  const fetchInsights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewData, modelData] = await Promise.all([
        getDatasetOverview(apiUrl),
        getModelInfo(apiUrl).catch(() => null),
      ]);
      setOverview(overviewData);
      setModelInfo(modelData);
    } catch (err) {
      if (err instanceof ApiConnectionError) {
        setError(err.message);
      } else {
        setError('Could not load dataset overview from the API.');
      }
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchInsights();
  }, [fetchInsights]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 pb-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-[22px] leading-[28px] font-semibold text-on-surface">
            Dataset insights
          </h2>
          <p className="text-[13px] text-on-surface-variant">
            Fetching survey overview & model metrics...
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-surface-container-lowest rounded-xl p-4 shadow-sm animate-pulse h-24"
            />
          ))}
        </div>
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="bg-surface-container-lowest rounded-xl p-4 shadow-sm animate-pulse h-44"
          />
        ))}
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="flex flex-col gap-4 pb-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-[22px] leading-[28px] font-semibold text-on-surface">
            Dataset insights
          </h2>
          <p className="text-[13px] text-on-surface-variant">
            Survey & behavioral dataset overview
          </p>
        </div>
        <ApiErrorCard
          title="Dataset insights unavailable"
          message={error || 'Unable to load /api/dataset/overview.'}
          apiUrl={apiUrl}
          onRetry={fetchInsights}
          onOpenApiSettings={onOpenApiSettings}
          isRetrying={loading}
        />
      </div>
    );
  }

  const totals = overview.totals ?? {};
  const totalStudents =
    pickNumber(totals, ['total_students', 'students', 'count', 'n', 'total']) ??
    (overview.risk_distribution?.reduce((acc, r) => acc + (Number(r.count) || 0), 0) || 0);
  const avgScore = pickNumber(totals, ['avg_addiction', 'avg_score', 'mean_addiction']);
  const avgUsage = pickNumber(totals, ['avg_usage', 'avg_daily_usage_hours', 'mean_usage']);
  const avgSleep = pickNumber(totals, ['avg_sleep', 'avg_sleep_hours', 'mean_sleep']);
  const affectedPct = pickNumber(totals, [
    'pct_affected',
    'academics_affected_pct',
    'academic_impact_pct',
  ]);

  const riskDist = Array.isArray(overview.risk_distribution) ? overview.risk_distribution : [];
  const scoreDist = Array.isArray(overview.score_distribution) ? overview.score_distribution : [];
  const platforms = Array.isArray(overview.platforms) ? overview.platforms : [];
  const usageBuckets = Array.isArray(overview.usage_buckets) ? overview.usage_buckets : [];
  const sleepBuckets = Array.isArray(overview.sleep_buckets) ? overview.sleep_buckets : [];
  const genderRows = normalizeGroupRows(overview.gender);
  const academicRows = normalizeGroupRows(overview.academic_level);
  const ageRows = normalizeGroupRows(overview.age);
  const correlations = Array.isArray(overview.correlations) ? overview.correlations : [];

  const featureImportance =
    (Array.isArray(modelInfo?.feature_importance) && modelInfo.feature_importance.length > 0
      ? modelInfo.feature_importance
      : overview.feature_importance) ?? [];

  const mergedMetrics: Record<string, unknown> = {
    ...(overview.model_metrics ?? {}),
    ...(modelInfo?.model_metrics ?? {}),
    ...(modelInfo?.metrics ?? {}),
    ...(modelInfo ?? {}),
  };

  const modelName = String(
    mergedMetrics.model_name ??
      mergedMetrics.algorithm ??
      mergedMetrics.model ??
      'Trained regression model'
  );
  const r2Val = pickNumber(mergedMetrics, ['r2', 'r2_score', 'test_r2', 'r_squared']);
  const maeVal = pickNumber(mergedMetrics, ['mae', 'test_mae']);
  const rmseVal = pickNumber(mergedMetrics, ['rmse', 'test_rmse']);
  const accVal = pickNumber(mergedMetrics, ['accuracy', 'academic_accuracy', 'clf_accuracy']);

  const sortedPlatforms = [...platforms].sort((a, b) =>
    platformMode === 'count' ? b.count - a.count : b.avg_addiction - a.avg_addiction
  );

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Section Header */}
      <div className="flex flex-col gap-0.5">
        <h2 className="font-display text-[22px] leading-[28px] font-semibold tracking-[-0.01em] text-on-surface">
          {totalStudents > 0
            ? `What ${totalStudents.toLocaleString()} students tell us`
            : 'Dataset insights'}
        </h2>
        <p className="text-[13px] text-on-surface-variant">
          Survey & behavioral dataset overview
        </p>
      </div>

      {/* 4 KPI Cards (2x2 Grid) */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <span className="text-xs font-medium text-on-surface-variant">Avg score</span>
          <span className="font-display text-[32px] leading-[40px] font-bold tracking-[-0.02em] text-on-surface tabular-nums">
            {avgScore !== null ? avgScore.toFixed(1) : '—'}
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant">Out of 10</span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <span className="text-xs font-medium text-on-surface-variant">Avg usage</span>
          <span className="font-display text-[32px] leading-[40px] font-bold tracking-[-0.02em] text-on-surface tabular-nums">
            {avgUsage !== null ? `${avgUsage.toFixed(1)}h` : '—'}
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant">Daily screen time</span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <span className="text-xs font-medium text-on-surface-variant">Avg sleep</span>
          <span className="font-display text-[32px] leading-[40px] font-bold tracking-[-0.02em] text-on-surface tabular-nums">
            {avgSleep !== null ? `${avgSleep.toFixed(1)}h` : '—'}
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant">Per night</span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <span className="text-xs font-medium text-on-surface-variant">Academics affected</span>
          <span className="font-display text-[32px] leading-[40px] font-bold tracking-[-0.02em] text-primary-container tabular-nums">
            {affectedPct !== null ? `${normalizePct(affectedPct)}%` : '—'}
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant">Report impact</span>
        </div>
      </div>

      {/* 1. Donut Chart: Risk Distribution (Recharts PieChart) */}
      {riskDist.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Risk distribution
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Student share across addiction risk tiers.
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="w-32 h-32 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskDist}
                    dataKey="count"
                    nameKey="level"
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={54}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {riskDist.map((entry) => (
                      <Cell key={entry.level} fill={getRiskPalette(entry.level).hex} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#dce2f3',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(val, name) => [`${val} students`, String(name)]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                <span className="font-display text-base font-bold text-on-surface tabular-nums">
                  {totalStudents}
                </span>
                <span className="text-[10px] text-on-surface-variant">students</span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 flex-1 min-w-0">
              {riskDist.map((seg) => {
                const pal = getRiskPalette(seg.level);
                return (
                  <div key={seg.level} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: pal.hex }}
                      />
                      <span className="text-[13px] text-on-surface truncate">{seg.level}</span>
                    </div>
                    <span className="text-xs font-medium text-on-surface-variant tabular-nums shrink-0">
                      {normalizePct(seg.pct)}% ({seg.count})
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 2. Bar Chart: Students by Addiction Score (Recharts BarChart) */}
      {scoreDist.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Students by addiction score
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Distribution of survey addiction scores.
            </p>
          </div>
          <div className="w-full h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreDist} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis
                  dataKey="score"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#dce2f3',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [`${v} students`, 'Count']}
                  labelFormatter={(l) => `Score ${l}`}
                />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. Platforms with Toggle (Count / Avg score) */}
      {sortedPlatforms.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <h3 className="font-display text-base font-semibold text-on-surface">
                By primary platform
              </h3>
              <p className="text-[13px] text-on-surface-variant">
                {platformMode === 'count'
                  ? 'Student volume by primary platform.'
                  : 'Average addiction score by platform.'}
              </p>
            </div>
            <div className="flex bg-surface-container-low rounded-lg p-1 shrink-0">
              <button
                type="button"
                onClick={() => setPlatformMode('count')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  platformMode === 'count'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Count
              </button>
              <button
                type="button"
                onClick={() => setPlatformMode('avg_addiction')}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  platformMode === 'avg_addiction'
                    ? 'bg-primary-container text-on-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Avg score
              </button>
            </div>
          </div>

          <div
            className="w-full"
            style={{ height: `${Math.max(180, sortedPlatforms.length * 30)}px` }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sortedPlatforms}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid horizontal={false} stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  domain={platformMode === 'avg_addiction' ? [0, 10] : [0, 'auto']}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={78}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#151c27' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#dce2f3',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(_val, _name, item) => {
                    const p = item?.payload;
                    if (!p) return [_val, ''];
                    return [
                      platformMode === 'count'
                        ? `${p.count} students (avg ${Number(p.avg_addiction).toFixed(1)}, ${Number(p.avg_usage).toFixed(1)}h/d, ${normalizePct(p.pct_affected)}% affected)`
                        : `${Number(p.avg_addiction).toFixed(1)} / 10 (${p.count} students, ${Number(p.avg_usage).toFixed(1)}h/d)`,
                      p.name,
                    ];
                  }}
                />
                <Bar
                  dataKey={platformMode}
                  fill="#2563EB"
                  radius={[0, 4, 4, 0]}
                  barSize={12}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 4. Score by Daily Usage Bucket */}
      {usageBuckets.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Score by daily usage
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Average addiction score across daily screen-time ranges.
            </p>
          </div>
          <div className="w-full h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={usageBuckets} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis
                  dataKey="bucket"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 5, 10]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#dce2f3',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(_v, _n, item) => {
                    const row = item?.payload;
                    return [
                      `${Number(row?.avg_addiction).toFixed(1)} / 10 (${row?.count} students, ${normalizePct(row?.pct_affected)}% affected)`,
                      'Avg score',
                    ];
                  }}
                />
                <Bar dataKey="avg_addiction" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. Score by Sleep Bucket */}
      {sleepBuckets.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Score by sleep duration
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Average addiction score across nightly sleep durations.
            </p>
          </div>
          <div className="w-full h-40">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sleepBuckets} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis
                  dataKey="bucket"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 5, 10]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#dce2f3',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(_v, _n, item) => {
                    const row = item?.payload;
                    return [
                      `${Number(row?.avg_addiction).toFixed(1)} / 10 (${row?.count} students)`,
                      'Avg score',
                    ];
                  }}
                />
                <Bar dataKey="avg_addiction" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 6. Grouped Bar Charts: Gender, Academic Level & Age */}
      {(genderRows.length > 0 || academicRows.length > 0) && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Score by gender & academic level
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Group averages across demographic segments.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            {genderRows.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">Gender</span>
                <div className="w-full h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={genderRows} margin={{ top: 6, right: 4, left: -28, bottom: 0 }}>
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 10, fill: '#6B7280' }}
                      />
                      <YAxis
                        domain={[0, 10]}
                        ticks={[0, 5, 10]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 9, fill: '#9CA3AF' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#dce2f3',
                          borderRadius: '8px',
                          fontSize: '11px',
                        }}
                        formatter={(v) => [Number(v).toFixed(1), 'Avg score']}
                      />
                      <Bar dataKey="avg_addiction" radius={[4, 4, 0, 0]} maxBarSize={24}>
                        {genderRows.map((entry, idx) => (
                          <Cell key={entry.label} fill={idx === 0 ? '#2563EB' : '#93C5FD'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {academicRows.length > 0 && (
              <div className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-on-surface-variant">
                  Academic level
                </span>
                <div className="w-full h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={academicRows} margin={{ top: 6, right: 4, left: -28, bottom: 0 }}>
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 9, fill: '#6B7280' }}
                        tickFormatter={(s) => (String(s).length > 8 ? String(s).slice(0, 7) : String(s))}
                      />
                      <YAxis
                        domain={[0, 10]}
                        ticks={[0, 5, 10]}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 9, fill: '#9CA3AF' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          borderColor: '#dce2f3',
                          borderRadius: '8px',
                          fontSize: '11px',
                        }}
                        formatter={(v) => [Number(v).toFixed(1), 'Avg score']}
                      />
                      <Bar dataKey="avg_addiction" radius={[4, 4, 0, 0]} maxBarSize={22}>
                        {academicRows.map((entry, idx) => (
                          <Cell
                            key={entry.label}
                            fill={idx === 0 ? '#2563EB' : idx === 1 ? '#60A5FA' : '#93C5FD'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Age distribution chart (if returned by API) */}
      {ageRows.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Score by age
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Average addiction score across age groups.
            </p>
          </div>
          <div className="w-full h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageRows} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <YAxis
                  domain={[0, 10]}
                  ticks={[0, 5, 10]}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: '#6B7280' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#dce2f3',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  formatter={(v) => [Number(v).toFixed(1), 'Avg score']}
                />
                <Bar dataKey="avg_addiction" fill="#495c95" radius={[4, 4, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 7. Factor correlation */}
      {correlations.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Factor correlation
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Pearson correlation (r) with addiction score.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-0.5">
            {correlations.map((c) => {
              const rNum = Number(c.r);
              const absPct = Math.min(100, Math.round(Math.abs(rNum) * 100));
              const isPositive = rNum >= 0;
              return (
                <div key={c.feature} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-on-surface truncate pr-2">{c.feature}</span>
                    <span className="text-xs font-medium text-on-surface-variant tabular-nums shrink-0">
                      {isPositive ? '+' : ''}
                      {rNum.toFixed(2)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-surface-container-low rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isPositive ? 'bg-primary-container' : 'bg-secondary'
                      }`}
                      style={{ width: `${absPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 8. Feature importance */}
      {featureImportance.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="font-display text-base font-semibold text-on-surface">
              Feature importance
            </h3>
            <p className="text-[13px] text-on-surface-variant">
              Relative weight of each feature in the predictive model.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-0.5">
            {featureImportance.map((f) => {
              const pct = normalizePct(f.importance);
              return (
                <div key={f.feature} className="flex items-center gap-2.5">
                  <span className="text-[13px] text-on-surface w-28 shrink-0 truncate">
                    {f.feature}
                  </span>
                  <div className="flex-1 h-2 bg-surface-container-low rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary-container rounded-full"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium text-on-surface-variant w-9 text-right tabular-nums">
                    {pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 9. Model info Card */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <h3 className="font-display text-base font-semibold text-on-surface">Model info</h3>
          <p className="text-[13px] text-on-surface-variant truncate">{modelName}</p>
        </div>
        <div className="flex items-center gap-4 shrink-0">
          {r2Val !== null && (
            <div className="flex flex-col items-end">
              <span className="text-[11px] font-medium text-on-surface-variant">R²</span>
              <span className="font-display text-base font-semibold text-on-surface tabular-nums">
                {r2Val.toFixed(2)}
              </span>
            </div>
          )}
          {maeVal !== null && (
            <div className="flex flex-col items-end">
              <span className="text-[11px] font-medium text-on-surface-variant">MAE</span>
              <span className="font-display text-base font-semibold text-on-surface tabular-nums">
                {maeVal.toFixed(2)}
              </span>
            </div>
          )}
          {maeVal === null && rmseVal !== null && (
            <div className="flex flex-col items-end">
              <span className="text-[11px] font-medium text-on-surface-variant">RMSE</span>
              <span className="font-display text-base font-semibold text-on-surface tabular-nums">
                {rmseVal.toFixed(2)}
              </span>
            </div>
          )}
          {accVal !== null && (
            <div className="flex flex-col items-end">
              <span className="text-[11px] font-medium text-on-surface-variant">Acc</span>
              <span className="font-display text-base font-semibold text-on-surface tabular-nums">
                {normalizePct(accVal)}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Banner */}
      <div className="bg-surface-container-low rounded-xl p-4 flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-display text-base font-semibold text-on-surface">
            Where do you stand?
          </span>
          <span className="text-[13px] text-on-surface-variant">
            Compare your habits to the student benchmark.
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenMyAnalysis}
          className="text-xs font-semibold text-primary-container hover:text-primary shrink-0 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
        >
          <span>{hasLatestAnalysis ? 'Your analysis' : 'Check in'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
