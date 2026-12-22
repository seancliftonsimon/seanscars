import { useState, type FormEvent } from 'react';
import { NAME_LIMIT } from './watchlist';

interface Props {
  name: string;
  email: string;
  /** Resolves false if the picks couldn't be sent. */
  onSend: (name: string, email: string) => Promise<boolean>;
  onSkip: () => void;
}

/** Name and optional email, asked before the card. A failed send never keeps the card from a guest. */
export default function WatchlistSendForm({ name: savedName, email: savedEmail, onSend, onSkip }: Props) {
  const [name, setName] = useState(savedName);
  const [email, setEmail] = useState(savedEmail);
  const [state, setState] = useState<'ready' | 'sending' | 'failed'>('ready');

  async function send(event: FormEvent) {
    event.preventDefault();
    if (state === 'sending' || !name.trim()) return;
    setState('sending');
    if (!await onSend(name.trim(), email.trim())) setState('failed');
  }

  return <form className="send-form" onSubmit={send}>
    <label className="card-name">
      <span>Name</span>
      <input type="text" name="name" required pattern=".*\S.*" title="Enter your name" maxLength={NAME_LIMIT} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
    </label>
    <label className="card-name">
      <span>Email <small>(optional)</small></span>
      <input type="email" name="email" maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
    </label>
    <p className="send-note">We’ll save your name, email and picks to help plan the show.</p>
    {state === 'failed' && <p className="send-error" role="alert">We couldn’t save your picks. Try again, or get your card without sending them.</p>}
    <div className="card-actions">
      <button className="solid" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Saving…' : state === 'failed' ? 'Try again' : 'Get your card'}</button>
      {state === 'failed' && <button className="text-button" type="button" onClick={onSkip}>Get my card anyway</button>}
    </div>
  </form>;
}
