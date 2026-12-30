import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../Context/AuthContext";
import { getSocket } from "../hooks/useSocket";

export type Activity = {
  _id: string; taskId: string; projectId?: string; actorId: string; actor: string; kind: "change" | "comment";
  text: string; createdAt: string; title?: string;
};

export default function TaskActivity({ taskId }: {taskId: string}) {
  const { token } = useAuth();
  const [entries, setEntries] = useState<Activity[]>([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const path = "/tasks/" + taskId + "/activity";
  function receive(entry: Activity) {
    setEntries(prev => [entry,...prev.filter(e => e._id !== entry._id)].slice(0,50));
  }
  useEffect(() => {
    if (!token) return;
    let live = true;
    const socket = getSocket(token);
    const handle = (entry: Activity) => { if (entry.taskId === taskId) receive(entry) };
    socket.on("task:activity",handle);
    api.get<Activity[]>(path).then(history => {
      if (live) setEntries(prev => [...prev,...history.filter(e => !prev.some(p => p._id===e._id))].slice(0,50));
    }).catch(() => { if (live) setError("Activity could not be loaded.") });
    return () => { live = false; socket.off("task:activity",handle) };
  },[path,taskId,token]);

  async function post() {
    if (!message.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      receive(await api.post<Activity>(path,{text:message.trim()}));
      setMessage("");
    } catch { setError("Comment could not be posted. Try again.") }
    finally { setBusy(false) }
  }

  return <section className="mt-5 border-t border-gray-200 dark:border-gray-700 pt-4 text-sm text-gray-800 dark:text-gray-100">
    <h3 className="font-semibold">Recent activity</h3>
    <div className="mt-2 flex gap-2 items-center">
      <textarea aria-label="Comment" placeholder="Write a comment" maxLength={2000} disabled={busy}
        className="tool flex-1 min-w-0 py-2" value={message} onChange={e=>setMessage(e.target.value)}/>
      <button className="tool disabled:opacity-50" disabled={!message.trim() || busy} type="button" onClick={post}>Post</button>
    </div>
    {error && <p role="alert">{error}</p>}
    <ol className="max-h-44 overflow-y-auto">
      {entries.map(e => <li key={e._id} className="mt-3 break-words">
        <strong>{e.actor}</strong> <time className="text-xs opacity-70">{new Date(e.createdAt).toLocaleString()}</time>
        <p className={e.kind==="comment"?"whitespace-pre-wrap":"text-xs opacity-75"}>{e.text}</p>
      </li>)}
    </ol>
  </section>;
}
