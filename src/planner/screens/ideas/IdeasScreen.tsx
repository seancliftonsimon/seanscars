import { useMemo, useState, type FormEvent } from 'react';
import { doc } from 'firebase/firestore';
import { db } from '../../../services/firebase';
import { useDoc } from '../../hooks/useDoc';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Eye, Film as FilmIcon, Lightbulb, Plus, Trash2, Trophy, Vote, Wand2 } from 'lucide-react';
import { createRecord, deleteRecord, seasonCol, seasonSubDoc, updateRecord, watchlistsCol } from '../../firestore';
import { useCollection } from '../../hooks/useCollection';
import { plural } from '../../logic/dates';
import { readGuestPicks } from '../../logic/guestPicks';
import { usePlanner } from '../../hooks/plannerContext';
import { useSafeWrite, useUndoableUpdate } from '../../hooks/useUndoable';
import { useToast } from '../../components/ui/toastContext';
import { errorMessage } from '../../errors';
import { Chip } from '../../components/ui/Chip';
import { EmptyState, PageHeader, Skeleton } from '../../components/ui/Basics';
import { InlineText } from '../../components/ui/InlineText';
import { ViewTabs } from '../../components/ui/ViewTabs';
import { IDEA_TAG_LABEL, IDEA_TAGS, REACTION_LABEL, REACTIONS } from '../../logic/labels';
import { nextOrder } from '../../logic/records';
import { defaultSteps } from '../../logic/steps';
import { useScrollTo } from '../prep/useScrollTo';
import { compareFilms, mergeFilmDiary, parseFilmDiary, type FilmSort, type PoolFilm } from '../../logic/filmDiary';
import type { Film, Idea, IdeaTag, PieceKind, WithId } from '../../types';
import GuestPicksView from './GuestPicksView';
import '../prep/prep.css';
import './ideas.css';

type View = 'ideas' | 'films' | 'guests';

