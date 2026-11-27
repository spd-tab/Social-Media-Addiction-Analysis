import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Frown, Loader2, Minus, Plus, Smile } from 'lucide-react';
import {
  ApiConnectionError,
  ApiValidationError,
  getOptions,
  postAnalyze,
} from '../services/api';
import {
  AnalyzeRequestPayload,
  AnalyzeResponse,
  ApiOptionsResponse,
} from '../types/api';
import { ApiErrorCard } from './ApiErrorCard';

interface CheckInViewProps {
  apiUrl: string;
  lastInputs?: AnalyzeRequestPayload | null;
  onAnalysisComplete: (inputs: AnalyzeRequestPayload, response: AnalyzeResponse) => void;
  onOpenApiSettings: () => void;
}

function clampValue(val: number, min: number, max: number): number {
  const finiteValue = Number.isFinite(val) ? val : min;
  return Math.max(min, Math.min(max, finiteValue));
}

export const CheckInView: React.FC<CheckInViewProps> = ({
  apiUrl,
  lastInputs,
  onAnalysisComplete,
  onOpenApiSettings,
}) => {
  const [options, setOptions] = useState<ApiOptionsResponse | null>(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState<string | null>(null);

  const [form, setForm] = useState<AnalyzeRequestPayload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [submitConnectionError, setSubmitConnectionError] = useState<string | null>(null);

  const fetchOptionsData = useCallback(async () => {
    setLoadingOptions(true);
    setOptionsError(null);
    try {
      const data = await getOptions(apiUrl);
      setOptions(data);

      const { limits, genders, academic_levels, platforms } = data;
      const initialAge = clampValue(
        lastInputs?.age ?? limits.age.default ?? 21,
        limits.age.min,
        limits.age.max
      );
      const initialUsage = clampValue(
        lastInputs?.avg_daily_usage_hours ?? limits.avg_daily_usage_hours.default ?? 5.0,
        limits.avg_daily_usage_hours.min,
        limits.avg_daily_usage_hours.max
      );
      const initialSleep = clampValue(
        lastInputs?.sleep_hours_per_night ?? limits.sleep_hours_per_night.default ?? 6.5,
        limits.sleep_hours_per_night.min,
        limits.sleep_hours_per_night.max
      );
      const initialMental = clampValue(
        lastInputs?.mental_health_score ?? limits.mental_health_score.default ?? 6,
        limits.mental_health_score.min,
        limits.mental_health_score.max
      );
      const initialConflicts = clampValue(
        lastInputs?.conflicts_over_social_media ??
          limits.conflicts_over_social_media.default ??
          2,
        limits.conflicts_over_social_media.min,
        limits.conflicts_over_social_media.max
      );

      const initialGender =
        lastInputs?.gender && genders.includes(lastInputs.gender)
          ? lastInputs.gender
          : genders[0] ?? '';

      const initialAcademic =
        lastInputs?.academic_level && academic_levels.includes(lastInputs.academic_level)
          ? lastInputs.academic_level
          : academic_levels[0] ?? '';

      const initialPlatform =
        lastInputs?.most_used_platform && platforms.includes(lastInputs.most_used_platform)
          ? lastInputs.most_used_platform
          : platforms[0] ?? '';

      setForm({
        age: initialAge,
        gender: initialGender,
        academic_level: initialAcademic,
        most_used_platform: initialPlatform,
        avg_daily_usage_hours: initialUsage,
        sleep_hours_per_night: initialSleep,
        mental_health_score: initialMental,
        conflicts_over_social_media: initialConflicts,
      });
    } catch (err) {
      if (err instanceof ApiConnectionError) {
        setOptionsError(err.message);
      } else {
        setOptionsError('Failed to load form options from the API.');
      }
    } finally {
      setLoadingOptions(false);
    }
  }, [apiUrl, lastInputs]);

  useEffect(() => {
    fetchOptionsData();
  }, [fetchOptionsData]);

  const submitAnalysis = async () => {
    if (!form || !options || submitting) return;

    const { limits } = options;
    const payload: AnalyzeRequestPayload = {
      age: clampValue(Number(form.age), limits.age.min, limits.age.max),
      gender: options.genders.includes(form.gender) ? form.gender : options.genders[0],
      academic_level: options.academic_levels.includes(form.academic_level)
        ? form.academic_level
        : options.academic_levels[0],
      avg_daily_usage_hours: clampValue(
        Number(form.avg_daily_usage_hours),
        limits.avg_daily_usage_hours.min,
        limits.avg_daily_usage_hours.max
      ),
      most_used_platform: options.platforms.includes(form.most_used_platform)
        ? form.most_used_platform
        : options.platforms[0],
      sleep_hours_per_night: clampValue(
        Number(form.sleep_hours_per_night),
        limits.sleep_hours_per_night.min,
        limits.sleep_hours_per_night.max
      ),
      mental_health_score: clampValue(
        Number(form.mental_health_score),
        limits.mental_health_score.min,
        limits.mental_health_score.max
      ),
      conflicts_over_social_media: clampValue(
        Number(form.conflicts_over_social_media),
        limits.conflicts_over_social_media.min,
        limits.conflicts_over_social_media.max
      ),
    };

    setSubmitting(true);
    setValidationErrors([]);
    setSubmitConnectionError(null);

    try {
      const response = await postAnalyze(apiUrl, payload);
      onAnalysisComplete(payload, response);
    } catch (err) {
      if (err instanceof ApiValidationError) {
        setValidationErrors(err.details);
      } else if (err instanceof ApiConnectionError) {
        setSubmitConnectionError(err.message);
      } else {
        setSubmitConnectionError('An unexpected error occurred while analyzing your check-in.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitAnalysis();
  };

  if (loadingOptions) {
    return (
      <div className="flex flex-col gap-4 pb-8">
        <div className="flex flex-col gap-1 pt-1">
          <h2 className="font-display text-[22px] leading-[28px] font-semibold text-on-surface">
            Tell us about your habits
          </h2>
          <p className="text-[13px] text-on-surface-variant">
            Loading form options and limits from API...
          </p>
        </div>
        {[1, 2, 3, 4, 5].map((n) => (
          <div
            key={n}
            className="bg-surface-container-lowest rounded-xl p-4 shadow-sm animate-pulse flex flex-col gap-3"
          >
            <div className="h-4 w-32 bg-surface-container rounded" />
            <div className="h-9 w-full bg-surface-container-low rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  if (optionsError || !options || !form) {
    return (
      <div className="flex flex-col gap-4 pb-8">
        <div className="flex flex-col gap-1 pt-1">
          <h2 className="font-display text-[22px] leading-[28px] font-semibold text-on-surface">
            Tell us about your habits
          </h2>
          <p className="text-[13px] text-on-surface-variant">
            A quick snapshot helps us tailor your digital wellness insights.
          </p>
        </div>

        <ApiErrorCard
          title="Could not load check-in options"
          message={optionsError || 'Unable to fetch /api/options from the server.'}
          apiUrl={apiUrl}
          onRetry={fetchOptionsData}
          onOpenApiSettings={onOpenApiSettings}
          isRetrying={loadingOptions}
        />
      </div>
    );
  }

  const { limits } = options;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pb-24">
      <div className="flex flex-col gap-1 pt-1">
        <h2 className="font-display text-[22px] leading-[28px] font-semibold tracking-[-0.01em] text-on-surface">
          Tell us about your habits
        </h2>
        <p className="text-[13px] text-on-surface-variant">
          A quick snapshot helps us tailor your digital wellness insights.
        </p>
      </div>

      {/* Age stepper */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-display text-base font-semibold text-on-surface">Age</span>
          <span className="text-[11px] font-medium text-on-surface-variant tabular-nums">
            {limits.age.min} – {limits.age.max} years
          </span>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-low rounded-full p-1">
          <button
            type="button"
            aria-label="Decrease age"
            onClick={() =>
              setForm((prev) =>
                prev ? { ...prev, age: Math.max(limits.age.min, prev.age - 1) } : prev
              )
            }
            disabled={form.age <= limits.age.min || submitting}
            className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-display text-base font-semibold text-on-surface w-10 text-center tabular-nums">
            {form.age}
          </span>
          <button
            type="button"
            aria-label="Increase age"
            onClick={() =>
              setForm((prev) =>
                prev ? { ...prev, age: Math.min(limits.age.max, prev.age + 1) } : prev
              )
            }
            disabled={form.age >= limits.age.max || submitting}
            className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Gender */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
        <span className="font-display text-base font-semibold text-on-surface">Gender</span>
        <div
          className="grid gap-2 bg-surface-container-low p-1 rounded-lg"
          style={{
            gridTemplateColumns: `repeat(${Math.min(Math.max(options.genders.length, 2), 3)}, minmax(0, 1fr))`,
          }}
        >
          {options.genders.map((g) => {
            const active = form.gender === g;
            return (
              <button
                key={g}
                type="button"
                disabled={submitting}
                onClick={() => setForm((prev) => (prev ? { ...prev, gender: g } : prev))}
                className={`py-2.5 px-3 rounded-lg text-xs font-medium transition-colors truncate cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary shadow-sm font-semibold'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* Academic level */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
        <span className="font-display text-base font-semibold text-on-surface">
          Academic level
        </span>
        <div className="flex flex-wrap gap-2">
          {options.academic_levels.map((level) => {
            const active = form.academic_level === level;
            return (
              <button
                key={level}
                type="button"
                disabled={submitting}
                onClick={() =>
                  setForm((prev) => (prev ? { ...prev, academic_level: level } : prev))
                }
                className={`py-2 px-4 rounded-full text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary shadow-sm font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {level}
              </button>
            );
          })}
        </div>
      </div>

      {/* Most used platform */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="font-display text-base font-semibold text-on-surface">
            Most used platform
          </span>
          <span className="text-[11px] font-medium text-on-surface-variant">Select 1</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {options.platforms.map((platform) => {
            const active = form.most_used_platform === platform;
            return (
              <button
                key={platform}
                type="button"
                disabled={submitting}
                onClick={() =>
                  setForm((prev) => (prev ? { ...prev, most_used_platform: platform } : prev))
                }
                className={`py-2.5 px-2 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer ${
                  active
                    ? 'bg-primary-container text-on-primary shadow-sm font-semibold'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
                title={platform}
              >
                {platform}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily usage hours */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="usage-slider"
            className="font-display text-base font-semibold text-on-surface"
          >
            Daily usage hours
          </label>
          <span className="font-display text-base font-semibold text-primary-container tabular-nums">
            {form.avg_daily_usage_hours.toFixed(1)} hrs
          </span>
        </div>
        <input
          id="usage-slider"
          type="range"
          min={limits.avg_daily_usage_hours.min}
          max={limits.avg_daily_usage_hours.max}
          step={limits.avg_daily_usage_hours.step ?? 0.1}
          value={form.avg_daily_usage_hours}
          disabled={submitting}
          onChange={(e) =>
            setForm((prev) =>
              prev ? { ...prev, avg_daily_usage_hours: parseFloat(e.target.value) } : prev
            )
          }
          className="w-full wellness-slider bg-surface-container-high cursor-pointer"
        />
        <div className="flex justify-between text-[11px] font-medium text-on-surface-variant tabular-nums">
          <span>{limits.avg_daily_usage_hours.min} hrs</span>
          <span>{limits.avg_daily_usage_hours.max} hrs</span>
        </div>
      </div>

      {/* Sleep hours per night */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="sleep-slider"
            className="font-display text-base font-semibold text-on-surface"
          >
            Sleep hours per night
          </label>
          <span className="font-display text-base font-semibold text-primary-container tabular-nums">
            {form.sleep_hours_per_night.toFixed(1)} hrs
          </span>
        </div>
        <input
          id="sleep-slider"
          type="range"
          min={limits.sleep_hours_per_night.min}
          max={limits.sleep_hours_per_night.max}
          step={limits.sleep_hours_per_night.step ?? 0.1}
          value={form.sleep_hours_per_night}
          disabled={submitting}
          onChange={(e) =>
            setForm((prev) =>
              prev ? { ...prev, sleep_hours_per_night: parseFloat(e.target.value) } : prev
            )
          }
          className="w-full wellness-slider bg-surface-container-high cursor-pointer"
        />
        <div className="flex justify-between text-[11px] font-medium text-on-surface-variant tabular-nums">
          <span>{limits.sleep_hours_per_night.min} hrs</span>
          <span>{limits.sleep_hours_per_night.max} hrs</span>
        </div>
      </div>

      {/* Mental health self-rating */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <label
            htmlFor="mental-slider"
            className="font-display text-base font-semibold text-on-surface"
          >
            Mental health self-rating
          </label>
          <span className="font-display text-base font-semibold text-primary-container tabular-nums">
            {form.mental_health_score} / {limits.mental_health_score.max}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <Frown className="w-5 h-5 text-on-surface-variant shrink-0" />
          <input
            id="mental-slider"
            type="range"
            min={limits.mental_health_score.min}
            max={limits.mental_health_score.max}
            step={limits.mental_health_score.step ?? 1}
            value={form.mental_health_score}
            disabled={submitting}
            onChange={(e) =>
              setForm((prev) =>
                prev ? { ...prev, mental_health_score: parseFloat(e.target.value) } : prev
              )
            }
            className="w-full wellness-slider bg-surface-container-high cursor-pointer"
          />
          <Smile className="w-5 h-5 text-on-surface-variant shrink-0" />
        </div>
        <div className="flex justify-between text-[11px] font-medium text-on-surface-variant px-7">
          <span>Struggling</span>
          <span>Thriving</span>
        </div>
      </div>

      {/* Conflicts over social media */}
      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm flex items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-display text-base font-semibold text-on-surface">
            Conflicts over social media
          </span>
          <span className="text-[11px] text-on-surface-variant">
            Arguments with family, friends or partner
          </span>
        </div>
        <div className="flex items-center gap-2 bg-surface-container-low rounded-full p-1 shrink-0">
          <button
            type="button"
            aria-label="Decrease conflicts"
            onClick={() =>
              setForm((prev) =>
                prev
                  ? {
                      ...prev,
                      conflicts_over_social_media: Math.max(
                        limits.conflicts_over_social_media.min,
                        prev.conflicts_over_social_media - 1
                      ),
                    }
                  : prev
              )
            }
            disabled={
              form.conflicts_over_social_media <= limits.conflicts_over_social_media.min ||
              submitting
            }
            className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="font-display text-base font-semibold text-on-surface w-8 text-center tabular-nums">
            {form.conflicts_over_social_media}
          </span>
          <button
            type="button"
            aria-label="Increase conflicts"
            onClick={() =>
              setForm((prev) =>
                prev
                  ? {
                      ...prev,
                      conflicts_over_social_media: Math.min(
                        limits.conflicts_over_social_media.max,
                        prev.conflicts_over_social_media + 1
                      ),
                    }
                  : prev
              )
            }
            disabled={
              form.conflicts_over_social_media >= limits.conflicts_over_social_media.max ||
              submitting
            }
            className="w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface flex items-center justify-center shadow-sm active:scale-95 transition-transform disabled:opacity-40 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Backend 400 Validation Errors under the form */}
      {validationErrors.length > 0 && (
        <div
          role="alert"
          className="bg-error-container text-on-error-container rounded-xl p-4 flex flex-col gap-1.5"
        >
          <div className="flex items-center gap-2 font-semibold text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Please fix the following issues</span>
          </div>
          <ul className="list-disc pl-5 text-xs space-y-1">
            {validationErrors.map((msg, idx) => (
              <li key={idx}>{msg}</li>
            ))}
          </ul>
        </div>
      )}

      {/* API Connection Error on Submit */}
      {submitConnectionError && (
        <ApiErrorCard
          title="Analysis request failed"
          message={submitConnectionError}
          apiUrl={apiUrl}
          onRetry={() => {
            setSubmitConnectionError(null);
            void submitAnalysis();
          }}
          onOpenApiSettings={onOpenApiSettings}
          isRetrying={submitting}
        />
      )}

      {/* Fixed Bottom CTA Button inside 430px frame */}
      <div className="fixed bottom-[76px] left-1/2 -translate-x-1/2 w-full max-w-[430px] px-5 z-40 pointer-events-none">
        <button
          type="submit"
          disabled={submitting}
          className="pointer-events-auto w-full py-3.5 px-6 rounded-lg bg-primary-container hover:bg-primary text-on-primary text-base font-semibold shadow-md flex items-center justify-center gap-2 active:scale-[0.99] transition-all disabled:opacity-75 cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Analyzing...</span>
            </>
          ) : (
            <span>Analyze me</span>
          )}
        </button>
      </div>
    </form>
  );
};
