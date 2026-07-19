import React, { useState } from 'react';
import { GoogleTask, GoogleTaskList } from '../types';
import { Plus, Trash2, Calendar, AlertCircle, Edit3, X, ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TasksListProps {
  taskLists: GoogleTaskList[];
  selectedListId: string;
  tasks: GoogleTask[];
  onSelectTaskList: (listId: string) => void;
  onAddTask: (title: string, notes?: string, due?: string) => Promise<void>;
  onToggleTaskStatus: (taskId: string, currentStatus: 'completed' | 'needsAction') => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onUpdateTask: (taskId: string, updates: Partial<GoogleTask>) => Promise<void>;
  isTasksLoading: boolean;
}

export const TasksList: React.FC<TasksListProps> = ({
  taskLists,
  selectedListId,
  tasks,
  onSelectTaskList,
  onAddTask,
  onToggleTaskStatus,
  onDeleteTask,
  onUpdateTask,
  isTasksLoading,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newDue, setNewDue] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [isSubmitLoading, setIsSubmitLoading] = useState(false);

  // States for deleting confirmation modal
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [taskToDeleteTitle, setTaskToDeleteTitle] = useState('');

  // States for inline editing
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isEditLoading, setIsEditLoading] = useState(false);

  const selectedList = taskLists.find((l) => l.id === selectedListId);

  const handleAddNewTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setIsSubmitLoading(true);
    try {
      await onAddTask(
        newTitle.trim(),
        newNotes.trim() || undefined,
        newDue ? new Date(newDue).toISOString() : undefined
      );
      setNewTitle('');
      setNewNotes('');
      setNewDue('');
      setIsAdding(false);
    } catch (err) {
      console.error('Failed to create task:', err);
    } finally {
      setIsSubmitLoading(false);
    }
  };

  const handleTriggerDelete = (taskId: string, title: string) => {
    setConfirmDeleteId(taskId);
    setTaskToDeleteTitle(title);
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await onDeleteTask(confirmDeleteId);
    } catch (err) {
      console.error('Failed to delete task:', err);
    } finally {
      setConfirmDeleteId(null);
      setTaskToDeleteTitle('');
    }
  };

  const handleStartEdit = (task: GoogleTask) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditNotes(task.notes || '');
  };

  const handleSaveEdit = async (taskId: string) => {
    if (!editTitle.trim()) return;
    setIsEditLoading(true);
    try {
      await onUpdateTask(taskId, {
        title: editTitle.trim(),
        notes: editNotes.trim() || undefined,
      });
      setEditingTaskId(null);
    } catch (err) {
      console.error('Failed to update task:', err);
    } finally {
      setIsEditLoading(false);
    }
  };

  const activeTasks = tasks.filter((t) => t.status === 'needsAction');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  return (
    <div id="tasks-manager-container" className="bg-[#FDFDFD] p-8 border border-[#F0F0F0] rounded-lg space-y-8">
      {/* List Header / Dropdown Selector */}
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b border-[#F0F0F0] pb-6">
        <div className="space-y-1">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A0A0A0]">Google Tasks</h2>
          <p className="text-xs text-[#707070] font-light">Syncs in real-time with your Google Workspace</p>
        </div>

        {/* Task List Selector */}
        <div className="relative">
          <select
            value={selectedListId}
            onChange={(e) => onSelectTaskList(e.target.value)}
            id="tasklist-dropdown"
            className="w-full sm:w-auto appearance-none bg-white border border-[#E5E5E5] text-[#1A1A1A] px-5 py-2.5 pr-12 rounded-sm font-light text-[13px] focus:outline-hidden focus:border-black cursor-pointer"
          >
            {taskLists.map((list) => (
              <option key={list.id} value={list.id}>
                {list.title}
              </option>
            ))}
          </select>
          <div className="absolute top-1/2 right-4 -translate-y-1/2 pointer-events-none text-[#A0A0A0]">
            <ChevronDown className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Adding Trigger / Form */}
      <div>
        {!isAdding ? (
          <button
            onClick={() => setIsAdding(true)}
            id="trigger-add-task-btn"
            className="flex items-center gap-2 text-black bg-white hover:bg-gray-50 border border-[#D1D1D1] hover:border-black px-5 py-2.5 rounded-sm font-bold text-[10px] tracking-widest uppercase transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add New Task
          </button>
        ) : (
          <motion.form
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            onSubmit={handleAddNewTask}
            className="p-6 bg-white border border-[#E5E5E5] rounded-lg space-y-4 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-3">
              <h3 className="text-[10px] font-bold text-black uppercase tracking-widest">New Task Details</h3>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="text-[#A0A0A0] hover:text-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="Task title..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-white border border-[#E5E5E5] rounded-sm px-4 py-2.5 text-sm focus:outline-hidden focus:border-black placeholder:text-[#A0A0A0] font-light"
                  required
                />
              </div>

              <div>
                <textarea
                  placeholder="Add details/notes... (optional)"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full bg-white border border-[#E5E5E5] rounded-sm px-4 py-2.5 text-sm focus:outline-hidden focus:border-black placeholder:text-[#A0A0A0] min-h-[70px] font-light"
                />
              </div>

              <div className="flex items-center gap-3 bg-white border border-[#E5E5E5] rounded-sm px-4 py-2.5">
                <Calendar className="w-4 h-4 text-[#A0A0A0]" />
                <input
                  type="date"
                  value={newDue}
                  onChange={(e) => setNewDue(e.target.value)}
                  className="bg-transparent border-0 text-sm focus:outline-hidden text-[#1A1A1A] cursor-pointer w-full font-light"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-4 pt-3 border-t border-[#F0F0F0]">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-4 py-2 text-[10px] font-bold text-[#707070] hover:text-black uppercase tracking-widest cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitLoading || !newTitle.trim()}
                className="px-6 py-2.5 text-[10px] font-bold bg-black text-white hover:bg-[#333] uppercase tracking-widest rounded-sm cursor-pointer disabled:opacity-40"
              >
                {isSubmitLoading ? 'Saving...' : 'Add Task'}
              </button>
            </div>
          </motion.form>
        )}
      </div>

      {/* Task Listing */}
      <div className="space-y-8">
        {isTasksLoading ? (
          <div className="text-center py-8">
            <div className="w-5 h-5 border border-black border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-[10px] font-bold uppercase tracking-widest text-[#A0A0A0]">Syncing with Google...</p>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Active Tasks Section */}
            <div className="space-y-4">
              <h3 className="text-[10px] font-bold text-[#A0A0A0] uppercase tracking-[0.2em]">
                Pending Tasks ({activeTasks.length})
              </h3>
              
              {activeTasks.length > 0 ? (
                <div className="divide-y divide-[#F0F0F0] border-t border-[#F0F0F0]">
                  {activeTasks.map((task) => (
                    <div key={task.id} className="py-4 flex items-start justify-between gap-4 group">
                      <div className="flex items-start gap-5 flex-1 min-w-0">
                        {/* Checkbox Trigger */}
                        <button
                          onClick={() => onToggleTaskStatus(task.id, task.status)}
                          className="mt-1 transition-transform active:scale-95 cursor-pointer"
                        >
                          <div className="w-5 h-5 rounded-full border border-[#D1D1D1] flex-shrink-0 flex items-center justify-center transition-colors hover:border-black">
                            <div className="w-2 h-2 rounded-full bg-black opacity-0" />
                          </div>
                        </button>

                        <div className="flex-1 min-w-0">
                          {editingTaskId === task.id ? (
                            <div className="space-y-3 mt-1 p-4 bg-white border border-[#E5E5E5] rounded-sm">
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                className="w-full bg-white border border-[#E5E5E5] rounded-sm px-3 py-1.5 text-sm focus:outline-hidden focus:border-black font-light"
                                required
                              />
                              <textarea
                                value={editNotes}
                                onChange={(e) => setEditNotes(e.target.value)}
                                className="w-full bg-white border border-[#E5E5E5] rounded-sm px-3 py-1.5 text-xs focus:outline-hidden focus:border-black font-light"
                                placeholder="Add notes..."
                              />
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => handleSaveEdit(task.id)}
                                  disabled={isEditLoading || !editTitle.trim()}
                                  className="flex items-center gap-1.5 text-[9px] font-bold bg-black text-white px-4 py-1.5 rounded-sm hover:bg-[#333] uppercase tracking-wider cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingTaskId(null)}
                                  className="text-[9px] font-semibold text-[#707070] px-3 py-1.5 rounded-sm hover:bg-gray-100 uppercase tracking-wider cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="font-medium text-[#1A1A1A] text-[15px] break-words">
                                {task.title}
                              </p>
                              {task.notes && (
                                <p className="text-xs text-[#707070] mt-1 leading-relaxed break-words font-light">
                                  {task.notes}
                                </p>
                              )}
                              {task.due && (
                                <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#A0A0A0] uppercase tracking-widest font-mono">
                                  <Calendar className="w-3.5 h-3.5" />
                                  Due: {new Date(task.due).toLocaleDateString()}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>

                      {/* Task Actions */}
                      {editingTaskId !== task.id && (
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            onClick={() => handleStartEdit(task)}
                            className="p-1.5 text-[#A0A0A0] hover:text-black rounded-sm transition-colors cursor-pointer"
                            title="Edit task"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleTriggerDelete(task.id, task.title)}
                            className="p-1.5 text-[#A0A0A0] hover:text-black rounded-sm transition-colors cursor-pointer"
                            title="Delete task"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 bg-white border border-dashed border-[#E5E5E5] rounded-lg text-center text-[#A0A0A0] text-xs font-light tracking-wider uppercase">
                  No pending tasks in this list
                </div>
              )}
            </div>

            {/* Completed Tasks Section */}
            {completedTasks.length > 0 && (
              <div className="space-y-4 pt-6 border-t border-[#F0F0F0]">
                <h3 className="text-[10px] font-bold text-[#A0A0A0] uppercase tracking-[0.2em]">
                  Completed Tasks ({completedTasks.length})
                </h3>
                
                <div className="divide-y divide-[#F0F0F0] border-t border-[#F0F0F0]">
                  {completedTasks.map((task) => (
                    <div key={task.id} className="py-3.5 flex items-start justify-between gap-4 group">
                      <div className="flex items-start gap-5 flex-1 min-w-0 opacity-40">
                        {/* Checkbox Trigger */}
                        <button
                          onClick={() => onToggleTaskStatus(task.id, task.status)}
                          className="mt-1 cursor-pointer"
                        >
                          <div className="w-5 h-5 rounded-full border border-black bg-black flex-shrink-0 flex items-center justify-center">
                            <svg width="10" height="8" viewBox="0 0 10 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                              <path d="M1 4L3.5 6.5L9 1" stroke="white" stroke-width="1.5" />
                            </svg>
                          </div>
                        </button>

                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-[#1A1A1A] text-[15px] line-through break-words">
                            {task.title}
                          </p>
                          {task.notes && (
                            <p className="text-xs text-[#707070] mt-1 line-through leading-relaxed break-words font-light">
                              {task.notes}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Delete Completed Task */}
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleTriggerDelete(task.id, task.title)}
                          className="p-1.5 text-[#A0A0A0] hover:text-black rounded-sm transition-colors cursor-pointer"
                          title="Delete task"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* COMPLIANT DESTRUCTIVE ACTION CONFIRMATION MODAL */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 bg-black/20 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              className="bg-white p-8 rounded-lg max-w-md w-full border border-[#E5E5E5] shadow-xl space-y-5"
            >
              <div className="flex items-center gap-3 text-black border-b border-[#F0F0F0] pb-4">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <h3 className="text-xs font-bold uppercase tracking-widest text-black">Delete Task?</h3>
              </div>
              
              <p className="text-sm text-[#707070] leading-relaxed font-light">
                Are you sure you want to delete <span className="font-medium text-[#1A1A1A]">"{taskToDeleteTitle}"</span>? This action permanently removes it from your Google Tasks.
              </p>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#F0F0F0]">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteId(null);
                    setTaskToDeleteTitle('');
                  }}
                  className="px-4 py-2 text-[10px] font-bold text-[#707070] hover:text-black uppercase tracking-widest cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  id="confirm-delete-btn"
                  className="px-6 py-2.5 text-[10px] font-bold bg-black text-white hover:bg-[#333] uppercase tracking-widest rounded-sm cursor-pointer"
                >
                  Confirm Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

