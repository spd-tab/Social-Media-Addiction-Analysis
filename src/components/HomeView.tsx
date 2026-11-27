import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  ChevronRight,
  Clock,
  Lightbulb,
  MessageSquare,
  Moon,
  PlusCircle,
  Smartphone,
  Smile,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatShortAxisDate } from '../services/storage';
import { SavedAnalysisRecord } from '../types/api';
import { getRiskPalette } from './RiskStyles';

interface HomeViewProps {
  userName: string;
  latest: SavedAnalysisRecord | null;
  history: SavedAnalysisRecord[];
  onStartCheckIn: () => void;
  onOpenAnalysis: (record: SavedAnalysisRecord) => void;
  onOpenInsights: () => void;
}

function findComparisonDelta(
  record: SavedAnalysisRecord,
  keywords: string[],
  value: number
): { diff: number; unit: string } | null {
  const list = record.analysis?.comparisons;
  if (!Array.isArray(list)) return null;
  const match = list.find((c) => {
    const m = (c.metric || '').toLowerCase();
    return keywords.some((k) => m.includes(k));
  });
  if (!match || typeof match.dataset_avg !== 'number') return null;
  const diff = Math.round((value - match.dataset_avg) * 10) / 10;
  return { diff, unit: match.unit || '' };
}

