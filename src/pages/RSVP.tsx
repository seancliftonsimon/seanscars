import { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { currentSharemony as show } from '../data/currentSharemony';
import './RSVP.css';

const RSVP = () => {
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        email: '',
        rsvp: '',
        guestsComment: '',
        attendanceType: '',
        awardName: ''
    });

    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const target = e.target;
        const value = target.type === 'checkbox' ? (target as HTMLInputElement).checked : target.value;
        const name = target.name;
        
        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        const fields = {
            firstName: formData.firstName,
            lastName: formData.lastName,
            email: formData.email,
            rsvp: formData.rsvp,
            guestsComment: formData.guestsComment,
            attendanceType: formData.rsvp !== 'regretfully' && formData.attendanceType === 'present' ? 'present' : 'guest',
            awardName: formData.rsvp !== 'regretfully' && formData.attendanceType === 'present' ? formData.awardName.trim() : '',
        };

        try {
            const response = import.meta.env.MODE === 'fake' ? { ok: true } : await fetch('https://formspree.io/f/meoykkzy', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...fields,
                    brunch: 'No'
                }),
            });

            if (response.ok) {
                // Formspree acceptance is authoritative. Mirror the reply to the planner when available.
                addDoc(collection(db, 'rsvps'), {
                    ...fields,
                    brunch: false,
                    createdAt: serverTimestamp(),
                    source: 'site',
                    seasonHint: show.season,
                }).catch((err) => console.error('Saving RSVP to the planner failed', err));
                setSubmitted(true);
            } else {
                throw new Error('Failed to submit RSVP. Please try again.');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred. Please try again.');
        } finally {
            setLoading(false);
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
                                <p>{show.day} · {show.time}</p>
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
                                        <div className="error-message" style={{ 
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

                                    <div className="form-group">
                                        <label>R.S.V.P. *</label>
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
                                                    onChange={(e) => setFormData({ ...formData, attendanceType: e.target.checked ? 'present' : 'guest' })}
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

                                    <button type="submit" className="btn btn-primary btn-submit" disabled={loading}>
                                        <span>{loading ? 'SUBMITTING...' : 'SUBMIT'}</span>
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
