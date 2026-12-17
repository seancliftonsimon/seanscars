import { useEffect, useRef, useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { submitRsvp, type RsvpForm, type SubmitResult } from '../services/rsvpSubmit';
import { currentSharemony as show } from '../data/currentSharemony';
import './RSVP.css';

const EMPTY_FORM: RsvpForm = {
    firstName: '',
    lastName: '',
    email: '',
    rsvp: '',
    guestsComment: '',
    attendanceType: '',
    awardName: '',
};

const PENDING_MESSAGE =
    'Your RSVP hasn’t gone through yet. Please keep this page open: it will finish sending when your connection is back, or you can press Try again.';

const RSVP = () => {
    const [formData, setFormData] = useState<RsvpForm>(EMPTY_FORM);
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    // True while Firestore hasn't confirmed a write that may still land.
    // The answers stay locked so a retry can only re-send the same reply.
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const mounted = useRef(true);

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
        };
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const showResult = (result: SubmitResult) => {
        if (!mounted.current) return;
        if (result.status === 'saved') {
            setPending(false);
            setError(null);
            setSubmitted(true);
        } else if (result.status === 'failed') {
            setPending(false);
            setError(result.message);
        } else {
            setPending(true);
            setError(PENDING_MESSAGE);
            // Show success as soon as Firestore confirms the same write.
            result.settled.then(showResult);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (loading) return;
        setLoading(true);
        setError(null);
        try {
            showResult(await submitRsvp(formData));
        } finally {
            if (mounted.current) setLoading(false);
        }
    };

    return (
        <div className="rsvp-page">
            <div className="rsvp-hero">
                <div className="container">
                    <h1 className="fade-in">R.S.V.P. for the Sharemony</h1>
                </div>
            </div>

            <section className="section">
                <div className="container">
                    <div className="rsvp-content">
                        <div className="rsvp-info slide-in-left">
                            <h2>Event Details</h2>
                            <div className="info-card">
                                <h3>When</h3>
                                <p>{show.day}</p>
                                <p>{show.schedule}</p>
                            </div>

                            <div className="info-card">
                                <h3>Where</h3>
                                <p><strong>{show.venue}</strong></p>
                                <p>{show.address}</p>
                                <Link to="/info">Directions and access</Link>
                            </div>

                            <div className="info-card">
                                <h3>What to wear</h3>
                                <p>{show.dress}</p>
                            </div>
                        </div>

                        <div className="rsvp-form-container slide-in-right">
                            {submitted ? (
                                <div className="success-message" role="status">
                                    <CheckCircle size={64} />
                                    <h2>Thank You!</h2>
                                    <p>Your RSVP is in. Thanks for letting us know!</p>
                                </div>
                            ) : (
                                <form className="rsvp-form" onSubmit={handleSubmit}>
                                    {error && (
                                        <div className="error-message" role="alert" style={{ 
                                            color: '#ff6b6b', 
                                            backgroundColor: 'rgba(255, 107, 107, 0.1)', 
                                            padding: '1rem', 
                                            borderRadius: '0.5rem', 
                                            marginBottom: '1rem',
                                            border: '1px solid rgba(255, 107, 107, 0.3)'
                                        }}>
                                            {error}
                                        </div>
                                    )}
                                    <fieldset className="rsvp-fields" disabled={pending}>
                                        <div className="form-row">
                                            <div className="form-group">
                                                <label htmlFor="firstName">First Name *</label>
                                                <input
                                                    type="text"
                                                    id="firstName"
                                                    name="firstName"
                                                    value={formData.firstName}
                                                    onChange={handleChange}
                                                    required
                                                />
                                            </div>

                                            <div className="form-group">
                                                <label htmlFor="lastName">Last Name *</label>
                                                <input
                                                    type="text"
                                                    id="lastName"
                                                    name="lastName"
                                                    value={formData.lastName}
                                                    onChange={handleChange}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="email">Email *</label>
                                            <input
                                                type="email"
                                                id="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>

                                        <div className="rsvp-timing" id="rsvp-timing">
                                            <p>{show.arrival}</p>
                                            <p>{show.runsUntil}</p>
                                        </div>

                                        <div className="form-group" role="radiogroup" aria-labelledby="rsvp-answer-label" aria-describedby="rsvp-timing">
                                            <label id="rsvp-answer-label">R.S.V.P. *</label>
                                            <div className="radio-group">
                                                <label className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="rsvp"
                                                        value="enthusiastically"
                                                        checked={formData.rsvp === 'enthusiastically'}
                                                        onChange={handleChange}
                                                        required
                                                    />
                                                    <span>Enthusiastically Accept</span>
                                                </label>
                                                <label className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="rsvp"
                                                        value="tentatively"
                                                        checked={formData.rsvp === 'tentatively'}
                                                        onChange={handleChange}
                                                        required
                                                    />
                                                    <span>Tentatively Accept</span>
                                                </label>
                                                <label className="radio-label">
                                                    <input
                                                        type="radio"
                                                        name="rsvp"
                                                        value="regretfully"
                                                        checked={formData.rsvp === 'regretfully'}
                                                        onChange={handleChange}
                                                        required
                                                    />
                                                    <span>Regretfully Decline</span>
                                                </label>
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label htmlFor="guestsComment">Plus-one name or a note (optional)</label>
                                            <input
                                                type="text"
                                                id="guestsComment"
                                                name="guestsComment"
                                                value={formData.guestsComment}
                                                onChange={handleChange}
                                                placeholder="If you’re bringing someone, enter their name"
                                            />
                                        </div>

                                        {formData.rsvp && formData.rsvp !== 'regretfully' && (
                                            <div className="form-group">
                                                <label className="checkbox-label">
                                                    <input
                                                        type="checkbox"
                                                        checked={formData.attendanceType === 'present'}
                                                        onChange={(e) => setFormData((prev) => ({ ...prev, attendanceType: e.target.checked ? 'present' : 'guest' }))}
                                                    />
                                                    <span>I’d like to present an award.</span>
                                                </label>
                                                {formData.attendanceType === 'present' && (
                                                    <>
                                                        <label htmlFor="awardName">Working title (optional)</label>
                                                        <input type="text" id="awardName" name="awardName" value={formData.awardName} onChange={handleChange} />
                                                    </>
                                                )}
                                            </div>
                                        )}

                                    </fieldset>

                                    <button type="submit" className="btn btn-primary btn-submit" disabled={loading}>
                                        <span>{loading ? 'SUBMITTING...' : pending || error ? 'TRY AGAIN' : 'SUBMIT'}</span>
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default RSVP;