export const HomeView: React.FC<HomeViewProps> = ({
  userName,
  latest,
  history,
  onStartCheckIn,
  onOpenAnalysis,
  onOpenInsights,
}) => {
  // Empty state when no analysis exists yet
  if (!latest) {
    return (
      <div className="flex flex-col gap-4 pb-4">
        <div className="flex flex-col gap-1 pt-1">
          <h2 className="font-display text-[22px] leading-[28px] font-semibold tracking-[-0.01em] text-on-surface">
            Hi, {userName}
          </h2>
          <p className="text-sm text-on-surface-variant">
            Social Media Addiction Analyzer
          </p>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col items-center text-center gap-4 mt-2">
          <div className="w-16 h-16 rounded-full bg-surface-container-low flex items-center justify-center text-primary-container">
            <BarChart3 className="w-8 h-8" />
          </div>
          <div className="flex flex-col gap-1.5">
            <h3 className="font-display text-[18px] leading-6 font-semibold text-on-surface">
              No check-in yet
            </h3>
            <p className="text-sm leading-relaxed text-on-surface-variant">
              Run your first habit check-in to get your predicted addiction score, academic impact estimate, and personalized recommendations.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartCheckIn}
            className="w-full bg-primary-container hover:bg-primary text-on-primary rounded-lg py-3.5 px-6 text-base font-semibold shadow-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
          >
            <PlusCircle className="w-5 h-5" />
            <span>Start check-in</span>
          </button>
          <button
            type="button"
            onClick={onOpenInsights}
            className="w-full bg-surface-container-low hover:bg-surface-container text-on-secondary-fixed-variant rounded-lg py-3 px-4 text-sm font-semibold transition-colors cursor-pointer"
          >
            Explore dataset insights
          </button>
        </div>

        <p className="text-[11px] font-medium text-on-surface-variant text-center px-4 pt-1">
          Educational analysis from a survey dataset, not a medical diagnosis.
        </p>
      </div>
    );
  }

  const palette = getRiskPalette(latest.level);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(10, latest.score));
  const dashOffset = circumference * (1 - clampedScore / 10);

  const dateBadgeText = formatShortAxisDate(latest.date, true);
  const datasetAvg = latest.analysis?.addiction?.dataset_avg;

  const usageDelta = findComparisonDelta(
    latest,
    ['usage', 'screen', 'daily'],
    latest.inputs.avg_daily_usage_hours
  );
  const sleepDelta = findComparisonDelta(
    latest,
    ['sleep'],
    latest.inputs.sleep_hours_per_night
  );
  const mentalDelta = findComparisonDelta(
    latest,
    ['mental'],
    latest.inputs.mental_health_score
  );
  const conflictDelta = findComparisonDelta(
    latest,
    ['conflict'],
    latest.inputs.conflicts_over_social_media
  );

  // Score history for Recharts (last 7, chronological)
  const recentHistory = [...history].slice(0, 7).reverse();
  const chartData = recentHistory.map((item, idx) => ({
    label: formatShortAxisDate(item.date, idx === recentHistory.length - 1),
    score: Number(item.score.toFixed(1)),
  }));

  const trendText = (() => {
    if (recentHistory.length < 2) {
      return 'Complete another check-in to start tracking your score trend.';
    }
    const diff =
      Math.round(
        (recentHistory[recentHistory.length - 1].score - recentHistory[0].score) * 10
      ) / 10;
    if (diff > 0.2) {
      return `Your score rose by ${diff.toFixed(1)} points across your last ${recentHistory.length} check-ins.`;
    }
    if (diff < -0.2) {
      return `Your score dropped by ${Math.abs(diff).toFixed(1)} points across your last ${recentHistory.length} check-ins.`;
    }
    return `Your score has stayed steady over the last ${recentHistory.length} check-ins.`;
  })();

  const quickInsight = latest.analysis?.insights?.[0] ?? null;

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* Greeting */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-display text-[22px] leading-[28px] font-semibold tracking-[-0.01em] text-on-surface">
            Hi, {userName}
          </h2>
          <p className="text-sm text-on-surface-variant">Your latest check-in</p>
        </div>
        <div className="flex items-center gap-1.5 bg-surface-container-low text-on-secondary-fixed-variant px-3 py-1.5 rounded-lg">
          <Calendar className="w-3.5 h-3.5" />
          <span className="text-[11px] font-medium">{dateBadgeText}</span>
        </div>
      </div>

      {/* Score Card */}
      <div
        role={latest.analysis ? 'button' : undefined}
        tabIndex={latest.analysis ? 0 : undefined}
        onClick={() => latest.analysis && onOpenAnalysis(latest)}
        onKeyDown={(e) => {
          if (latest.analysis && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onOpenAnalysis(latest);
          }
        }}
        className={`bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col gap-4 ${
          latest.analysis ? 'cursor-pointer active:scale-[0.99] transition-transform' : ''
        }`}
      >
        <div className="flex items-center gap-6">
          {/* Thin Circular Gauge */}
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            <svg aria-hidden="true" className="w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                className="text-surface-variant"
                cx="50"
                cy="50"
                fill="none"
                r={radius}
                stroke="currentColor"
                strokeWidth="6"
              />
              <circle
                cx="50"
                cy="50"
                fill="none"
                r={radius}
                stroke={palette.hex}
                strokeDasharray={circumference.toFixed(2)}
                strokeDashoffset={dashOffset.toFixed(2)}
                strokeLinecap="round"
                strokeWidth="6"
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="font-display text-[32px] leading-none font-bold tracking-[-0.02em] tabular-nums"
                style={{ color: palette.hex }}
              >
                {latest.score.toFixed(1)}
              </span>
              <span className="text-[11px] font-medium text-on-surface-variant mt-1 tabular-nums">
                / 10
              </span>
            </div>
          </div>

          {/* Score Details */}
          <div className="flex flex-col items-start gap-2 min-w-0 flex-1">
            <div className="flex items-center justify-between w-full">
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold ${palette.bgClass} ${palette.textClass}`}
              >
                {palette.label}
              </span>
              {latest.analysis && (
                <ChevronRight className="w-4 h-4 text-on-surface-variant shrink-0" />
              )}
            </div>
            <p className="text-sm text-on-surface leading-snug">
              {typeof datasetAvg === 'number'
                ? latest.score > datasetAvg
                  ? `Above the ${datasetAvg.toFixed(1)} dataset average.`
                  : `Below the ${datasetAvg.toFixed(1)} dataset average.`
                : `Classified as ${palette.label} risk.`}
            </p>
            <div className="inline-flex items-center gap-1.5 text-on-surface-variant max-w-full">
              <Smartphone className="w-3.5 h-3.5 text-primary-container shrink-0" />
              <span className="text-[11px] font-medium truncate">
                Most used: {latest.inputs.most_used_platform}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 2x2 Stat Cards Grid */}
      <div className="grid grid-cols-2 gap-4">
        {/* Daily usage */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-on-surface-variant">Daily usage</span>
            <Clock className="w-[18px] h-[18px] text-on-surface-variant" />
          </div>
          <span className="font-display text-[22px] leading-[28px] font-semibold text-on-surface mt-1 tabular-nums">
            {latest.inputs.avg_daily_usage_hours.toFixed(1)} hrs
          </span>
          {usageDelta && (
            <div
              className={`flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                usageDelta.diff > 0 ? 'text-[#EA580C]' : 'text-[#16A34A]'
              }`}
            >
              {usageDelta.diff >= 0 ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
              <span>
                {usageDelta.diff >= 0 ? '+' : ''}
                {usageDelta.diff.toFixed(1)}h vs avg
              </span>
            </div>
          )}
        </div>

        {/* Sleep */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-on-surface-variant">Sleep</span>
            <Moon className="w-[18px] h-[18px] text-on-surface-variant" />
          </div>
          <span className="font-display text-[22px] leading-[28px] font-semibold text-on-surface mt-1 tabular-nums">
            {latest.inputs.sleep_hours_per_night.toFixed(1)} hrs
          </span>
          {sleepDelta && (
            <div
              className={`flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                sleepDelta.diff < 0 ? 'text-[#EA580C]' : 'text-[#16A34A]'
              }`}
            >
              {sleepDelta.diff >= 0 ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
              <span>
                {sleepDelta.diff >= 0 ? '+' : ''}
                {sleepDelta.diff.toFixed(1)}h vs avg
              </span>
            </div>
          )}
        </div>

        {/* Mental health */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-on-surface-variant">Mental health</span>
            <Smile className="w-[18px] h-[18px] text-on-surface-variant" />
          </div>
          <span className="font-display text-[22px] leading-[28px] font-semibold text-on-surface mt-1 tabular-nums">
            {latest.inputs.mental_health_score} /10
          </span>
          {mentalDelta && (
            <div
              className={`flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                mentalDelta.diff < 0 ? 'text-[#EA580C]' : 'text-[#16A34A]'
              }`}
            >
              {mentalDelta.diff >= 0 ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
              <span>
                {mentalDelta.diff >= 0 ? '+' : ''}
                {mentalDelta.diff.toFixed(1)} vs avg
              </span>
            </div>
          )}
        </div>

        {/* Conflicts */}
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-on-surface-variant">Conflicts</span>
            <MessageSquare className="w-[18px] h-[18px] text-on-surface-variant" />
          </div>
          <span className="font-display text-[22px] leading-[28px] font-semibold text-on-surface mt-1 tabular-nums">
            {latest.inputs.conflicts_over_social_media}
          </span>
          {conflictDelta && (
            <div
              className={`flex items-center gap-0.5 text-[11px] font-medium tabular-nums ${
                conflictDelta.diff > 0 ? 'text-[#EA580C]' : 'text-[#16A34A]'
              }`}
            >
              {conflictDelta.diff >= 0 ? (
                <ArrowUp className="w-3.5 h-3.5" />
              ) : (
                <ArrowDown className="w-3.5 h-3.5" />
              )}
              <span>
                {conflictDelta.diff >= 0 ? '+' : ''}
                {conflictDelta.diff.toFixed(1)} vs avg
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Score History Card (Recharts) */}
      <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-on-surface">Score history</h3>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            Last {recentHistory.length} check-in{recentHistory.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="w-full h-36">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#dce2f3" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#434655' }}
              />
              <YAxis
                domain={[0, 10]}
                ticks={[0, 5, 10]}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: '#737686' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#dce2f3',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(val) => [`${val} / 10`, 'Score']}
              />
              <Line
                type="monotone"
                dataKey="score"
                stroke="#2563eb"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#2563eb', strokeWidth: 0 }}
                activeDot={{ r: 5, fill: '#004ac6', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <p className="text-[13px] leading-[18px] text-on-surface-variant">{trendText}</p>
      </div>

      {/* Quick Insight Card */}
      {quickInsight && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-surface-container-low flex items-center justify-center shrink-0">
            <Lightbulb className="w-[18px] h-[18px] text-primary-container" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-xs font-medium text-on-surface-variant">Quick insight</span>
            <p className="text-sm text-on-surface leading-relaxed">{quickInsight}</p>
          </div>
        </div>
      )}

      {/* Primary CTA Button */}
      <button
        type="button"
        onClick={onStartCheckIn}
        className="w-full bg-primary-container hover:bg-primary text-on-primary rounded-lg py-3.5 px-6 text-base font-semibold shadow-sm flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
      >
        <PlusCircle className="w-5 h-5" />
        <span>New check-in</span>
      </button>

      <p className="text-[11px] font-medium text-on-surface-variant text-center px-4">
        Educational analysis from a survey dataset, not a medical diagnosis.
      </p>
    </div>
  );
};
