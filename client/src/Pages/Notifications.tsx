import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCheck, Inbox, MessageSquare, Pencil } from "lucide-react";
import AppSidebar from "../Components/AppSideBar";
import type { Activity } from "../Components/TaskActivity";
import { api } from "../api/client";
import { useAuth } from "../Context/AuthContext";
import { getSocket } from "../hooks/useSocket";

type Entry = Activity & { projectId:string; read:boolean };
type Feed = {items:Entry[]; unread:number; more:boolean};

export default function Notifications() {
  const { token, user } = useAuth();
  const [feed,setFeed] = useState<Feed>();
  const [error,setError] = useState("");
  const [cursors,setCursors] = useState<string[]>([]);
  const [revision,refresh] = useState(0);
  const [onlyUnread,setOnlyUnread] = useState(false);
  const cursor = cursors.at(-1);
  useEffect(() => {
    if (!token) return;
    const socket = getSocket(token);
    const update = (entry:Activity) => {
      if (entry.actorId !== user?.id) refresh(v=>v+1);
    };
    socket.on("task:activity",update);
    return () => { socket.off("task:activity",update) };
  },[token,user?.id]);

  useEffect(() => {
    let active = true;
    setError("");
    const params = new URLSearchParams();
    if (cursor) params.set("before",cursor);
    if (onlyUnread) params.set("unread","true");
    api.get<Feed>("/notifications?"+params).then(data => {
      if (active) setFeed(data);
    }).catch(()=>{if(active) setError("Could not load your notifications.")});
    return () => {active=false};
  },[revision,cursor,onlyUnread]);

  async function mark(id?:string) {
    try {
      await api.put("/notifications/read",id ? {id} : {all:true});
      if (!id) setCursors([]);
      refresh(v=>v+1);
    } catch { setError("Could not mark as read.") }
  }

  return <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900">
    <AppSidebar/>
    <main className="flex-1 min-w-0 p-6">
      <div className="max-w-3xl mx-auto">
        <header className="flex flex-wrap gap-4 items-center justify-between mb-6">
          <div><h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
            <p className="text-sm mt-1 text-gray-500 dark:text-gray-400">{feed ? feed.unread+" unread" : "Team activity"}</p></div>
          <button className="tool flex gap-2 items-center text-sm disabled:opacity-40" disabled={!feed?.unread} onClick={()=>mark()}>
            <CheckCheck size={16}/>Mark all as read
          </button>
        </header>
        <div className="flex gap-2 mb-4 text-sm">
          {["All","Unread"].map((label,i)=><button key={label} className="view" aria-pressed={onlyUnread===!!i}
            onClick={()=>{setOnlyUnread(!!i);setCursors([])}}>{label}</button>)}
        </div>
        {error ? <p role="alert">{error} <button className="underline" onClick={()=>refresh(v=>v+1)}>Retry</button></p> :
          !feed ? <p>Loading notifications…</p> : <>
            <ul className="rounded-2xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 divide-y divide-gray-100 dark:divide-gray-700">
              {!feed.items.length && <li className="py-16 text-center"><Inbox className="mx-auto mb-3 text-indigo-500"/>No {onlyUnread?"unread ":""}notifications</li>}
              {feed.items.map(item=>{
                const Icon=item.kind==="comment"?MessageSquare:Pencil;
                return <li key={item._id} className="flex items-start gap-3 p-5 text-sm">
                  <Icon size={18} className={item.read?"text-gray-400":"text-indigo-500"}/>
                  <div className="flex-1 min-w-0 break-words">
                    <Link className="font-semibold hover:underline" to={"/projects/"+item.projectId} onClick={()=>mark(item._id)}>{item.title}</Link>
                    <p className="my-1">{item.actor} · {item.text}</p>
                    <time className="text-xs text-gray-500 dark:text-gray-400">{new Date(item.createdAt).toLocaleString()}</time>
                  </div>
                  {!item.read && <button className="text-xs text-indigo-600 dark:text-indigo-300" onClick={()=>mark(item._id)}>Mark read</button>}
                </li>;
              })}
            </ul>
            <div className="mt-4 flex justify-between text-sm">
              {!!cursor && <button onClick={()=>setCursors(cursors.slice(0,-1))}>Newer</button>}
              {feed.more && <button className="ml-auto" onClick={()=>setCursors([...cursors,feed.items[feed.items.length-1]._id])}>Older</button>}
            </div>
          </>}
      </div>
    </main>
  </div>;
}
