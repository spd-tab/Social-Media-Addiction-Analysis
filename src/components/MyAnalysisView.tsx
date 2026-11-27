import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  BellOff,
  Check,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Timer,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SavedAnalysisRecord } from '../types/api';
import { getRiskPalette } from './RiskStyles';

interface MyAnalysisViewProps {
  record: SavedAnalysisRecord;
  isSavedInHistory: boolean;
  onSaveToHistory: (record: SavedAnalysisRecord) => void;
  onReCheck: () => void;
}

function normalizePct(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return val <= 1 && val >= 0 ? Math.round(val * 100) : Math.round(val);
}

export const MyAnalysisView: React.FC<MyAnalysisViewProps> = ({
  record,
  isSavedInHistory,
  onSaveToHistory,
  onReCheck,
}) => {
  const analysis = record.analysis;

  if (!analysis) {
    return (
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col items-center text-center gap-3">
        <p className="text-sm text-on-surface-variant">
          Detailed breakdown is not cached for this older history entry.
        </p>
        <button
          type="button"
          onClick={onReCheck}
          className="py-2.5 px-5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold cursor-pointer"
        >
          Run new check-in
        </button>
      </div>
    );
  }

  const addiction = analysis.addiction ?? {
    score: 0,
    level: 'Unknown',
    percentile: 0,
    dataset_avg: 0,
  };
  const academic_impact = analysis.academic_impact ?? {
    probability: 0,
    label: 'Unavailable',
  };
  const comparisons = Array.isArray(analysis.comparisons) ? analysis.comparisons : [];
  const radar = analysis.radar ?? { labels: [], you: [], dataset_avg: [] };
  const usage_curve = Array.isArray(analysis.usage_curve) ? analysis.usage_curve : [];
  const sleep_curve = Array.isArray(analysis.sleep_curve) ? analysis.sleep_curve : [];
  const what_if = Array.isArray(analysis.what_if) ? analysis.what_if : [];
  const platform = analysis.platform ?? null;
  const similar_users = analysis.similar_users ?? null;
  const same_risk_level = analysis.same_risk_level ?? null;
  const insights = Array.isArray(analysis.insights) ? analysis.insights : [];

  const palette = getRiskPalette(addiction.level);
  const gaugeR = 52;
  const gaugeCirc = 2 * Math.PI * gaugeR;
  const clampedScore = Math.max(0, Math.min(10, Number(addiction.score) || 0));
  const gaugeOffset = gaugeCirc * (1 - clampedScore / 10);

  const impactPct = normalizePct(academic_impact.probability);
  const isLikelyAffected =
    impactPct >= 50 || (academic_impact.label || '').toLowerCase().includes('likely');

  // Radar data for Recharts
  const radarData = (radar?.labels ?? []).map((label, idx) => ({
    axis: label,
    you: Number(radar.you?.[idx] ?? 0),
    dataset_avg: Number(radar.dataset_avg?.[idx] ?? 0),
  }));

  // Usage curve & Sleep curve data
  const usageCurveData = Array.isArray(usage_curve)
    ? usage_curve.map((pt) => ({
        hours: Number(pt.hours),
        score: Number(pt.score),
      }))
    : [];

  const sleepCurveData = Array.isArray(sleep_curve)
    ? sleep_curve.map((pt) => ({
        hours: Number(pt.hours),
        score: Number(pt.score),
      }))
    : [];

  const insightIcons = [BedDouble, Timer, BellOff, MessageSquare, Lightbulb];

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Top Score Gauge Card */}
      <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col items-center text-center">
        <div className="relative w-36 h-36 flex items-center justify-center mb-2">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" fill="none" r={gaugeR} stroke="#E5E7EB" strokeWidth="6" />
            <circle
              cx="60"
              cy="60"
              fill="none"
              r={gaugeR}
              stroke={palette.hex}
              strokeDasharray={gaugeCirc.toFixed(1)}
              strokeDashoffset={gaugeOffset.toFixed(1)}
              strokeLinecap="round"
              strokeWidth="6"
              className="transition-all duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className="font-display text-[32px] leading-[40px] font-bold tracking-[-0.02em] tabular-nums"
              style={{ color: palette.hex }}
            >
              {Number(addiction.score).toFixed(1)}
            </span>
            <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
              / 10
            </span>
          </div>
        </div>

        <span
          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold mb-1.5 ${palette.bgClass} ${palette.textClass}`}
        >
          {palette.label}
        </span>

        <p className="text-sm text-on-surface-variant">
          Higher than{' '}
          <span className="font-display text-base font-semibold text-on-surface tabular-nums">
            {Math.round(Number(addiction.percentile))}%
          </span>{' '}
          of students
        </p>
        {typeof addiction.dataset_avg === 'number' && (
          <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
            Dataset average: {addiction.dataset_avg.toFixed(1)} / 10
          </p>
        )}
      </div>

      {/* 1. Academic impact */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-on-surface">Academic impact</h2>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
              isLikelyAffected
                ? 'bg-[#FFEDD5] text-[#C2410C]'
                : 'bg-[#DCFCE7] text-[#15803D]'
            }`}
          >
            {academic_impact.label}
          </span>
        </div>
        <div className="w-full h-3 bg-surface-container rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(100, Math.max(0, impactPct))}%`,
              backgroundColor: isLikelyAffected ? '#EA580C' : '#16A34A',
            }}
          />
        </div>
        <div className="flex justify-between text-[11px] font-medium text-on-surface-variant tabular-nums">
          <span>0%</span>
          <span className="text-on-surface font-semibold">{impactPct}% probability</span>
          <span>100%</span>
        </div>
      </div>

      {/* 2. You vs average (Recharts Radar Chart) */}
      {radarData.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">
              You vs average
            </h2>
            <div className="flex items-center gap-3 text-[11px] font-medium">
              <span className="flex items-center gap-1 text-on-surface">
                <span className="w-2 h-2 rounded-full bg-primary-container inline-block" />
                You
              </span>
              <span className="flex items-center gap-1 text-on-surface-variant">
                <span className="w-2 h-2 rounded-full bg-[#9CA3AF] inline-block" />
                Avg
              </span>
            </div>
          </div>

          <div className="w-full h-56">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke="#dce2f3" />
                <PolarAngleAxis
                  dataKey="axis"
                  tick={{ fill: '#434655', fontSize: 10 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    borderColor: '#dce2f3',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Radar
                  name="Dataset avg"
                  dataKey="dataset_avg"
                  stroke="#9CA3AF"
                  fill="#D1D5DB"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
                <Radar
                  name="You"
                  dataKey="you"
                  stroke="#2563EB"
                  fill="#2563EB"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 3. Comparisons */}
      {Array.isArray(comparisons) && comparisons.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">Comparison</h2>
            <div className="flex items-center gap-2.5 text-[10px] font-medium text-on-surface-variant">
              <span className="flex items-center gap-1 text-on-surface">
                <span className="w-2 h-2 rounded-full bg-primary-container inline-block" />
                You
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-surface-variant inline-block" />
                Avg
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-secondary-container inline-block" />
                Peer
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3.5">
            {comparisons.map((comp) => {
              const maxVal = Math.max(comp.you, comp.dataset_avg, comp.peer_avg, 1) * 1.1;
              const unitSuffix = comp.unit ? ` ${comp.unit}` : '';
              return (
                <div key={comp.metric} className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-on-surface">{comp.metric}</span>
                  {/* You */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-on-surface w-14 shrink-0">You</span>
                    <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-container rounded-full"
                        style={{ width: `${Math.min(100, (comp.you / maxVal) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-primary-container w-14 text-right tabular-nums">
                      {Number(comp.you).toFixed(1)}
                      {unitSuffix}
                    </span>
                  </div>
                  {/* Dataset avg */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-on-surface-variant w-14 shrink-0">
                      Dataset
                    </span>
                    <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#94A3B8] rounded-full"
                        style={{ width: `${Math.min(100, (comp.dataset_avg / maxVal) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-on-surface-variant w-14 text-right tabular-nums">
                      {Number(comp.dataset_avg).toFixed(1)}
                      {unitSuffix}
                    </span>
                  </div>
                  {/* Peer avg */}
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-on-surface-variant w-14 shrink-0">Peers</span>
                    <div className="flex-1 h-2 bg-surface-container rounded-full overflow-hidden">
                      <div
                        className="h-full bg-secondary-container rounded-full"
                        style={{ width: `${Math.min(100, (comp.peer_avg / maxVal) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[11px] text-on-surface-variant w-14 text-right tabular-nums">
                      {Number(comp.peer_avg).toFixed(1)}
                      {unitSuffix}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. If you change your usage (Recharts LineChart) */}
      {usageCurveData.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">
              If you change your usage
            </h2>
            <span className="text-[11px] font-semibold text-[#EA580C] tabular-nums">
              You: {record.inputs.avg_daily_usage_hours.toFixed(1)}h
            </span>
          </div>
          <div className="w-full h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={usageCurveData} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="hours"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickFormatter={(v) => `${v}h`}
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
                  labelFormatter={(v) => `${v} hrs / day`}
                  formatter={(v) => [Number(v).toFixed(1), 'Predicted score']}
                />
                <ReferenceLine
                  x={record.inputs.avg_daily_usage_hours}
                  stroke="#EA580C"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: '#2563EB' }}
                  activeDot={{ r: 4.5, fill: '#2563EB', stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 5. Sleep vs score (Recharts LineChart) */}
      {sleepCurveData.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">
              Sleep vs score
            </h2>
            <span className="text-[11px] font-semibold text-[#EA580C] tabular-nums">
              You: {record.inputs.sleep_hours_per_night.toFixed(1)}h
            </span>
          </div>
          <div className="w-full h-40">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sleepCurveData} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E5E7EB" />
                <XAxis
                  dataKey="hours"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickFormatter={(v) => `${v}h`}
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
                  labelFormatter={(v) => `${v} hrs sleep`}
                  formatter={(v) => [Number(v).toFixed(1), 'Predicted score']}
                />
                <ReferenceLine
                  x={record.inputs.sleep_hours_per_night}
                  stroke="#EA580C"
                  strokeDasharray="3 3"
                  strokeWidth={1.5}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 2.5, fill: '#2563EB' }}
                  activeDot={{ r: 4.5, fill: '#2563EB', stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 6. What-if scenarios */}
      {Array.isArray(what_if) && what_if.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <h2 className="font-display text-base font-semibold text-on-surface">
            What-if scenarios
          </h2>
          <div className="flex flex-col gap-2.5">
            {what_if.map((item) => {
              const lvlPalette = getRiskPalette(item.new_level);
              const changeNum = Number(item.change);
              const isImprovement = changeNum <= 0;
              return (
                <div key={item.scenario} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-on-surface truncate flex-1">
                      {item.scenario}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${lvlPalette.bgClass} ${lvlPalette.textClass}`}
                      >
                        {lvlPalette.label}
                      </span>
                      <span className="text-xs font-semibold text-on-surface w-7 text-right">
                        {Number(item.new_score).toFixed(1)}
                      </span>
                      <span
                        className={`text-[11px] font-medium inline-flex items-center w-11 justify-end ${
                          isImprovement ? 'text-[#16A34A]' : 'text-[#DC2626]'
                        }`}
                      >
                        {isImprovement ? (
                          <ArrowDown className="w-3 h-3" />
                        ) : (
                          <ArrowUp className="w-3 h-3" />
                        )}
                        {Math.abs(changeNum).toFixed(1)}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(0, Number(item.new_score) * 10))}%`,
                        backgroundColor: lvlPalette.hex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 7. Your platform */}
      {platform && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-on-surface">Your platform</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-[11px] font-medium text-on-surface">
              {platform.name}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center py-1">
            <div className="bg-surface-container-low rounded-lg p-2.5">
              <div className="font-display text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
                {Number(platform.avg_addiction).toFixed(1)}
              </div>
              <div className="text-[11px] text-on-surface-variant">Avg score</div>
            </div>
            <div className="bg-surface-container-low rounded-lg p-2.5">
              <div className="font-display text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
                {platform.rank_of_total}
              </div>
              <div className="text-[11px] text-on-surface-variant">Rank</div>
            </div>
            <div className="bg-surface-container-low rounded-lg p-2.5">
              <div className="font-display text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
                {Number(platform.users).toLocaleString()}
              </div>
              <div className="text-[11px] text-on-surface-variant">Users</div>
            </div>
          </div>
        </div>
      )}

      {/* 8. Students like you & Same risk level */}
      {(similar_users || same_risk_level) && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Students like you
          </h2>
          {similar_users && (
            <div className="flex items-center justify-between bg-surface-container-low rounded-lg p-3.5">
              <div className="flex flex-col">
                <span className="font-display text-[18px] leading-6 font-semibold text-on-surface tabular-nums">
                  {similar_users.count} students
                </span>
                <span className="text-[12px] text-on-surface-variant">
                  with similar habits · {normalizePct(similar_users.pct_affected)}% affected
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="font-display text-[18px] leading-6 font-semibold text-primary-container tabular-nums">
                  {Number(similar_users.avg_addiction).toFixed(1)}
                </span>
                <div className="text-[11px] text-on-surface-variant">average score</div>
              </div>
            </div>
          )}

          {same_risk_level && (
            <div className="flex items-center justify-between px-1 pt-0.5 text-[13px] text-on-surface-variant">
              <span>Same risk tier ({palette.label})</span>
              <span className="font-semibold text-on-surface tabular-nums">
                {same_risk_level.count} students ({normalizePct(same_risk_level.pct)}%)
              </span>
            </div>
          )}
        </div>
      )}

      {/* 9. Personalised insights */}
      {Array.isArray(insights) && insights.length > 0 && (
        <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-3">
          <h2 className="font-display text-base font-semibold text-on-surface">
            Personalised insights
          </h2>
          <ul className="flex flex-col gap-2.5">
            {insights.map((text, idx) => {
              const Icon = insightIcons[idx % insightIcons.length];
              return (
                <li key={idx} className="flex items-start gap-2.5">
                  <Icon className="w-5 h-5 text-primary-container shrink-0 mt-0.5" />
                  <span className="text-[13px] leading-[18px] text-on-surface">{text}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Bottom Action Buttons */}
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="button"
          onClick={() => onSaveToHistory(record)}
          disabled={isSavedInHistory}
          className={`w-full py-3 rounded-lg text-base font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            isSavedInHistory
              ? 'bg-[#16A34A] text-white'
              : 'bg-primary-container hover:bg-primary text-on-primary shadow-sm'
          }`}
        >
          {isSavedInHistory && <Check className="w-4 h-4" />}
          <span>{isSavedInHistory ? 'Saved to profile' : 'Save to profile'}</span>
        </button>

        <button
          type="button"
          onClick={onReCheck}
          className="w-full py-3 rounded-lg bg-surface-container-lowest hover:bg-surface-container-low text-on-surface text-base font-semibold shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Re-check</span>
        </button>
      </div>

      {/* Required One-Line Disclaimer */}
      <p className="text-[11px] font-medium text-on-surface-variant text-center px-3">
        Educational analysis from a survey dataset, not a medical diagnosis.
      </p>
    </div>
  );
};
