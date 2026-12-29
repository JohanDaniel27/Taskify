import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bell, Menu, X, Home, Settings, Users, FolderKanban, Plus, CheckSquare, LogOut } from "lucide-react";
import { useAppState } from "../Context/AppContext";
import { useAuth } from "../Context/AuthContext";
import { useState } from "react";
import { CreateTaskDialog } from "./CreateTaskDialog";
import ThemeToggle from "./ThemeToggle";

const cls = (...classes: (string | boolean | undefined)[]) =>
  classes.filter(Boolean).join(" ");

const AppSidebar = () => {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { projects, members, addProject, addTask } = useAppState();
  const { user, logout } = useAuth();
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [newProjectName, setNewProjectName] = useState("");

  const navItems = [
    { icon: Home, label: "Home", path: "/" },
    { icon: CheckSquare, label: "My Tasks", path: "/my-tasks" },
    { icon: Bell, label: "Notifications", path: "/notifications" },
    { icon: Users, label: "Members", path: "/members" },
    { icon: Settings, label: "Settings", path: "/settings" },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleAddProject = async () => {
    if (!newProjectName.trim()) return;
    await addProject({ name: newProjectName.trim() });
    setNewProjectName("");
    setCreateProjectOpen(false);
  };

  const handleCreateTask = async (data: any) => {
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

  return (
    <>
    <button aria-label="Open navigation" aria-expanded={open} className="md:hidden fixed top-3 left-3 z-30 bg-indigo-600 text-white p-2 rounded-lg" onClick={() => setOpen(true)}><Menu size={18}/></button>
    {open && <button aria-label="Close navigation" onClick={() => setOpen(false)} className="md:hidden fixed inset-0 bg-slate-950/40 z-40" />}
    <aside className={cls(open ? "flex" : "hidden", "md:flex fixed md:sticky z-50 h-dvh w-[248px] shrink-0 flex-col border-r border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 top-0 transition-colors")}>
      <button className="md:hidden self-end p-2 text-gray-500" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18}/></button>
      {/* Workspace Header */}
      <div className="flex h-14 items-center gap-3 px-4 border-b border-gray-100 dark:border-gray-800 transition-colors">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-indigo-600 text-white text-sm font-semibold">
          <CheckSquare size={19}/>
        </div>
        <span className="text-lg tracking-tight font-bold text-gray-900 dark:text-gray-100">Taskify</span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-col gap-0.5 px-2 py-2">
        {navItems.map((item) => {
          const active = isActive(item.path);
          return (
            <Link key={item.path} to={item.path}
              className={cls(
                "flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                active ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200" : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
              )}>
              <item.icon className="h-[18px] w-[18px] stroke-[2]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mx-3 my-1 h-px bg-gray-200 dark:bg-gray-800 transition-colors" />

      {/* New Task Button */}
      <div className="px-3 py-2">
        <button
          onClick={() => projects.length ? setCreateTaskOpen(true) : setCreateProjectOpen(true)}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          {projects.length ? "New task" : "New project"}
        </button>
      </div>

      <div className="mx-3 my-1 h-px bg-gray-200 dark:bg-gray-800 transition-colors" />

      {/* Projects */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">Projects</span>
          <button aria-label="Create project" onClick={() => setCreateProjectOpen(!createProjectOpen)}
            className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            <Plus className="h-4 w-4 text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {createProjectOpen && (
          <div className="px-3 pb-2 flex gap-2">
            <input
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddProject()}
              placeholder="Project name..."
              className="flex-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-2 py-1 text-xs focus:outline-none focus:border-blue-500 transition-colors"
              autoFocus
            />
            <button onClick={handleAddProject}
              className="rounded-lg bg-indigo-600 px-2 py-1 text-xs text-white hover:bg-indigo-700 transition-colors">
              Add
            </button>
          </div>
        )}

        <div className="flex flex-col gap-0.5 px-2 overflow-y-auto flex-1">
          {projects.map((project) => {
            const active = location.pathname === `/projects/${project.id}`;
            return (
              <Link key={project.id} to={`/projects/${project.id}`}
                className={cls(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                  active ? "bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-200" : "text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-200"
                )}>
                <FolderKanban className="h-[18px] w-[18px] stroke-[2]" />
                <span className="truncate">{project.name}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* User Footer */}
      <div className="border-t border-gray-100 dark:border-gray-800 p-3 transition-colors">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
            {user?.name?.split(" ").map((n) => n[0]).join("").toUpperCase() || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">{user?.name}</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 truncate">{user?.role}</p>
          </div>
          <button onClick={() => { logout(); navigate("/login"); }}
            className="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" title="Sign out">
            <LogOut className="h-4 w-4 text-gray-500 dark:text-gray-400" />
          </button>
        </div>
      </div>

      <CreateTaskDialog
        isOpen={createTaskOpen}
        onClose={() => setCreateTaskOpen(false)}
        onCreate={handleCreateTask}
        projects={projects.map((p) => p.name)}
        members={members.map((m) => m.name)}
      />
    </aside>
    </>
  );
};

export default AppSidebar;