function IdeasView({ highlight }: { highlight: string | null }) {
  const { season, data } = usePlanner();
  const write = useSafeWrite();
  const toast = useToast();
  const update = useUndoableUpdate();
  const [tag, setTag] = useState<IdeaTag>('song');
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  if (!season) return null;
  const sid = season.id;
  const created = (i: WithId<Idea>) => i.createdAt?.toMillis?.() ?? 0;
  const fresh = data.ideas.filter((i) => !i.promotedTo).sort((a, b) => created(b) - created(a));
  const promoted = data.ideas.filter((i) => i.promotedTo);

  async function add(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    let id = '';
    const ok = await write(async () => {
      id = await createRecord(seasonCol(sid, 'ideas'), { text: t, tag, ...(link.trim() ? { link: link.trim() } : {}) });
    });
    if (ok) {
      setText('');
      setLink('');
      toast({ message: 'Idea saved', undo: () => deleteRecord(seasonSubDoc(sid, 'ideas', id)) });
    }
  }

  async function promote(idea: WithId<Idea>, to: 'award' | 'piece') {
    setBusy(idea.id);
    try {
      let id: string;
      if (to === 'award') {
        id = await createRecord(seasonCol(sid, 'awards'), {
          order: nextOrder(data.awards), name: idea.text.trim().slice(0, 80), stage: 'idea', returning: false, contenders: [], notes: `From idea: ${idea.text}`,
        });
      } else {
        const kind: PieceKind = idea.tag === 'song' ? 'song' : idea.tag === 'bit' ? 'slides-bit' : 'other';
        id = await createRecord(seasonCol(sid, 'pieces'), {
          title: idea.text.trim().slice(0, 80), kind, ownerPersonIds: [], order: nextOrder(data.pieces), steps: defaultSteps(kind),
          links: idea.link ? [{ label: 'Idea link', url: idea.link }] : [], notes: `From idea: ${idea.text}`,
        });
      }
      await updateRecord(seasonSubDoc(sid, 'ideas', idea.id), { promotedTo: { kind: to, id } });
      toast({
        message: to === 'award' ? 'Now an award (stage: idea)' : 'Now a piece in your queue',
        undo: async () => {
          await updateRecord(seasonSubDoc(sid, 'ideas', idea.id), { promotedTo: undefined });
          await deleteRecord(seasonSubDoc(sid, to === 'award' ? 'awards' : 'pieces', id));
        },
      });
    } catch (err) {
      toast({ message: `Couldn’t promote: ${errorMessage(err)}`, tone: 'danger' });
    }
    setBusy(null);
  }

  const promotedHref = (p: NonNullable<Idea['promotedTo']>) => (p.kind === 'award' ? `/plan/make?view=awards&award=${p.id}` : `/plan/make?piece=${p.id}`);

  return (
    <div className="pl-stack">
      <form className="pl-card pl-capture" onSubmit={add}>
        <span className="pl-seg-ctl" role="group" aria-label="Kind of idea">
          {IDEA_TAGS.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(t)}>{IDEA_TAG_LABEL[t]}</button>
          ))}
        </span>
        <div className="pl-toolbar">
          <input className="pl-grow" value={text} onChange={(e) => setText(e.target.value)} placeholder="Capture an idea…" aria-label="Idea" />
          <input type="url" className="pl-input-sm" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (optional)" aria-label="Link" />
          <button type="submit" className="pl-btn pl-btn-primary" disabled={!text.trim()}><Plus size={16} aria-hidden /> Save</button>
        </div>
        <p className="pl-small pl-faint">Tip: press C anywhere to capture without leaving the page.</p>
      </form>
      {fresh.length === 0 ? (
        <EmptyState icon={Lightbulb} title="Inbox zero" compact>New ideas land here until you turn them into an award or a piece.</EmptyState>
      ) : (
        <ul className="pl-list" aria-label="Ideas">
          {fresh.map((idea) => {
            const toAward = idea.tag === 'award';
            return (
              <li key={idea.id} id={`idea-${idea.id}`} className={highlight === idea.id ? 'is-highlight' : undefined}>
                <div className="pl-list-row">
                  <Chip tone="accent">{IDEA_TAG_LABEL[idea.tag]}</Chip>
                  <div className="pl-list-main">
                    <span className="pl-list-title">
                      <InlineText value={idea.text} label="Idea" allowEmpty={false} onSave={(t) => void update(seasonSubDoc(sid, 'ideas', idea.id), idea, { text: t }, 'Idea updated')} />
                    </span>
                    {idea.link && <a className="pl-small" href={idea.link} target="_blank" rel="noreferrer">{idea.link}</a>}
                  </div>
                  <div className="pl-list-actions">
                    <button type="button" className="pl-btn pl-btn-sm" disabled={busy === idea.id} onClick={() => void promote(idea, toAward ? 'award' : 'piece')}>
                      {toAward ? <Trophy size={14} aria-hidden /> : <Wand2 size={14} aria-hidden />} {toAward ? 'Make it an award' : 'Make it a piece'}
                    </button>
                    <button type="button" className="pl-btn pl-btn-sm pl-btn-quiet" disabled={busy === idea.id} onClick={() => void promote(idea, toAward ? 'piece' : 'award')}>
                      {toAward ? 'or a piece' : 'or an award'}
                    </button>
                    <button type="button" className="pl-icon-btn" aria-label="Delete idea" onClick={() => {
                      void write(() => deleteRecord(seasonSubDoc(sid, 'ideas', idea.id)), 'Idea deleted', () => createRecord(seasonSubDoc(sid, 'ideas', idea.id), { text: idea.text, tag: idea.tag, ...(idea.link ? { link: idea.link } : {}) }));
                    }}>
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {promoted.length > 0 && (
        <details className="pl-details" open={promoted.some((i) => i.id === highlight)}>
          <summary>Already used ({promoted.length})</summary>
          <ul className="pl-list">
            {promoted.map((idea) => (
              <li key={idea.id} id={`idea-${idea.id}`}>
                <div className="pl-list-row is-dim">
                  <Chip tone="faint">{IDEA_TAG_LABEL[idea.tag]}</Chip>
                  <span className="pl-list-main">{idea.text}</span>
                  <Link to={promotedHref(idea.promotedTo!)} className="pl-small">
                    {idea.promotedTo!.kind === 'award' ? 'Award' : 'Piece'} <ArrowRight size={12} aria-hidden />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

type FilmFilter = 'all' | 'unseen' | 'liked' | 'ballot' | 'used';

function FilmsView({ highlight, films }: { highlight: string | null; films: PoolFilm[] }) {
  const { season, data } = usePlanner();
  const update = useUndoableUpdate();
  const write = useSafeWrite();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<FilmFilter>('all');
  const [sort, setSort] = useState<FilmSort>('title');
  const usedIn = useMemo(() => {
    const map = new Map<string, { id: string; name: string }[]>();
    for (const a of data.awards) {
      for (const c of a.contenders ?? []) {
        if (!c.filmId) continue;
        const list = map.get(c.filmId) ?? [];
        if (!list.some((x) => x.id === a.id)) list.push({ id: a.id, name: a.name });
        map.set(c.filmId, list);
      }
    }
    return map;
  }, [data.awards]);
  if (!season) return null;
  const sid = season.id;
  const tests: Record<FilmFilter, (f: WithId<Film>) => boolean> = {
    all: () => true,
    unseen: (f) => !f.seen,
    liked: (f) => f.reaction === 'loved' || f.reaction === 'liked',
    ballot: (f) => f.onBallot,
    used: (f) => usedIn.has(f.id),
  };
  const labels: Record<FilmFilter, string> = { all: 'All', unseen: 'Not seen yet', liked: 'Loved or liked', ballot: 'On the ballot', used: 'Used in awards' };
  const needle = q.trim().toLowerCase();
  const visible = films.filter((f) => tests[filter](f) && (!needle || f.title.toLowerCase().includes(needle))).sort((a, b) => compareFilms(a, b, sort));
  const exact = films.some((f) => f.title.trim().toLowerCase() === needle);
  const patch = (f: WithId<Film>, fields: Partial<Film>, msg: string) => void update(seasonSubDoc(sid, 'films', f.id), f, fields, `${f.title}: ${msg}`);

  async function addFilm(e: FormEvent) {
    e.preventDefault();
    const title = q.trim();
    if (!title || exact) return;
    if (await write(() => createRecord(seasonCol(sid, 'films'), { title, seen: false, eligible: true, onBallot: false }), `Added ${title}`)) setQ('');
  }

  return (
    <div className="pl-stack">
      <form className="pl-toolbar" onSubmit={addFilm}>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find or add a film…" aria-label="Find or add a film" />
        {needle && !exact && <button type="submit" className="pl-btn pl-btn-primary"><Plus size={16} aria-hidden /> Add “{q.trim()}”</button>}
      </form>
      <div className="pl-toolbar pl-film-tools">
        <label>Sort by <select value={sort} onChange={(e) => setSort(e.target.value as FilmSort)}>
          <option value="title">Title</option>
          <option value="rating">Star rating (highest first)</option>
          <option value="watched">When seen (newest first)</option>
        </select></label>
      </div>
      <div className="pl-filters" role="group" aria-label="Show">
        {(Object.keys(labels) as FilmFilter[]).map((k) => (
          <button key={k} type="button" className="pl-filter" aria-pressed={filter === k} onClick={() => setFilter(k)}>
            {labels[k]} <span className="pl-count">{films.filter(tests[k]).length}</span>
          </button>
        ))}
      </div>
      {films.length === 0 ? (
        <EmptyState icon={FilmIcon} title="The film pool is empty">Add films as you watch them, or import a list from the Import page.</EmptyState>
      ) : visible.length === 0 ? (
        <p className="pl-muted">No films match.</p>
      ) : (
        <ul className="pl-list" aria-label="Films">
          {visible.map((f) => {
            const uses = usedIn.get(f.id) ?? [];
            return (
              <li key={f.id} id={`film-${f.id}`} className={highlight === f.id ? 'is-highlight' : undefined}>
                <div className="pl-list-row pl-film-row">
                  <div className="pl-list-main">
                    <span className="pl-list-title">
                      {f.local ? f.title : <InlineText value={f.title} label="Title" allowEmpty={false} onSave={(t) => patch(f, { title: t }, 'renamed')} />}
                    </span>
                    <span className="pl-list-meta">
                      {uses.map((u) => <Link key={u.id} to={`/plan/make?view=awards&award=${u.id}`}><Trophy size={12} aria-hidden /> {u.name}</Link>)}
                      {!f.local && <InlineText value={f.ideas ?? ''} label="Ideas for this film" placeholder="Add an idea for it" onSave={(t) => patch(f, { ideas: t || undefined }, 'ideas saved')} />}
                    </span>
                    {f.diary && <div className="pl-film-diary">
                      <div className="pl-list-meta">
                        {f.diary.rating !== undefined && <Chip tone="accent">★ {f.diary.rating.toFixed(1)} / 5</Chip>}
                        {f.diary.watched && <time dateTime={f.diary.watched}>Seen {new Date(f.diary.watched + 'T12:00:00').toLocaleDateString(undefined, { dateStyle: 'medium' })}</time>}
                      </div>
                      {f.diary.reviews.length > 0 && <details className="pl-details">
                        <summary>{f.diary.reviews.length === 1 ? 'Review' : `Reviews (${f.diary.reviews.length})`}</summary>
                        {f.diary.reviews.map((review, i) => <p key={i} className="pl-film-review">{review}</p>)}
                      </details>}
                    </div>}
                  </div>
                  {f.local ? <div className="pl-list-actions"><button type="button" className="pl-btn pl-btn-sm" title="Copy this title to the shared film pool" onClick={() =>
                    void write(() => createRecord(seasonCol(sid, 'films'), { title: f.title, seen: false, eligible: true, onBallot: false }), `Added ${f.title} to the shared pool`)
                  }>Add title to shared pool</button></div> : <div className="pl-list-actions">
                    <button type="button" className="pl-toggle" aria-pressed={f.seen} disabled={!!f.diary} onClick={() => patch(f, { seen: !f.seen }, f.seen ? 'not seen' : 'seen')}>
                      <Eye size={12} aria-hidden /> Seen
                    </button>
                    <span className="pl-seg-ctl" role="group" aria-label={`Reaction to ${f.title}`}>
                      {REACTIONS.map((r) => (
                        <button key={r} type="button" aria-pressed={f.reaction === r} onClick={() => patch(f, { reaction: f.reaction === r ? undefined : r, seen: true }, REACTION_LABEL[r])}>
                          {REACTION_LABEL[r]}
                        </button>
                      ))}
                    </span>
                    <button type="button" className="pl-toggle" aria-pressed={f.eligible} onClick={() => patch(f, { eligible: !f.eligible }, f.eligible ? 'not eligible' : 'eligible')}>
                      <Check size={12} aria-hidden /> Eligible
                    </button>
                    <button type="button" className="pl-toggle" aria-pressed={f.onBallot} onClick={() => patch(f, { onBallot: !f.onBallot }, f.onBallot ? 'off the ballot' : 'on the ballot')}>
                      <Vote size={12} aria-hidden /> Ballot
                    </button>
                  </div>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Ideas inbox, the film pool and guests' picks. `?view=films`, `?view=guests`, `?idea=`, `?film=`. */
export default function IdeasScreen() {
  const { season, data } = usePlanner();
  const [params] = useSearchParams();
  const ideaId = params.get('idea');
  const filmId = params.get('film');
  const view: View = params.get('view') === 'films' || filmId ? 'films' : params.get('view') === 'guests' ? 'guests' : 'ideas';
  useScrollTo(ideaId ? `idea-${ideaId}` : filmId ? `film-${filmId}` : null, !data.loading);

  if (!season) {
    return <EmptyState icon={Lightbulb} title="No season yet" action={<Link to="/plan/season" className="pl-btn pl-btn-primary">Create a season</Link>}>Ideas and films belong to a season.</EmptyState>;
  }
  if (data.loading) return <div className="pl-page"><Skeleton rows={2} label="Loading" /><Skeleton rows={6} /></div>;
  return <LoadedIdeasScreen key={season.id} sid={season.id} view={view} ideaId={ideaId} filmId={filmId} />;
}

function LoadedIdeasScreen({ sid, view, ideaId, filmId }: { sid: string; view: View; ideaId: string | null; filmId: string | null }) {
  const { data } = usePlanner();
  const { data: imported, error } = useDoc(view === 'films' ? doc(db, 'seasons', sid, 'filmImports', 'letterboxd') : null);
  const payload: unknown = imported?.payload;
  const diary = useMemo(() => {
    try { return typeof payload === 'string' ? parseFilmDiary(payload) : []; }
    catch { return []; }
  }, [payload]);
  const films = useMemo(() => mergeFilmDiary(data.films, diary, Number(sid) - 1), [data.films, diary, sid]);
  const lists = useCollection(watchlistsCol());
  const picks = useMemo(() => readGuestPicks(lists.data, sid), [lists.data, sid]);
  const fresh = data.ideas.filter((i) => !i.promotedTo).length;
  const seen = films.filter((f) => f.seen).length;

  return (
    <div className="pl-page">
      <PageHeader
        title="Ideas"
        answer={view === 'guests' ? (picks.length ? `${plural(picks.length, 'guest')} sent their picks.` : 'What guests have seen and want to see.') : view === 'ideas' ? (fresh ? `${fresh} ideas waiting to become something.` : 'Inbox zero.') : `${films.length} films in the pool, ${seen} seen, ${data.films.filter((f) => f.onBallot).length} on the ballot.`}
      />
      <ViewTabs<View>
        label="Ideas views"
        current={view}
        defaultView="ideas"
        views={[
          { id: 'ideas', label: 'Ideas inbox', count: fresh },
          { id: 'films', label: 'Film pool', count: films.length },
          { id: 'guests', label: 'Guest picks', count: picks.length },
        ]}
      />
      {view === 'guests' ? <GuestPicksView picks={picks} loading={lists.loading} failed={lists.error !== null} /> : view === 'ideas' ? <IdeasView highlight={ideaId} /> : <>{error && <p role="status" className="pl-muted">Couldn’t load Letterboxd ratings and reviews.</p>}<FilmsView highlight={filmId} films={films} /></>}
    </div>
  );
}
