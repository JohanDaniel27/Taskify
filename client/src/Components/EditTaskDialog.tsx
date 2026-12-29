import TaskActivity from "./TaskActivity";
import React, { useState, useEffect } from "react";
import type { TaskData } from "./CreateTaskDialog";

interface EditTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: TaskData) => void;
  onDelete: () => void;
  task: TaskData | null;
  projects?: string[];
  members?: string[];
}

export const EditTaskDialog: React.FC<EditTaskDialogProps> = ({
  isOpen, onClose, onSave, onDelete, task, projects = [], members = [],
}) => {
  const [draft, setDraft] = useState("");
  const [saveError, setSaveError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editTask, setEditTask] = useState<TaskData | null>(task);
  const [isRendered, setIsRendered] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    let enterTimeout: number;
    let exitTimeout: number;
    if (isOpen) {
      setIsRendered(true);
      setDraft("");
      setSaveError(false);
      setEditTask(task);
      setShowDeleteConfirm(false);
      enterTimeout = window.setTimeout(() => setIsVisible(true), 10);
    } else {
      setIsVisible(false);
      exitTimeout = window.setTimeout(() => setIsRendered(false), 300);
    }
    return () => { clearTimeout(enterTimeout); clearTimeout(exitTimeout); };
  }, [isOpen, task?.id]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (!editTask) return;
    const { name, value } = e.target;
    setEditTask((prev) => prev ? { ...prev, [name]: value } : null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTask || saving) return;
    setSaving(true);
    try {
      await onSave({ ...editTask, subtasks: draft.trim() ? [...items, {title:draft.trim(),done:false}] : items });
      onClose();
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (showDeleteConfirm) { onDelete(); onClose(); }
    else setShowDeleteConfirm(true);
  };

  if (!isRendered || !editTask) return null;

  const items = editTask.subtasks ?? [];
  function addItem() {
    if (!draft.trim() || !editTask || items.length >= 100) return;
    setEditTask({...editTask, subtasks:[...items, { title:draft.trim(), done:false }]});
    setDraft("");
  }
  const statusOptions = ["Backlog", "Todo", "In Progress", "In Review", "Done"];
  const priorityOptions = ["Low", "Medium", "High"];
  const assigneeOptions = ["Unassigned", ...members];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className={`absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity duration-300 ease-in-out ${isVisible ? "opacity-100" : "opacity-0"}`}
        onClick={onClose}
      />
      <div className={`relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-white dark:bg-gray-800 shadow-2xl ring-1 ring-black/5 transform transition-all duration-300 ease-out ${isVisible ? "translate-y-0 opacity-100 scale-100" : "translate-y-4 opacity-0 scale-95"}`}>
        <div className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Edit Task</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg p-1">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSave} className="p-6">
          <div className="space-y-5">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Title</label>
              <input type="text" name="title" value={editTask.title} onChange={handleChange} required
                className="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all" />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Description</label>
              <textarea name="description" value={editTask.description} onChange={handleChange} rows={3}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all" />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-5">
              {[
                { id: "status", label: "Status", options: statusOptions },
                { id: "priority", label: "Priority", options: priorityOptions },
                { id: "project", label: "Project", options: projects.length ? projects : ["No projects"] },
                { id: "assignee", label: "Assignee", options: assigneeOptions },
              ].map((field) => (
                <div key={field.id}>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{field.label}</label>
                  <select id={field.id} name={field.id} value={(editTask as any)[field.id]} onChange={handleChange}
                    className="w-full cursor-pointer rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all">
                    {field.options.map((opt) => <option key={opt}>{opt}</option>)}
                  </select>
                </div>
              ))}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Due Date</label>
              <input type="date" name="dueDate" value={editTask.dueDate} onChange={handleChange}
                className="w-full rounded-lg border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all" />
            </div>
          </div>
          <fieldset className="mt-4 space-y-2 text-sm text-gray-700 dark:text-gray-100">
            <legend className="font-semibold">Subtasks ? {items.filter(item => item.done).length}/{items.length}</legend>
            {items.map((item,i) => <div className="flex gap-2 items-center" key={i}>
              <label className="flex gap-2 flex-1 min-w-0 items-center">
                <input type="checkbox" checked={item.done} onChange={() => setEditTask({...editTask,
                  subtasks:items.map((entry,j) => j===i ? {...entry,done:!entry.done} : entry)})}/>
                <span className={item.done ? "line-through opacity-60 break-all" : "break-all"}>{item.title}</span>
              </label>
              <button type="button" aria-label={`Remove ${item.title}`} onClick={() => setEditTask({...editTask,subtasks:items.filter((_,j)=>i!==j)})}>?</button>
            </div>)}
            {items.length < 100 && <div className="flex items-center gap-2">
              <input className="tool min-w-0 flex-1" aria-label="New subtask" placeholder="Add a subtask" maxLength={200} value={draft}
                onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault(); addItem()}}}/>
              <button type="button" className="tool" onClick={addItem}>Add</button>
            </div>}
            {saveError && <p role="alert">Could not save changes. Please try again.</p>}
          </fieldset>
          {editTask.id && <TaskActivity key={editTask.id} taskId={editTask.id}/> }
          <div className="mt-8 flex items-center justify-between border-t border-gray-100 dark:border-gray-700 pt-6">
            {!showDeleteConfirm ? (
              <button type="button" onClick={handleDelete}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm shadow-red-200/50 hover:bg-red-700 active:scale-[0.98] transition-all">
                Delete
              </button>
            ) : (
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowDeleteConfirm(false)}
                  className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                  Keep
                </button>
                <button type="button" onClick={handleDelete}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 active:scale-[0.98] transition-all">
                  Confirm Delete
                </button>
              </div>
            )}
            <div className="flex items-center gap-3">
              <button type="button" onClick={onClose}
                className="rounded-lg px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white transition-colors">
                Cancel
              </button>
              <button type="submit" disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-200 hover:bg-blue-700 active:scale-[0.98] transition-all">
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
