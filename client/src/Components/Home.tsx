import { useState } from "react";
import KanbanBoard from "./KanbanBoard";
import TaskCalendar from "./TaskCalendar";
import { CalendarDays, Search, Columns3, List, Plus, CheckCircle, Clock, ListTodo, AlertTriangle } from "lucide-react";
import { useAppState, type UITask } from "../Context/AppContext";
import { CreateTaskDialog } from "./CreateTaskDialog";
import { EditTaskDialog } from "./EditTaskDialog";

const AnalyticsCard = ({ tasks }: { tasks: UITask[] }) => {
  const cards = [
    { title: "Total Tasks", value: tasks.length, icon: <ListTodo className="h-5 w-5 text-blue-600 dark:text-blue-400" />, bg: "bg-blue-100 dark:bg-blue-900/40" },
    { title: "In Progress", value: tasks.filter((t) => t.status === "In Progress").length, icon: <Clock className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />, bg: "bg-yellow-100 dark:bg-yellow-900/40" },
    { title: "Completed", value: tasks.filter((t) => t.status === "Done").length, icon: <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />, bg: "bg-green-100 dark:bg-green-900/40" },
    { title: "High Priority", value: tasks.filter((t) => t.priority === "High").length, icon: <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />, bg: "bg-red-100 dark:bg-red-900/40" },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 mb-6">
      {cards.map((card) => (
        <div key={card.title} className="flex items-center gap-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-3 lg:p-5 shadow-sm transition-colors">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${card.bg}`}>{card.icon}</div>
          <div>
            <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">{card.value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{card.title}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

// Export for Project.tsx
export { AnalyticsCard };

const Home = () => {
  const { tasks, members, projects, addTask, updateTask, deleteTask, moveTask, isLoading } = useAppState();
  const [createOpen, setCreateOpen] = useState(false);
  const [editTask, setEditTask] = useState<UITask | null>(null);

  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("");
  const [projectId, setProjectId] = useState("");
  const [view, setView] = useState<"board" | "list" | "calendar">("board");
  const visible = tasks.filter(t =>
    (!priority || t.priority === priority) && (!projectId || t.projectId === projectId) &&
    [t.title, t.description, t.assignee?.name].join(" ").toLowerCase().includes(query.trim().toLowerCase())
  );
  const completed = visible.filter(t => t.status === "Done").length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500 text-sm">Loading tasks...</div>
      </div>
    );
  }

  const handleCreate = async (data: any) => {
    const project = projects.find((p) => p.name === data.project);
    const member = members.find((m) => m.name === data.assignee);
    await addTask({
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      projectId: project?.id || projects[0]?.id || "",
      assigneeId: member?.id || null,
      dueDate: data.dueDate || null,
    });
  };

  const handleSave = async (data: any) => {
    if (!editTask) return;
    const project = projects.find((p) => p.name === data.project);
    const member = members.find((m) => m.name === data.assignee);
    await updateTask(editTask.id, {
      subtasks: data.subtasks,
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      projectId: project?.id || editTask.projectId,
      assigneeId: member?.id || null,
      dueDate: data.dueDate || null,
    });
    setEditTask(null);
  };

  const handleDelete = async () => {
    if (!editTask) return;
    await deleteTask(editTask.id);
    setEditTask(null);
  };

  const taskToDialogData = (task: UITask) => ({
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    project: projects.find((p) => p.id === task.projectId)?.name || "",
    assignee: task.assignee?.name || "Unassigned",
    subtasks: task.subtasks ?? [],
    dueDate: task.dueDate?.slice(0, 10) || "",
  });

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 text-slate-900 dark:text-white">
        <div>
          <p className="text-xs uppercase tracking-widest font-semibold text-indigo-600 dark:text-indigo-300">{new Date().toLocaleDateString(undefined, {weekday:"long", month:"long", day:"numeric"})}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Workspace overview</h1>
        </div>
        {projects.length > 0 && <button onClick={() => setCreateOpen(true)} className="flex gap-2 items-center bg-indigo-600 hover:bg-indigo-700 rounded-xl px-4 py-2.5 text-white text-sm font-semibold"><Plus size={16}/> New task</button>}
      </header>
      <AnalyticsCard tasks={visible} />
      <section className="text-sm text-slate-700 dark:text-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <label className="tool flex gap-2 items-center flex-1 min-w-44"><Search size={16}/><input aria-label="Search tasks" className="w-full outline-none" placeholder="Search tasks or people" value={query} onChange={e => setQuery(e.target.value)}/></label>
          <select className="tool max-w-full" aria-label="Project filter" value={projectId} onChange={e => setProjectId(e.target.value)}>
            <option value="">All projects</option>
            {projects.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}
          </select>
          <select className="tool" aria-label="Priority filter" value={priority} onChange={e => setPriority(e.target.value)}>
            <option value="">All priorities</option>
            {["High","Medium","Low"].map(p => <option key={p}>{p}</option>)}
          </select>
          <div className="flex gap-1 rounded-xl bg-slate-200/70 dark:bg-gray-800 p-1">
            <button className="view" aria-pressed={view==="board"} onClick={() => setView("board")}><Columns3 size={15}/>Board</button>
            <button className="view" aria-pressed={view==="list"} onClick={() => setView("list")}><List size={15}/>List</button>
            <button className="view" aria-pressed={view==="calendar"} onClick={() => setView("calendar")}><CalendarDays size={15}/>Calendar</button>
          </div>
        </div>
        <div className="flex items-center gap-3 mt-5 text-xs">
          <span aria-live="polite">{completed} of {visible.length} complete</span>
          <progress aria-label="Completion" className="h-1.5 w-28 accent-indigo-600" max={visible.length || 1} value={completed}/>
          {(priority || query || projectId) && <button className="underline" onClick={() => {setPriority(""); setQuery(""); setProjectId("")}}>Clear filters</button>}
        </div>
        {!visible.length ? <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-10 text-center">
          <Columns3 className="mx-auto mb-3 text-indigo-500"/>
          <h2 className="font-semibold text-lg">{tasks.length ? "No matching tasks" : projects.length ? "Create your first task" : "Start your first project"}</h2>
          <p className="mt-1">{tasks.length ? "Try a different search or clear the filters." : projects.length ? "Select New task to add work to your board." : "Open the navigation and select New project to get started."}</p>
        </div> : view==="calendar" ? <TaskCalendar tasks={visible} onOpen={setEditTask}/> : view==="list" ? <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-700 rounded-xl bg-white dark:bg-gray-800">
          {visible.map(t => <button key={t.id} onClick={() => setEditTask(t)} className="grid w-full text-left items-center gap-2 grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr] p-4 hover:bg-indigo-50 dark:hover:bg-gray-700">
            <strong className="break-words">{t.title}</strong>
            <span>{t.assignee?.name || "Unassigned"}</span><span>{t.status}</span><span>{t.priority}</span>
            <span>{t.dueDate?.slice(0,10) || "No due date"}</span>
          </button>)}
        </div> : <KanbanBoard tasks={visible} onMoveTask={moveTask} onTaskClick={setEditTask}/>}
      </section>

      <CreateTaskDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
        projects={projects.map((p) => p.name)}
        members={members.map((m) => m.name)}
      />

      <EditTaskDialog
        isOpen={!!editTask}
        onClose={() => setEditTask(null)}
        onSave={handleSave}
        onDelete={handleDelete}
        task={editTask ? taskToDialogData(editTask) : null}
        projects={projects.map((p) => p.name)}
        members={members.map((m) => m.name)}
      />
    </div>
  );
};

export default Home;
