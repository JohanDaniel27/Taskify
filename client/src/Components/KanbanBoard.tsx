import {
  DndContext, DragOverlay, MouseSensor, TouchSensor, pointerWithin,
  useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { useRef, useState } from "react";
import TaskCard from "./TaskCard";
import { type UITask } from "../Context/AppContext";

export type Status = "Backlog" | "Todo" | "In Progress" | "In Review" | "Done";

interface KanbanBoardProps {
  tasks: UITask[];
  onMoveTask: (taskId: string, newStatus: string) => Promise<void>;
  onTaskClick?: (task: UITask) => void;
}

const STATUSES: Status[] = ["Backlog", "Todo", "In Progress", "In Review", "Done"];

const STATUS_COLORS: Record<Status, string> = {
  Backlog:     "bg-gray-400",
  Todo:        "bg-blue-400",
  "In Progress": "bg-yellow-400",
  "In Review": "bg-purple-400",
  Done:        "bg-green-400",
};

const KanbanBoard = ({ tasks, onMoveTask, onTaskClick }: KanbanBoardProps) => {
  const [activeTask, setActiveTask] = useState<UITask | null>(null);
  const [pending, setPending] = useState<Record<string, Status>>({});
  const [error, setError] = useState("");
  const released = useRef<string | null | undefined>(undefined);
  function releaseAt(x:number, y:number) {
    released.current = document.elementFromPoint(x,y)?.closest<HTMLElement>("[data-column]")?.dataset.column ?? null;
  }
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  async function drop({ active, over }: DragEndEvent) {
    setActiveTask(null);
    const task = tasks.find(t => t.id === active.id);
    // The final pointer movement can land between React frames.
    const target = released.current === undefined ? over?.id : released.current;
    const destination = STATUSES.find(status => status === target);
    if (!task || !destination || task.status === destination || pending[task.id]) return;
    setPending(prev => ({ ...prev, [task.id]: destination }));
    try {
      await onMoveTask(task.id, destination);
    } catch {
      setError(`Couldn't save the move for ?${task.title}?. Please try again.`);
    } finally {
      setPending(prev => {
        const next = { ...prev };
        delete next[task.id];
        return next;
      });
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={({ active }) => {
        released.current = undefined;
        setError("");
        setActiveTask(tasks.find(t => t.id === active.id) ?? null);
      }}
      onDragCancel={() => setActiveTask(null)}
      onDragEnd={drop}
    >
      {error && <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      <div onMouseUpCapture={e => releaseAt(e.clientX,e.clientY)}
        onTouchEndCapture={e => {
          const touch = e.changedTouches[0];
          if (touch) releaseAt(touch.clientX,touch.clientY);
        }}
        className="grid grid-cols-[repeat(5,minmax(205px,1fr))] gap-3 overflow-x-auto pb-4 mt-5">
        {STATUSES.map(status => {
          const cards = tasks.filter(t => (pending[t.id] ?? t.status) === status);
          return (
            <Column key={status} status={status} dotColor={STATUS_COLORS[status]} taskCount={cards.length}>
              <div className="flex flex-col gap-3">
                {cards.map(task => (
                  <DraggableTask key={task.id} task={task} saving={!!pending[task.id]} onClick={onTaskClick} />
                ))}
              </div>
            </Column>
          );
        })}
      </div>
      <DragOverlay dropAnimation={null} className="pointer-events-none">
        {activeTask && <div className="rotate-2 shadow-xl"><TaskCard task={activeTask} /></div>}
      </DragOverlay>
    </DndContext>
  );
};

const Column = ({
  status,
  dotColor,
  taskCount,
  children,
}: {
  status: Status;
  dotColor: string;
  taskCount: number;
  children: React.ReactNode;
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      data-column={status}
      className={`flex flex-col rounded-xl p-3 min-h-[500px] ${isOver
        ? "bg-indigo-50 dark:bg-indigo-950 ring-2 ring-inset ring-indigo-400"
        : "bg-gray-100 dark:bg-gray-800/50"}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${dotColor}`} />
        <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-400">
          {status}
        </h3>
        <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700 text-xs font-semibold text-gray-600 dark:text-gray-300">
          {taskCount}
        </span>
      </div>
      {children}
    </div>
  );
};

function DraggableTask({ task, saving, onClick }: {
  task: UITask;
  saving: boolean;
  onClick?: (task: UITask) => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id, disabled: saving,
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      aria-busy={saving}
      aria-label={task.title}
      className={`select-none ${isDragging ? "opacity-30" : saving ? "opacity-60 pointer-events-none" : ""}`}
      onKeyDown={event => {
        if (!saving && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          onClick?.(task);
        }
      }}
    >
      <TaskCard task={task} onClick={() => onClick?.(task)} />
    </div>
  );
}

export default KanbanBoard;
