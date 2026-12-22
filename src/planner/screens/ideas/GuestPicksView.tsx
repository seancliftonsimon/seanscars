import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import { EmptyState, Skeleton } from '../../components/ui/Basics';
import { filmTitle, tallyFilms, type GuestPick, type TallySort } from '../../logic/guestPicks';

const titles = (ids: string[]) => ids.map(filmTitle).join(', ') || 'None';

/** What guests have seen and want to see: totals by film, then each guest's list. */
export default function GuestPicksView({ picks, loading, failed }: { picks: GuestPick[]; loading: boolean; failed: boolean }) {
  const [sort, setSort] = useState<TallySort>('seen');
  const [q, setQ] = useState('');
  const films = useMemo(() => tallyFilms(picks, sort), [picks, sort]);
  if (failed) return <p role="status" className="pl-muted">Couldn’t load guests’ picks. If this keeps happening, check that the latest Firestore rules are published.</p>;
  if (loading) return <Skeleton rows={6} label="Loading guests’ picks" />;
  if (!picks.length) return <EmptyState icon={Users} title="No picks yet">When a guest gets their card on the Watchlist page, their name, email and picks land here.</EmptyState>;
  const needle = q.trim().toLowerCase();
  const visible = films.filter((f) => f.title.toLowerCase().includes(needle));

  return (
    <div className="pl-stack">
      <div className="pl-toolbar pl-film-tools">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a film…" aria-label="Find a film" />
        <label>Sort by <select value={sort} onChange={(e) => setSort(e.target.value as TallySort)}>
          <option value="seen">Most seen</option>
          <option value="want">Most wanted</option>
          <option value="title">Title</option>
        </select></label>
      </div>
      <div className="pl-table-wrap">
        <table className="pl-table pl-picks">
          <thead><tr><th scope="col">Film</th><th scope="col">Seen</th><th scope="col">Want to see</th></tr></thead>
          <tbody>
            {visible.map((f) => (
              <tr key={f.id}>
                <th scope="row">{f.title}<span className="pl-small pl-faint">{f.genre}</span></th>
                {[f.seen, f.want].map((names, i) => (
                  <td key={i}>{names.length > 0 && <>
                    <meter min={0} max={picks.length} value={names.length} aria-hidden="true" /> <b>{names.length}</b>
                    <span className="pl-small pl-faint">{names.join(', ')}</span>
                  </>}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {visible.length === 0 && <p className="pl-muted">No films match.</p>}
      <h2>Guests</h2>
      <ul className="pl-list" aria-label="Guests who sent picks">
        {picks.map((p) => (
          <li key={p.id}>
            <div className="pl-list-row">
              <div className="pl-list-main">
                <span className="pl-list-title">{p.name}</span>
                <span className="pl-list-meta">
                  {p.email ? <a href={`mailto:${encodeURIComponent(p.email)}`}>{p.email}</a> : 'No email'}
                  <span>{p.seen.length} seen, {p.want.length} to see</span>
                  {p.updated > 0 && <span>{new Date(p.updated).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>}
                </span>
                <details className="pl-details">
                  <summary>Their films</summary>
                  <p className="pl-small"><b>Seen:</b> {titles(p.seen)}</p>
                  <p className="pl-small"><b>Want to see:</b> {titles(p.want)}</p>
                </details>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
