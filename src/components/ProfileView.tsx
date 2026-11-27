import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  History,
  Info,
  Lock,
  Pencil,
  Server,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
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
import { BASE_URL, normalizeBaseUrl } from '../config/api';
import {
  AVATAR_COLORS,
  formatRecordDateTime,
  formatShortAxisDate,
  getInitials,
} from '../services/storage';
import { SavedAnalysisRecord, UserProfile } from '../types/api';
import { getRiskPalette } from './RiskStyles';

interface ProfileViewProps {
  profile: UserProfile;
  history: SavedAnalysisRecord[];
  autoOpenApiModal?: boolean;
  onConsumedAutoOpenApiModal?: () => void;
  onUpdateProfile: (next: UserProfile) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearAllData: () => void;
  onOpenAnalysis: (record: SavedAnalysisRecord) => void;
}

type ActiveModal = 'api-url' | 'clear-data' | 'about' | null;

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  history,
  autoOpenApiModal = false,
  onConsumedAutoOpenApiModal,
  onUpdateProfile,
  onDeleteHistoryItem,
  onClearAllData,
  onOpenAnalysis,
}) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [draftApiUrl, setDraftApiUrl] = useState(profile.apiUrl);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoOpenApiModal) {
      setDraftApiUrl(profile.apiUrl);
      setActiveModal('api-url');
      onConsumedAutoOpenApiModal?.();
    }
  }, [autoOpenApiModal, profile.apiUrl, onConsumedAutoOpenApiModal]);

  const initials = getInitials(profile.name);

  const handleToggleEditName = () => {
    if (isEditingName) {
      const cleaned = draftName.trim() || 'Elena';
      setDraftName(cleaned);
      onUpdateProfile({ ...profile, name: cleaned });
      setIsEditingName(false);
    } else {
      setDraftName(profile.name);
      setIsEditingName(true);
      setTimeout(() => {
        nameInputRef.current?.focus();
        nameInputRef.current?.select();
      }, 0);
    }
  };

  // Chronological trend from history (up to last 10 points)
  const trendRecords = [...history].slice(0, 10).reverse();
  const trendData = trendRecords.map((item, idx) => ({
    label: formatShortAxisDate(item.date, idx === trendRecords.length - 1),
    score: Number(item.score.toFixed(1)),
  }));

  const trendDelta =
    trendRecords.length >= 2
      ? Math.round(
          (trendRecords[trendRecords.length - 1].score - trendRecords[0].score) * 10
        ) / 10
      : 0;

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* Profile Card: Name + Avatar Colour (no email/password anywhere) */}
      <section className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div
            className="w-16 h-16 rounded-full flex items-center justify-center shrink-0 text-white shadow-xs transition-colors"
            style={{ backgroundColor: profile.avatarColor }}
          >
            <span className="font-display text-[22px] font-semibold">{initials}</span>
          </div>
          <div className="flex flex-col flex-1 min-w-0">
            <div className="flex items-center gap-1">
              <input
                ref={nameInputRef}
                aria-label="Display name"
                type="text"
                readOnly={!isEditingName}
                value={isEditingName ? draftName : profile.name}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && isEditingName) handleToggleEditName();
                }}
                className={`font-display text-[18px] leading-6 font-semibold text-on-surface focus:outline-none w-full truncate rounded-lg px-1.5 -ml-1.5 py-0.5 transition-colors ${
                  isEditingName ? 'bg-surface-container-low' : 'bg-transparent'
                }`}
              />
              <button
                type="button"
                aria-label={isEditingName ? 'Save display name' : 'Edit display name'}
                onClick={handleToggleEditName}
                className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  isEditingName
                    ? 'text-primary-container bg-surface-container-low'
                    : 'text-on-surface-variant hover:text-primary-container hover:bg-surface-container-low'
                }`}
              >
                {isEditingName ? <Check className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
              </button>
            </div>
            <span className="text-[13px] text-on-surface-variant">Local wellness profile</span>
          </div>
        </div>

        {/* Avatar Colour Picker */}
        <div className="flex flex-col gap-2 pt-1 border-t border-surface-variant/50">
          <span className="text-[11px] font-medium text-on-surface-variant">Avatar colour</span>
          <div className="flex items-center gap-2.5">
            {AVATAR_COLORS.map((swatch) => {
              const selected = profile.avatarColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.id}
                  type="button"
                  aria-label={`Select ${swatch.label} avatar colour`}
                  onClick={() => onUpdateProfile({ ...profile, avatarColor: swatch.hex })}
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                    selected ? 'ring-2 ring-offset-2 ring-on-surface' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                >
                  {selected && <Check className="w-4 h-4 text-white" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Progress Trend (Recharts LineChart) */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-base font-semibold text-on-surface">Progress</h2>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            {trendRecords.length > 0
              ? `Last ${trendRecords.length} check-in${trendRecords.length === 1 ? '' : 's'}`
              : 'No data yet'}
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-5 shadow-sm flex flex-col gap-3">
          {trendData.length > 0 ? (
            <>
              <div className="w-full h-36">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="#e2e8f8" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: '#434655' }}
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
                      dot={{ r: 3.5, fill: '#ffffff', stroke: '#2563eb', strokeWidth: 2 }}
                      activeDot={{ r: 5, fill: '#2563eb', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-surface-container-low rounded-lg px-3.5 py-2.5 flex items-center gap-2.5">
                {trendDelta <= 0 ? (
                  <TrendingDown className="w-[18px] h-[18px] text-[#16A34A] shrink-0" />
                ) : (
                  <TrendingUp className="w-[18px] h-[18px] text-[#EA580C] shrink-0" />
                )}
                <p className="text-[13px] text-on-surface-variant">
                  {trendRecords.length < 2
                    ? 'Complete more check-ins to track your score trajectory over time.'
                    : trendDelta <= 0
                      ? `Your addiction score dropped ${Math.abs(trendDelta).toFixed(1)} points across your recorded history.`
                      : `Your addiction score rose ${trendDelta.toFixed(1)} points across your recorded history.`}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-on-surface-variant text-center py-5">
              Your score trend will appear here after your first check-in.
            </p>
          )}
        </div>
      </section>

      {/* My History (max 50 items) */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <h2 className="font-display text-base font-semibold text-on-surface">My history</h2>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            {history.length} saved
          </span>
        </div>

        {history.length > 0 ? (
          <div className="bg-surface-container-lowest rounded-xl shadow-sm flex flex-col overflow-hidden divide-y divide-surface-variant/40">
            {history.map((item, idx) => {
              const pal = getRiskPalette(item.level);
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between p-4 gap-3 ${
                    idx % 2 === 1 ? 'bg-surface-container-low/50' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => item.analysis && onOpenAnalysis(item)}
                    className={`flex flex-col min-w-0 flex-1 text-left ${
                      item.analysis ? 'cursor-pointer group' : 'cursor-default'
                    }`}
                  >
                    <span className="text-sm font-medium text-on-surface group-hover:text-primary-container transition-colors truncate">
                      {formatRecordDateTime(item.date)}
                    </span>
                    <span className="text-xs text-on-surface-variant tabular-nums truncate">
                      Score: <strong className="text-on-surface">{item.score.toFixed(1)}</strong> /
                      10 · {item.inputs.most_used_platform} ·{' '}
                      {item.inputs.avg_daily_usage_hours.toFixed(1)}h
                    </span>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${pal.bgClass} ${pal.textClass}`}
                    >
                      {pal.label}
                    </span>
                    <button
                      type="button"
                      aria-label="Delete analysis"
                      onClick={() => onDeleteHistoryItem(item.id)}
                      className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm flex flex-col items-center text-center gap-1.5">
            <History className="w-7 h-7 text-on-surface-variant mb-1" />
            <p className="text-sm font-medium text-on-surface">No saved analyses yet</p>
            <p className="text-[13px] text-on-surface-variant">
              Complete a quick check-in to start tracking your balance.
            </p>
          </div>
        )}
      </section>

      {/* Settings */}
      <section className="flex flex-col gap-2">
        <h2 className="font-display text-base font-semibold text-on-surface px-1">Settings</h2>
        <div className="bg-surface-container-lowest rounded-xl shadow-sm flex flex-col overflow-hidden divide-y divide-surface-variant/40">
          <button
            type="button"
            onClick={() => {
              setDraftApiUrl(profile.apiUrl);
              setActiveModal('api-url');
            }}
            className="flex items-center justify-between p-4 text-left hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Server className="w-5 h-5 text-on-surface-variant shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-on-surface">API server URL</span>
                <span className="text-[11px] font-mono text-on-surface-variant truncate">
                  {profile.apiUrl}
                </span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('clear-data')}
            className="flex items-center justify-between p-4 text-left bg-surface-container-low/50 hover:bg-error-container/40 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Trash2 className="w-5 h-5 text-error shrink-0" />
              <span className="text-sm font-medium text-error">Clear all data</span>
            </div>
            <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('about')}
            className="flex items-center justify-between p-4 text-left hover:bg-surface-container-low transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Info className="w-5 h-5 text-on-surface-variant shrink-0" />
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium text-on-surface">About this project</span>
                <span className="text-[11px] text-on-surface-variant truncate">
                  Social Media Addiction Analyzer
                </span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-on-surface-variant shrink-0" />
          </button>
        </div>
      </section>

      <div className="flex items-center justify-center gap-1.5 pt-1 text-on-surface-variant">
        <Lock className="w-4 h-4" />
        <span className="text-xs font-medium">Your data stays on this device.</span>
      </div>

      {/* In-App Modals */}
      {activeModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-surface-container-lowest rounded-2xl p-5 max-w-[380px] w-full shadow-xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-on-surface">
                {activeModal === 'api-url' && 'API server URL'}
                {activeModal === 'clear-data' && 'Clear all saved data?'}
                {activeModal === 'about' && 'Social Media Addiction Analyzer'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setActiveModal(null)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'api-url' && (
              <>
                <p className="text-xs leading-relaxed text-on-surface-variant">
                  Point the app at your running Flask REST API server (default:{' '}
                  <span className="font-mono">{BASE_URL}</span>).
                </p>
                <input
                  type="url"
                  value={draftApiUrl}
                  onChange={(e) => setDraftApiUrl(e.target.value)}
                  placeholder={BASE_URL}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-surface-container-low text-sm font-mono text-on-surface border border-outline-variant/60 focus:outline-none focus:border-primary-container"
                />
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDraftApiUrl(BASE_URL)}
                    className="text-xs font-medium text-primary-container hover:underline cursor-pointer"
                  >
                    Reset default
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModal(null)}
                      className="px-3.5 py-2 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateProfile({
                          ...profile,
                          apiUrl: normalizeBaseUrl(draftApiUrl),
                        });
                        setActiveModal(null);
                      }}
                      className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-container text-on-primary hover:bg-primary cursor-pointer"
                    >
                      Save URL
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeModal === 'clear-data' && (
              <>
                <p className="text-sm text-on-surface-variant">
                  This removes your latest result and all {history.length} saved check-ins from localStorage.
                </p>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-lg text-xs font-medium text-on-surface-variant hover:bg-surface-container-low cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setActiveModal(null);
                    }}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-error text-on-error hover:opacity-90 cursor-pointer"
                  >
                    Clear data
                  </button>
                </div>
              </>
            )}

            {activeModal === 'about' && (
              <>
                <p className="text-sm text-on-surface-variant leading-relaxed">
                  Educational student digital wellness analyzer powered by a Flask machine learning REST API and survey dataset.
                </p>
                <p className="text-xs text-on-surface-variant">
                  Educational analysis from a survey dataset, not a medical diagnosis.
                </p>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary-container text-on-primary hover:bg-primary cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
