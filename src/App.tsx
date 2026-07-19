import { useEffect, useState, useCallback } from 'react';
import { User } from 'firebase/auth';
import { CalendarEvent, GoogleTask, GoogleTaskList, BriefingResponse } from './types';
import { initAuth, googleSignIn, logout } from './lib/auth';
import {
  fetchTodayEvents,
  fetchTaskLists,
  fetchTasks,
  createTask,
  updateTask,
  deleteTask,
} from './lib/workspace';
import { GSIButton } from './components/GSIButton';
import { DailyBriefing } from './components/DailyBriefing';
import { TasksList } from './components/TasksList';
import { CalendarAgenda } from './components/CalendarAgenda';
import { Sparkles, Sun, LogOut, RefreshCw, Layers, Calendar, CheckSquare, Settings } from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  // App Data State
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  const [briefing, setBriefing] = useState<BriefingResponse | null>(null);

  // Loading States
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [isTasksLoading, setIsTasksLoading] = useState(false);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);

  // Active Tab state for desktop/mobile responsive views
  const [activeTab, setActiveTab] = useState<'briefing' | 'tasks' | 'calendar'>('briefing');

  // Handle successful auth & bootstrap data loading
  const handleAuthSuccess = useCallback(async (currUser: User, currToken: string) => {
    setUser(currUser);
    setToken(currToken);
    setNeedsAuth(false);
    setIsAuthChecking(false);
  }, []);

  const handleAuthFailure = useCallback(() => {
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setIsAuthChecking(false);
  }, []);

  // Initialize Auth state listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (currUser, currToken) => {
        handleAuthSuccess(currUser, currToken);
      },
      () => {
        handleAuthFailure();
      }
    );
    return () => unsubscribe();
  }, [handleAuthSuccess, handleAuthFailure]);

  // Main login handler
  const handleLogin = async () => {
    setIsAuthChecking(true);
    try {
      const result = await googleSignIn();
      if (result) {
        handleAuthSuccess(result.user, result.accessToken);
      } else {
        handleAuthFailure();
      }
    } catch (err) {
      console.error('Google Sign-in failed:', err);
      handleAuthFailure();
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      handleAuthFailure();
      // Reset all states
      setEvents([]);
      setTaskLists([]);
      setSelectedListId('');
      setTasks([]);
      setBriefing(null);
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  // Generate Daily Briefing using backend endpoint
  const generateDailyBriefing = async (currentEvents: CalendarEvent[], currentTasks: GoogleTask[]) => {
    setIsBriefingLoading(true);
    setBriefingError(null);
    try {
      const res = await fetch('/api/briefing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          events: currentEvents,
          tasks: currentTasks.filter(t => t.status === 'needsAction'),
          userEmail: user?.displayName || user?.email || 'Martin',
          localTime: new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
        }),
      });

      if (!res.ok) {
        throw new Error('Could not compile briefing correctly from server');
      }

      const briefingData = await res.json();
      setBriefing(briefingData);
    } catch (err: any) {
      console.error('Briefing compilation error:', err);
      setBriefingError(err.message || 'Failed to synthesize daily schedule.');
    } finally {
      setIsBriefingLoading(false);
    }
  };

  // Fetch all starting Google Workspace data
  const loadWorkspaceData = useCallback(async (accessToken: string) => {
    setIsDataLoading(true);
    try {
      // 1. Fetch Calendar Events
      const todayEvents = await fetchTodayEvents(accessToken);
      setEvents(todayEvents);

      // 2. Fetch Google Task Lists
      const lists = await fetchTaskLists(accessToken);
      setTaskLists(lists);

      if (lists.length > 0) {
        const defaultListId = lists[0].id;
        setSelectedListId(defaultListId);

        // 3. Fetch Tasks for first list
        setIsTasksLoading(true);
        const fetchedTasks = await fetchTasks(accessToken, defaultListId);
        setTasks(fetchedTasks);
        setIsTasksLoading(false);

        // 4. Generate the Morning Briefing based on starting data
        await generateDailyBriefing(todayEvents, fetchedTasks);
      }
    } catch (err) {
      console.error('Failed to load Google Workspace data:', err);
    } finally {
      setIsDataLoading(false);
      setIsTasksLoading(false);
    }
  }, [user?.displayName, user?.email]);

  // Load Workspace Data once Token is available
  useEffect(() => {
    if (token) {
      loadWorkspaceData(token);
    }
  }, [token, loadWorkspaceData]);

  // Fetch Tasks when selected list changes
  const handleSelectTaskList = async (listId: string) => {
    if (!token) return;
    setSelectedListId(listId);
    setIsTasksLoading(true);
    try {
      const fetchedTasks = await fetchTasks(token, listId);
      setTasks(fetchedTasks);
    } catch (err) {
      console.error('Failed to switch task list:', err);
    } finally {
      setIsTasksLoading(false);
    }
  };

  // Task Actions Proxies
  const handleAddTask = async (title: string, notes?: string, due?: string) => {
    if (!token || !selectedListId) return;
    try {
      const newTask = await createTask(token, selectedListId, { title, notes, due });
      setTasks(prev => [newTask, ...prev]);
    } catch (err) {
      console.error('Task addition error:', err);
    }
  };

  const handleToggleTaskStatus = async (taskId: string, currentStatus: 'completed' | 'needsAction') => {
    if (!token || !selectedListId) return;
    const nextStatus = currentStatus === 'completed' ? 'needsAction' : 'completed';
    try {
      const updated = await updateTask(token, selectedListId, taskId, { status: nextStatus });
      setTasks(prev => prev.map(t => (t.id === taskId ? updated : t)));
    } catch (err) {
      console.error('Status toggling error:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!token || !selectedListId) return;
    try {
      await deleteTask(token, selectedListId, taskId);
      setTasks(prev => prev.filter(t => t.id !== taskId));
    } catch (err) {
      console.error('Task deletion error:', err);
    }
  };

  const handleUpdateTask = async (taskId: string, updates: Partial<GoogleTask>) => {
    if (!token || !selectedListId) return;
    try {
      const updated = await updateTask(token, selectedListId, taskId, updates);
      setTasks(prev => prev.map(t => (t.id === taskId ? updated : t)));
    } catch (err) {
      console.error('Task updating error:', err);
    }
  };

  const triggerManualRegeneration = () => {
    if (token) {
      generateDailyBriefing(events, tasks);
    }
  };

  // ----------------------------------------------------
  // GUEST OR NOT AUTHENTICATED SCREEN
  // ----------------------------------------------------
  if (needsAuth) {
    return (
      <div className="min-h-screen bg-[#FDFDFD] flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="max-w-md w-full bg-white rounded-lg border border-[#F0F0F0] p-10 shadow-sm text-center space-y-8 relative overflow-hidden"
        >
          <div className="space-y-5 relative z-10">
            <div className="mx-auto w-14 h-14 bg-white border border-[#F0F0F0] rounded-sm flex items-center justify-center text-black">
              <Sun className="w-6 h-6 text-black" />
            </div>
            
            <div className="space-y-3">
              <h1 className="text-3xl font-light text-[#1A1A1A] tracking-tight">
                Dawn Planner
              </h1>
              <p className="text-[#707070] text-sm font-light leading-relaxed px-2">
                Wake up to an organized, highly efficient day. Connect your Google Workspace account to receive daily briefings, calendar agendas, and task schedules in a minimalist interface.
              </p>
            </div>
          </div>

          <div className="pt-2 flex justify-center">
            <GSIButton onClick={handleLogin} isLoading={isAuthChecking} />
          </div>

          <p className="text-[10px] text-[#A0A0A0] uppercase tracking-widest font-light leading-relaxed">
            By connecting, you authorize secure permissions to sync tasks and view calendar agendas.
          </p>
        </motion.div>
      </div>
    );
  }

  // ----------------------------------------------------
  // AUTHENTICATED MAIN APPLICATION DASHBOARD
  // ----------------------------------------------------
  return (
    <div className="min-h-screen bg-[#FDFDFD] text-[#1A1A1A] font-sans flex flex-col">
      {/* Sleek Top Navigation */}
      <header className="sticky top-0 bg-[#FDFDFD]/90 backdrop-blur-md border-b border-[#F0F0F0] z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 border border-black flex items-center justify-center text-black rounded-sm bg-white">
              <Sun className="w-5 h-5 text-black" />
            </div>
            <div>
              <h1 className="text-base font-medium text-[#1A1A1A] tracking-tight">
                Dawn Planner
              </h1>
              <p className="text-[9px] text-[#A0A0A0] font-semibold tracking-[0.2em] uppercase mt-0.5">
                Daily Task & Calendar Organizer
              </p>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-3">
            {/* Quick Regeneration */}
            <button
              onClick={triggerManualRegeneration}
              disabled={isBriefingLoading || isDataLoading}
              id="refresh-briefing-btn"
              className="p-2 text-[#707070] hover:text-black rounded-sm transition-colors cursor-pointer disabled:opacity-40"
              title="Refresh AI briefing"
            >
              <RefreshCw className={`w-4 h-4 ${isBriefingLoading ? 'animate-spin text-black' : ''}`} />
            </button>

            {/* User Profile Summary */}
            <div className="hidden sm:flex flex-col items-end text-right">
              <span className="text-xs font-semibold text-[#1a1a1a] truncate max-w-[150px]">
                {user?.displayName || user?.email}
              </span>
              <span className="text-[9px] font-bold text-black uppercase tracking-widest mt-0.5">
                Sync Active
              </span>
            </div>

            {/* Logout Trigger */}
            <button
              onClick={handleLogout}
              id="logout-btn"
              className="p-2 text-[#A0A0A0] hover:text-black rounded-sm transition-colors cursor-pointer"
              title="Sign out of Google"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
        {/* Loading overlay for entire workspace */}
        {isDataLoading && (
          <div className="flex items-center justify-center gap-3 py-12 text-[#A0A0A0] text-xs uppercase tracking-widest font-light">
            <RefreshCw className="w-4 h-4 animate-spin text-black" />
            <span>Establishing Workspace synchronization...</span>
          </div>
        )}

        {!isDataLoading && (
          <>
            {/* Mobile / Tablet Tab Switcher */}
            <div className="lg:hidden flex bg-white p-1 rounded-sm border border-[#F0F0F0]">
              <button
                onClick={() => setActiveTab('briefing')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-sm text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                  activeTab === 'briefing'
                    ? 'bg-black text-white'
                    : 'text-[#A0A0A0] hover:text-black'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Briefing
              </button>
              <button
                onClick={() => setActiveTab('tasks')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-sm text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                  activeTab === 'tasks'
                    ? 'bg-black text-white'
                    : 'text-[#A0A0A0] hover:text-black'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                Tasks
              </button>
              <button
                onClick={() => setActiveTab('calendar')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-3 rounded-sm text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer ${
                  activeTab === 'calendar'
                    ? 'bg-black text-white'
                    : 'text-[#A0A0A0] hover:text-black'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                Calendar
              </button>
            </div>

            {/* Desktop Layout Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Side: Daily AI Morning Briefing (7 cols on desktop) */}
              <div
                className={`lg:col-span-7 space-y-8 ${
                  activeTab === 'briefing' ? 'block' : 'hidden lg:block'
                }`}
              >
                {isBriefingLoading ? (
                  <div className="p-8 bg-white rounded-lg border border-[#F0F0F0] text-center space-y-4 shadow-sm">
                    <div className="w-5 h-5 border border-black border-t-transparent rounded-full animate-spin mx-auto" />
                    <div className="space-y-1">
                      <p className="font-semibold text-[#1A1A1A] text-sm">Synthesizing Daily Morning Briefing...</p>
                      <p className="text-xs text-[#707070] font-light">
                        Analyzing your scheduled calendar and optimizing {tasks.filter(t => t.status === 'needsAction').length} pending tasks with Gemini.
                      </p>
                    </div>
                  </div>
                ) : briefingError ? (
                  <div className="p-8 bg-white border border-[#E5E5E5] rounded-lg text-center space-y-4 shadow-sm">
                    <p className="text-xs text-black font-semibold uppercase tracking-widest">
                      Synthesis Error: {briefingError}
                    </p>
                    <button
                      onClick={triggerManualRegeneration}
                      className="px-6 py-2.5 bg-black text-white hover:bg-[#333] font-bold text-[10px] tracking-widest uppercase transition-colors rounded-sm cursor-pointer"
                    >
                      Retry Synthesis
                    </button>
                  </div>
                ) : briefing ? (
                  <DailyBriefing briefing={briefing} />
                ) : (
                  <div className="p-10 bg-white rounded-lg border border-[#F0F0F0] text-center space-y-5 shadow-sm">
                    <Sun className="w-8 h-8 text-black mx-auto" />
                    <div className="space-y-2">
                      <h3 className="font-medium text-[#1A1A1A] text-base">Your briefing is waiting</h3>
                      <p className="text-xs text-[#707070] max-w-sm mx-auto leading-relaxed font-light">
                        Generate a beautiful, optimized chronological schedule merging today's calendar and tasks.
                      </p>
                    </div>
                    <button
                      onClick={triggerManualRegeneration}
                      className="px-6 py-3 bg-black text-white font-bold text-[10px] tracking-widest uppercase hover:bg-[#333] rounded-sm transition-colors cursor-pointer"
                    >
                      Generate Morning Briefing
                    </button>
                  </div>
                )}
              </div>

              {/* Right Side: Google Tasks & Google Calendar (5 cols on desktop) */}
              <div
                className={`lg:col-span-5 space-y-8 ${
                  activeTab !== 'briefing' ? 'block' : 'hidden lg:block'
                }`}
              >
                {/* Tasks List Manager */}
                <div className={activeTab === 'tasks' || activeTab === 'briefing' ? 'block' : 'hidden lg:block'}>
                  <TasksList
                    taskLists={taskLists}
                    selectedListId={selectedListId}
                    tasks={tasks}
                    onSelectTaskList={handleSelectTaskList}
                    onAddTask={handleAddTask}
                    onToggleTaskStatus={handleToggleTaskStatus}
                    onDeleteTask={handleDeleteTask}
                    onUpdateTask={handleUpdateTask}
                    isTasksLoading={isTasksLoading}
                  />
                </div>

                {/* Calendar Agenda */}
                <div className={activeTab === 'calendar' || activeTab === 'briefing' ? 'block' : 'hidden lg:block'}>
                  <CalendarAgenda events={events} isLoading={isDataLoading} />
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#FDFDFD] py-8 border-t border-[#F0F0F0] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#A0A0A0] font-light tracking-wide uppercase">
          <p>© {new Date().getFullYear()} Dawn Planner • Supported by Gemini API</p>
          <div className="flex items-center gap-6">
            <span>Workspace Integrations Active</span>
            <span>Secure Token cache</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
