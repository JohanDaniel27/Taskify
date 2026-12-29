import { useState } from "react";
import { MailOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../Context/AuthContext";
import { api } from "../api/client";
import Login from "./Login";

export default function Invite() {
  const {user,logout,isLoading} = useAuth();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const token = window.location.hash.slice(1);
  async function accept() {
    setBusy(true);
    try {
      const result = await api.post<{projectId:string}>("/invitations/accept",{token});
      window.location.replace("/projects/"+result.projectId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not join project.");
      setBusy(false);
    }
  }
  if (isLoading) return <p className="p-8">Loading invitation…</p>;
  if (!user) return <Login invitation/>;
  return <main className="grid place-items-center min-h-screen bg-indigo-50 dark:bg-gray-950 p-4">
    <div className="w-full max-w-md rounded-2xl bg-white dark:bg-gray-800 p-8 shadow-lg space-y-5">
      <MailOpen className="text-indigo-500" size={32}/>
      <h1 className="text-2xl font-bold">Project invitation</h1>
      <p className="break-words">Join with <strong>{user.email}</strong>?</p>
      {error && <p role="alert" className="text-red-500">{error}</p>}
      <button className="w-full rounded-xl bg-indigo-600 text-white py-3 font-semibold" disabled={busy} onClick={accept}>
        {busy?"Joining…":"Accept invitation"}
      </button>
      <div className="flex justify-between text-sm">
        <button onClick={()=>{setError("");logout()}}>Switch account</button>
        <Link to="/">Back to workspace</Link>
      </div>
    </div>
  </main>;
}
