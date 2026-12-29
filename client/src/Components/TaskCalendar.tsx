import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { UITask } from "../Context/AppContext";

const dateKey = (date: Date) => [
  date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0"),
].join("-");

export default function TaskCalendar({ tasks, onOpen }: { tasks: UITask[]; onOpen: (task: UITask) => void }) {
  const [month, setMonth] = useState(() => new Date());
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = (new Date(year,index,1).getDay()+6)%7;
  const count = new Date(year,index+1,0).getDate();
  const today = dateKey(new Date());
  const byDay = new Map<string, UITask[]>();
  for (const task of tasks) {
    const date = task.dueDate?.slice(0,10) || "";
    if (!byDay.has(date)) byDay.set(date, []);
    byDay.get(date)!.push(task);
  }
  const item = (task: UITask) => (
    <button key={task.id} onClick={() => onOpen(task)}
      className={`block w-full text-left rounded-md px-2 py-1 text-xs break-words hover:underline ${task.status === "Done"
        ? "bg-emerald-100 text-emerald-900 line-through" : task.priority === "High"
        ? "bg-rose-100 text-rose-900" : "bg-indigo-100 text-indigo-900"}`}>
      {task.title}
    </button>
  );
  return (
    <section aria-label="Task calendar" className="mt-5">
      <div className="flex gap-3 items-center mb-3">
        <h2 className="mr-auto font-semibold text-lg" aria-live="polite">{month.toLocaleDateString(undefined,{ month:"long", year:"numeric" })}</h2>
        <button onClick={() => setMonth(new Date())} className="tool">Today</button>
        <button aria-label="Previous month" onClick={() => setMonth(new Date(year,index-1,1))}><ChevronLeft size={18}/></button>
        <button aria-label="Next month" onClick={() => setMonth(new Date(year,index+1,1))}><ChevronRight size={18}/></button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-7 min-w-[660px] gap-px bg-gray-200 dark:bg-gray-700">
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(day => <div key={day} className="text-center py-2 text-xs font-semibold bg-gray-100 dark:bg-gray-800">{day}</div>)}
          {Array.from({length: Math.ceil((offset+count)/7)*7},(_,i) => {
            const day = i-offset+1;
            if (day<1 || day>count) return <div key={i} className="bg-gray-50 dark:bg-gray-900"/>;
            const key = dateKey(new Date(year,index,day));
            return <div key={i} className="bg-white dark:bg-gray-800 p-2 space-y-1 min-h-24">
              <time dateTime={key} className={`inline-grid place-items-center w-6 h-6 text-xs rounded-full ${today===key?"bg-indigo-600 text-white":""}`}>{day}</time>
              {byDay.get(key)?.map(item)}
            </div>;
          })}
        </div>
      </div>
      {byDay.has("") && <details className="mt-4">
        <summary className="cursor-pointer font-semibold">No due date ({byDay.get("")?.length})</summary>
        <div className="grid gap-2 mt-3 sm:grid-cols-3">{byDay.get("")?.map(item)}</div>
      </details>}
    </section>
  );
}
