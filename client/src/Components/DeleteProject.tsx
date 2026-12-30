import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../Context/AppContext';
import type { ApiProject } from '../api/projects';

export default function DeleteProject({project, count}: {project: ApiProject; count: number}) {
  const { deleteProject } = useAppState();
  const dialog = useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function confirm(event: React.FormEvent) {
    event.preventDefault();
    if (name !== project.name || busy) return;
    setBusy(true);
    try {
      await deleteProject(project.id);
      navigate('/', {replace:true});
    } catch {
      setError('Could not delete the project. Check your access and connection, then try again.');
      setBusy(false);
    }
  }

  return <>
    <button type="button" onClick={() => {
      setName('');
      setError('');
      dialog.current?.showModal();
    }} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950">
      <Trash2 size={16}/> Delete project
    </button>
    <dialog ref={dialog} aria-labelledby="delete-heading" onCancel={e=>{if (busy) e.preventDefault()}}
      className="m-auto w-[min(28rem,92vw)] rounded-2xl bg-white p-6 text-gray-900 shadow-xl backdrop:bg-slate-950/60 dark:bg-gray-800 dark:text-gray-100">
      <form onSubmit={confirm} className="space-y-4 text-sm">
        <h2 id="delete-heading" className="text-xl font-bold break-words">Delete {project.name}?</h2>
        <p>This permanently deletes the project for everyone, including {count} {count===1?'task':'tasks'}, subtasks, comments, activity and invitations. You can’t undo this.</p>
        <label className="block break-words">
          Type <strong>{project.name}</strong> to confirm
          <input autoComplete="off" className="tool w-full mt-2" disabled={busy} value={name}
            onChange={e=>setName(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-red-500">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" disabled={busy} className="tool" onClick={()=>dialog.current?.close()}>Cancel</button>
          <button type="submit" disabled={busy || name!==project.name}
            className="rounded-xl px-4 font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-40">
            {busy?'Deleting…':'Delete permanently'}
          </button>
        </div>
      </form>
    </dialog>
  </>;
}
