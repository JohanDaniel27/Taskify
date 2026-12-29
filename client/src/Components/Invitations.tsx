import { useEffect, useState } from "react";
import { api } from "../api/client";

type Pending = { _id:string; email:string; role:string; expiresAt:string };
type Delivery = { link:string; delivery:"manual"|"queued"|"failed" };

export default function Invitations({projectId,name}:{projectId:string;name:string}) {
  const path = "/invitations/"+projectId;
  const [pending,setPending] = useState<Pending[]>([]);
  const [revision,refresh] = useState(0);
  const [delivery,setDelivery] = useState<Delivery>();
  const [copied,setCopied] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    api.get<Pending[]>(path).then(data=>{
      if (current) setPending(data);
    }).catch(()=>{if(current)setError("Could not load invitations.")});
    return ()=>{current=false};
  },[path,revision]);

  async function revoke(id:string) {
    try {
      await api.delete(path+"/"+id);
      setDelivery(undefined);
      refresh(v=>v+1);
    } catch { setError("Could not revoke the link.") }
  }

  async function send(event:React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    setError("");
    setBusy(true);
    setDelivery(undefined);
    try {
      const result = await api.post<Delivery>(path,{email:fields.get("email"),role:fields.get("role")});
      setCopied(false);
      setDelivery(result);
      refresh(v=>v+1);
      form.reset();
    } catch(e) { setError(e instanceof Error?e.message:"Could not create invitation.") }
    finally { setBusy(false) }
  }

  return <section className="rounded-2xl p-5 mb-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm">
    <h2 className="font-semibold">Invite to {name}</h2>
    <p className="opacity-75 my-2">Teammates can register after opening the invitation. Links expire in seven days.</p>
    <form onSubmit={send} className="flex gap-2 flex-wrap">
      <input aria-label="Invitation email" type="email" name="email" required className="tool flex-1 min-w-0 basis-48" placeholder="teammate@example.com"/>
      <select className="tool" aria-label="Invitation role" name="role">
        <option value="member">Member</option><option value="admin">Admin</option>
      </select>
      <button disabled={busy} className="rounded-xl px-4 py-2 font-semibold bg-indigo-600 text-white hover:bg-indigo-700">
        {busy?"Creating…":"Send invitation"}
      </button>
    </form>
    {delivery && <div className="mt-4">
      <p role="status">{delivery.delivery==="queued"?"Invitation queued for delivery.":delivery.delivery==="failed"?"Email failed. Share this link manually.":"Email is not configured. Share this link manually."}</p>
      <div className="flex gap-2 mt-2">
        <input aria-label="Invitation link" className="tool flex-1 min-w-0" readOnly value={delivery.link} onFocus={e=>e.target.select()}/>
        <button className="tool" onClick={async()=>{
          try {await navigator.clipboard.writeText(delivery.link);setCopied(true)}
          catch {setError("Select and copy the link manually.")}
        }}>{copied?"Copied":"Copy link"}</button>
      </div>
    </div>}
    {error && <p role="alert" className="text-red-500 mt-3">{error}</p>}
    {pending.length>0 && <h3 className="mt-5 text-xs uppercase tracking-wide font-semibold">Pending invitations</h3>}
    {pending.map(item=><div key={item._id} className="mt-3 flex items-center justify-between gap-2">
      <div className="min-w-0 break-words">{item.email}
        <p className="text-xs opacity-70">{item.role} · Expires {new Date(item.expiresAt).toLocaleDateString()}</p>
      </div>
      <button className="text-red-500" onClick={()=>revoke(item._id)}>Revoke</button>
    </div>)}
  </section>;
}
