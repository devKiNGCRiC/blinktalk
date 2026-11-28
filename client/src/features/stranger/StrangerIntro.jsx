import { useRef, useState } from 'react';
import { Ghost, Sparkles, X, Lock, Ban, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { COUNTRIES, GENDERS } from '../../lib/countries';
import styles from './StrangerIntro.module.css';

const TERMS_KEY = 'blinktalk:terms';
const INTERESTS_KEY = 'blinktalk:interests';
const FILTERS_KEY = 'blinktalk:filters';
const MAX_TAG_LENGTH = 24;

function readStorage(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch {
        return fallback;
    }
}

function writeStorage(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
}

const clock = date => new Date(date).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const dayAndClock = date => new Date(date).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });

/** Type a tag, press Enter or comma to add it */
function InterestInput({ tags, setTags, max, describedBy }) {
    const [draft, setDraft] = useState('');
    const full = tags.length >= max;

    const add = () => {
        const tag = draft.trim().toLowerCase().slice(0, MAX_TAG_LENGTH);
        if (tag && !tags.includes(tag) && !full) setTags([...tags, tag]);
        setDraft('');
    };

    const onKeyDown = event => {
        if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            add();
        } else if (event.key === 'Backspace' && !draft && tags.length) {
            setTags(tags.slice(0, -1));
        }
    };

    return (
        <div className={styles.tagBox}>
            {tags.map(tag => (
                <span key={tag} className={styles.tag}>
                    #{tag}
                    <button onClick={() => setTags(tags.filter(t => t !== tag))} aria-label={`Remove ${tag}`}>
                        <X size={14} />
                    </button>
                </span>
            ))}
            {!full && (
                <input
                    className={styles.tagInput}
                    value={draft}
                    onChange={event => setDraft(event.target.value.replace(',', ''))}
                    onKeyDown={onKeyDown}
                    onBlur={add}
                    maxLength={MAX_TAG_LENGTH}
                    placeholder={tags.length ? 'Add another' : max > 1 ? 'e.g. music, cricket, anime' : 'e.g. music'}
                    aria-label="Add an interest"
                    aria-describedby={describedBy}
                />
            )}
        </div>
    );
}

