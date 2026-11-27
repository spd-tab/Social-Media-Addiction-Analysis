import { useState } from 'react';
import { CheckInView } from './components/CheckInView';
import { HomeView } from './components/HomeView';
import { InsightsView } from './components/InsightsView';
import { MyAnalysisView } from './components/MyAnalysisView';
import { ActiveView, NavigationShell, TabRoute } from './components/NavigationShell';
import { ProfileView } from './components/ProfileView';
import {
  clearStoredAnalysisData,
  createSavedRecord,
  loadHistory,
  loadLatestResult,
  loadProfile,
  saveHistory,
  saveLatestResult,
  saveProfile,
} from './services/storage';
import {
  AnalyzeRequestPayload,
  AnalyzeResponse,
  SavedAnalysisRecord,
  UserProfile,
} from './types/api';

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [latestResult, setLatestResult] = useState<SavedAnalysisRecord | null>(() =>
    loadLatestResult()
  );
  const [history, setHistory] = useState<SavedAnalysisRecord[]>(() => loadHistory());

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [previousTab, setPreviousTab] = useState<TabRoute>('home');
  const [selectedRecord, setSelectedRecord] = useState<SavedAnalysisRecord | null>(() =>
    loadLatestResult()
  );
  const [openApiModalOnProfile, setOpenApiModalOnProfile] = useState(false);

  const handleNavigate = (view: ActiveView) => {
    if (view !== 'analysis') {
      setPreviousTab(view);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenApiSettings = () => {
    setOpenApiModalOnProfile(true);
    handleNavigate('profile');
  };

  const handleAnalysisComplete = (
    inputs: AnalyzeRequestPayload,
    response: AnalyzeResponse
  ) => {
    const newRecord = createSavedRecord(inputs, response);

    // Save latest result and prepend to 50-item history array in localStorage
    setLatestResult(newRecord);
    saveLatestResult(newRecord);

    setHistory((prev) => {
      const next = [newRecord, ...prev].slice(0, 50);
      saveHistory(next);
      return next;
    });

    setSelectedRecord(newRecord);
    setPreviousTab('check-in');
    setActiveView('analysis');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAnalysis = (record: SavedAnalysisRecord) => {
    if (activeView !== 'analysis') {
      setPreviousTab(activeView);
    }
    setSelectedRecord(record);
    setActiveView('analysis');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAnalysisFromInsights = () => {
    if (latestResult && latestResult.analysis) {
      handleOpenAnalysis(latestResult);
    } else {
      handleNavigate('check-in');
    }
  };

  const handleSaveToHistory = (record: SavedAnalysisRecord) => {
    setHistory((prev) => {
      if (prev.some((item) => item.id === record.id)) return prev;
      const next = [record, ...prev].slice(0, 50);
      saveHistory(next);
      return next;
    });
    setLatestResult(record);
    saveLatestResult(record);
  };

  const handleUpdateProfile = (next: UserProfile) => {
    setProfile(next);
    saveProfile(next);
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      if (latestResult?.id === id) {
        const nextLatest = next[0] ?? null;
        setLatestResult(nextLatest);
        saveLatestResult(nextLatest);
      }
      return next;
    });
  };

  const handleClearAllData = () => {
    clearStoredAnalysisData();
    setLatestResult(null);
    setHistory([]);
    setSelectedRecord(null);
  };

  const isSelectedSaved = selectedRecord
    ? history.some((item) => item.id === selectedRecord.id)
    : false;

  return (
    <NavigationShell
      activeView={activeView}
      userName={profile.name}
      avatarColor={profile.avatarColor}
      onNavigate={handleNavigate}
      onBackFromAnalysis={() => handleNavigate(previousTab)}
    >
      {activeView === 'home' && (
        <HomeView
          userName={profile.name}
          latest={latestResult}
          history={history}
          onStartCheckIn={() => handleNavigate('check-in')}
          onOpenAnalysis={handleOpenAnalysis}
          onOpenInsights={() => handleNavigate('insights')}
        />
      )}

      {activeView === 'check-in' && (
        <CheckInView
          apiUrl={profile.apiUrl}
          lastInputs={latestResult?.inputs ?? null}
          onAnalysisComplete={handleAnalysisComplete}
          onOpenApiSettings={handleOpenApiSettings}
        />
      )}

      {activeView === 'insights' && (
        <InsightsView
          apiUrl={profile.apiUrl}
          hasLatestAnalysis={Boolean(latestResult?.analysis)}
          onOpenMyAnalysis={handleOpenAnalysisFromInsights}
          onOpenApiSettings={handleOpenApiSettings}
        />
      )}

      {activeView === 'profile' && (
        <ProfileView
          profile={profile}
          history={history}
          autoOpenApiModal={openApiModalOnProfile}
          onConsumedAutoOpenApiModal={() => setOpenApiModalOnProfile(false)}
          onUpdateProfile={handleUpdateProfile}
          onDeleteHistoryItem={handleDeleteHistoryItem}
          onClearAllData={handleClearAllData}
          onOpenAnalysis={handleOpenAnalysis}
        />
      )}

      {activeView === 'analysis' && selectedRecord && (
        <MyAnalysisView
          record={selectedRecord}
          isSavedInHistory={isSelectedSaved}
          onSaveToHistory={handleSaveToHistory}
          onReCheck={() => handleNavigate('check-in')}
        />
      )}
    </NavigationShell>
  );
}
