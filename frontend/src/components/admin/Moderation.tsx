import { useState } from 'react';
import { Check, EyeOff, Trash2, Star } from 'lucide-react';
import { adminStories, setStoryApproved, deleteStory, adminReviews, setReviewApproved, deleteReview, storyPhoto } from '../../lib/admin';
import { errorText } from '../../lib/supabase';
import { useList, Filters, Panel, btn, when } from './ui';

const F = ['waiting', 'approved'] as const;
const Stars = ({ n }: { n: number }) => <span className="inline-flex">{Array.from({ length: n }, (_, i) => <Star key={i} className="h-3.5 w-3.5 fill-star text-star" />)}</span>;

function useActions(reload: () => void, onChange: () => void, setError: (m: string) => void) {
  return async (fn: () => Promise<void>, confirm?: string) => {
    if (confirm && !window.confirm(confirm)) return;
    try { await fn(); reload(); onChange(); } catch (e) { setError(errorText(e)); }
  };
}

export function StoriesPanel({ onChange }: { onChange: () => void }) {
  const [f, setF] = useState<(typeof F)[number]>('waiting');
  const { rows, error, setError, reload } = useList(() => adminStories(f === 'approved'), [f]);
  const act = useActions(reload, onChange, setError);
  return (
    <Panel title="Traveller stories" tools={<Filters value={f} options={F} onChange={setF} />} error={error} loading={!rows} empty={rows?.length === 0}>
      <ul className="space-y-4">
        {rows?.map((s) => (
          <li key={s.id} className="rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center gap-2"><b className="text-ink">{s.name}</b><span className="text-sm text-muted">{s.country} · {s.trip} · {when(s.created_at)}</span><Stars n={s.rating} /></div>
            <p className="mt-2 whitespace-pre-line text-ink-soft">{s.story}</p>
            {s.photos.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{s.photos.map((p) => <li key={p}><a href={storyPhoto(p)} target="_blank" rel="noreferrer"><img src={storyPhoto(p)} alt="" className="h-20 w-28 rounded-lg object-cover" /></a></li>)}</ul>}
            <div className="mt-3 flex flex-wrap gap-2">
              {!s.approved ? <button type="button" onClick={() => act(() => setStoryApproved(s.id, true))} className={btn.ok}><Check className="h-4 w-4" /> Approve and show</button>
                : <button type="button" onClick={() => act(() => setStoryApproved(s.id, false))} className={btn.plain}><EyeOff className="h-4 w-4" /> Hide</button>}
              <button type="button" onClick={() => act(() => deleteStory(s.id), 'Delete this story for good?')} className={btn.danger}><Trash2 className="h-4 w-4" /> Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function ReviewsPanel({ onChange }: { onChange: () => void }) {
  const [f, setF] = useState<(typeof F)[number]>('waiting');
  const { rows, error, setError, reload } = useList(() => adminReviews(f === 'approved'), [f]);
  const act = useActions(reload, onChange, setError);
  return (
    <Panel title="Reviews" tools={<Filters value={f} options={F} onChange={setF} />} error={error} loading={!rows} empty={rows?.length === 0}>
      <ul className="space-y-4">
        {rows?.map((r) => (
          <li key={r.id} className="rounded-xl border border-line p-4">
            <div className="flex flex-wrap items-center gap-2"><b className="text-ink">{r.name}</b><span className="text-sm text-muted">{r.country} · on {r.tour_slug ? `tour ${r.tour_slug}` : `stay ${r.stay_slug}`} · {when(r.created_at)}</span><Stars n={r.rating} /></div>
            <p className="mt-2 whitespace-pre-line text-ink-soft">{r.text}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {!r.approved ? <button type="button" onClick={() => act(() => setReviewApproved(r.id, true))} className={btn.ok}><Check className="h-4 w-4" /> Approve</button>
                : <button type="button" onClick={() => act(() => setReviewApproved(r.id, false))} className={btn.plain}><EyeOff className="h-4 w-4" /> Hide</button>}
              <button type="button" onClick={() => act(() => deleteReview(r.id), 'Delete this review for good?')} className={btn.danger}><Trash2 className="h-4 w-4" /> Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