/** Start screen: interests, filters, rules, and limit or ban notices */
export default function StrangerIntro({ guest, online, limit, bannedUntil, connected, onStart }) {
    const { openAuth } = useAuth();
    const maxTags = guest ? 1 : 5;
    const [tags, setTagsState] = useState(() => readStorage(INTERESTS_KEY, []).slice(0, maxTags));
    const savedFilters = readStorage(FILTERS_KEY, {});
    const [gender, setGenderState] = useState(savedFilters.gender || '');
    const [country, setCountryState] = useState(savedFilters.country || '');
    const [accepted, setAccepted] = useState(() => !guest || readStorage(TERMS_KEY, false));
    const [termsError, setTermsError] = useState(false);
    const termsRef = useRef(null);

    // Filters are remembered like interests, so a repeat visit starts where you left off
    const saveFilters = next => writeStorage(FILTERS_KEY, { gender, country, ...next });
    const setGender = value => { setGenderState(value); saveFilters({ gender: value }); };
    const setCountry = value => { setCountryState(value); saveFilters({ country: value }); };

    const setTags = next => {
        setTagsState(next);
        writeStorage(INTERESTS_KEY, next);
    };

    const start = () => {
        // Say what's missing instead of leaving the button mysteriously disabled
        if (!accepted) {
            setTermsError(true);
            termsRef.current?.focus();
            return;
        }
        if (guest) writeStorage(TERMS_KEY, true);
        const filters = guest ? undefined : { gender: gender || null, country: country || null };
        onStart({ interests: tags.slice(0, maxTags), filters });
    };

    const banned = bannedUntil && new Date(bannedUntil) > new Date();
    const blocked = banned || Boolean(limit);

    return (
        <section className={styles.intro}>
            <div className={styles.icon}><Ghost size={40} /></div>
            <h1>Meet someone new</h1>
            <p className={styles.lede}>
                We’ll pair you with a random person who’s also looking to talk.
                Leave whenever you want.
            </p>
            {online > 0 && (
                <p className={styles.online}>
                    <span className={styles.dot} aria-hidden="true" />
                    {online.toLocaleString()} online now
                </p>
            )}

            {banned && (
                <div className={`${styles.notice} ${styles.danger}`} role="alert">
                    <Ban size={20} />
                    <p>
                        Several people reported you, so stranger chat is paused for you
                        until <strong>{dayAndClock(bannedUntil)}</strong>.
                    </p>
                </div>
            )}

            {!banned && limit && (
                <div className={styles.notice} role="status">
                    <Clock size={20} />
                    <div>
                        <p>
                            You’ve used today’s {limit.limit} free chats. More at <strong>{clock(limit.resetsAt)}</strong>,
                            or sign up for unlimited chats.
                        </p>
                        <button className="btn btn-primary" onClick={() => openAuth('signup')}>Sign up free</button>
                    </div>
                </div>
            )}

            {!blocked && (
                <div className={styles.card}>
                    <div className="field">
                        <span className={styles.label}>
                            {guest ? 'Your interest (optional)' : 'Your interests (optional, up to 5)'}
                        </span>
                        <InterestInput tags={tags} setTags={setTags} max={maxTags} describedBy="interest-hint" />
                        <small id="interest-hint" className={styles.hint}>
                            We’ll try to match a shared interest first, then anyone. Press Enter to add.
                        </small>
                    </div>

                    {guest ? (
                        <button className={styles.locked} onClick={() => openAuth('signup')}>
                            <span className={styles.lockedTitle}>
                                <Lock size={16} aria-hidden="true" />
                                Free account perks
                            </span>
                            <span className={styles.perks}>
                                <span>Gender & country filters</span>
                                <span>Up to 5 interests</span>
                                <span>Unlimited chats</span>
                                <span>Keep friends</span>
                            </span>
                            <span className={styles.lockedCta}>Sign up free →</span>
                        </button>
                    ) : (
                        <div className={styles.filters}>
                            <label className="field">
                                <span className={styles.label}>Talk to</span>
                                <select className="input" value={gender} onChange={event => setGender(event.target.value)}>
                                    <option value="">Anyone</option>
                                    {GENDERS.map(g => <option key={g.value} value={g.value}>{g.plural}</option>)}
                                </select>
                            </label>
                            <label className="field">
                                <span className={styles.label}>From</span>
                                <select className="input" value={country} onChange={event => setCountry(event.target.value)}>
                                    <option value="">Anywhere</option>
                                    {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                                </select>
                            </label>
                        </div>
                    )}

                    {guest && (
                        <div>
                            <label className={`${styles.terms} ${termsError && !accepted ? styles.termsError : ''}`}>
                                <input
                                    ref={termsRef}
                                    type="checkbox"
                                    checked={accepted}
                                    onChange={event => { setAccepted(event.target.checked); setTermsError(false); }}
                                    aria-invalid={termsError && !accepted}
                                    aria-describedby={termsError && !accepted ? 'terms-error' : undefined}
                                />
                                <span>I’m 18 or older and I’ll be kind: no harassment, no sharing anyone’s personal details.</span>
                            </label>
                            {termsError && !accepted && (
                                <p id="terms-error" className="field-error" role="alert">Tick this box to start chatting.</p>
                            )}
                        </div>
                    )}

                    <button className={`btn btn-primary btn-block ${styles.start}`} onClick={start} disabled={!connected}>
                        <Sparkles size={18} />
                        {connected ? 'Start chatting' : 'Connecting…'}
                    </button>
                </div>
            )}

            <ul className={styles.tips}>
                <li>There’s a real person on the other side. Be kind.</li>
                <li>Never share your phone number, address or passwords.</li>
            </ul>
        </section>
    );
}
