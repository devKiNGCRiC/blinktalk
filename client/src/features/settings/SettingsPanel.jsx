import { useCallback, useEffect, useState } from 'react';
import { Check, LogOut, Trash2, UserPlus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import * as usersApi from '../../api/users';
import * as authApi from '../../api/auth';
import { errorMessage } from '../../api/client';
import { THEMES } from '../../lib/theme';
import { checkPassword, isStrongPassword } from '../../lib/password';
import { COUNTRIES, LANGUAGES, GENDERS } from '../../lib/countries';
import Avatar from '../../components/Avatar';
import Modal from '../../components/Modal';
import PasswordInput from '../../components/PasswordInput';
import styles from './SettingsPanel.module.css';

const AVATAR_STYLES = [
    { id: 'adventurer', name: 'Adventurer' },
    { id: 'avataaars', name: 'Cartoon' },
    { id: 'bottts-neutral', name: 'Robot' },
    { id: 'fun-emoji', name: 'Emoji' },
    { id: 'lorelei', name: 'Sketch' },
    { id: 'notionists', name: 'Doodle' },
    { id: 'thumbs', name: 'Thumbs' },
    { id: 'pixel-art', name: 'Pixel art' }
];
const avatarUrl = (style, seed) => `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}`;

function ThemePicker() {
    const { theme, setTheme } = useTheme();
    const { status, updateUser } = useAuth();

    function choose(id) {
        setTheme(id);
        // Save to the account too, so it follows the user to other devices
        if (status === 'user') {
            usersApi.updateProfile({ preferences: { theme: id } }).then(updateUser).catch(() => {});
        }
    }

    return (
        <div className={styles.themes} role="radiogroup" aria-label="Theme">
            {THEMES.map(option => (
                <button
                    key={option.id}
                    data-theme={option.id}
                    className={`${styles.themeCard} ${theme === option.id ? styles.themeActive : ''}`}
                    role="radio"
                    aria-checked={theme === option.id}
                    onClick={() => choose(option.id)}
                >
                    <span className={styles.mini} aria-hidden="true">
                        <span className={styles.miniThem}>hey 👋</span>
                        <span className={styles.miniMe}>hiii</span>
                    </span>
                    <span className={styles.themeName}>
                        {option.name}
                        {theme === option.id && <Check size={16} aria-hidden="true" />}
                    </span>
                </button>
            ))}
        </div>
    );
}

const profileOf = user => ({
    displayName: user.displayName || '',
    bio: user.bio || '',
    avatar: user.avatar,
    gender: user.gender || '',
    country: user.country || '',
    language: user.language || ''
});

function ProfileForm() {
    const { user, updateUser } = useAuth();
    const toast = useToast();
    const [form, setForm] = useState(() => profileOf(user));
    const [busy, setBusy] = useState(false);

    const saved = profileOf(user);
    const changed = Object.keys(saved).some(key => form[key] !== saved[key]);
    const set = key => value => setForm(current => ({ ...current, [key]: value }));

    async function save(event) {
        event?.preventDefault();
        setBusy(true);
        try {
            const updated = await usersApi.updateProfile({
                ...form, displayName: form.displayName.trim(), bio: form.bio.trim()
            });
            updateUser(updated);
            setForm(profileOf(updated));
            toast.success('Profile saved');
        } catch (error) {
            toast.error(errorMessage(error, 'Couldn’t save your profile.'));
        } finally {
            setBusy(false);
        }
    }

    // Warn before closing the tab with unsaved changes
    useEffect(() => {
        if (!changed) return undefined;
        const onBeforeUnload = event => event.preventDefault();
        window.addEventListener('beforeunload', onBeforeUnload);
        return () => window.removeEventListener('beforeunload', onBeforeUnload);
    }, [changed]);

    const choices = [
        ...(AVATAR_STYLES.some(({ id }) => user.avatar === avatarUrl(id, user.username)) ? [] : [{ url: user.avatar, name: 'Current avatar' }]),
        ...AVATAR_STYLES.map(({ id, name }) => ({ url: avatarUrl(id, user.username), name }))
    ];
    const name = form.displayName || user.username;

    return (
        <form className={styles.form} onSubmit={save}>
            <div className={styles.profileTop}>
                <Avatar src={form.avatar} name={name} size={72} />
                <div>
                    <p className={styles.profileName}>{name}</p>
                    <p className={styles.muted}>@{user.username}</p>
                    <p className={styles.muted}>{user.email}</p>
                </div>
            </div>

            <fieldset className={styles.avatars}>
                <legend>Avatar</legend>
                {choices.map(choice => (
                    <label
                        key={choice.url}
                        className={`${styles.avatarChoice} ${form.avatar === choice.url ? styles.avatarActive : ''}`}
                        title={choice.name}
                    >
                        <input type="radio" name="avatar" checked={form.avatar === choice.url} onChange={() => set('avatar')(choice.url)} />
                        <Avatar src={choice.url} name={name} size={48} />
                        <span className="visually-hidden">{choice.name}</span>
                    </label>
                ))}
            </fieldset>

            <label className="field">
                <span>Display name</span>
                <input className="input" value={form.displayName} onChange={e => set('displayName')(e.target.value)} maxLength={50} placeholder={user.username} />
            </label>
            <label className="field">
                <span>Bio</span>
                <textarea className="input" value={form.bio} onChange={e => set('bio')(e.target.value)} maxLength={200} rows={2} />
                <small className={styles.counter}>{form.bio.length}/200</small>
            </label>

            <fieldset className={styles.details}>
                <legend>Stranger chat</legend>
                <p className={styles.muted}>
                    Optional. Lets people who filter by gender or country find you, and matches you
                    sooner with people who speak your language. Strangers see your country.
                </p>
                <div className={styles.detailGrid}>
                    <label className="field">
                        <span>I am</span>
                        <select className="input" value={form.gender} onChange={e => set('gender')(e.target.value)}>
                            <option value="">Prefer not to say</option>
                            {GENDERS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span>Country</span>
                        <select className="input" value={form.country} onChange={e => set('country')(e.target.value)}>
                            <option value="">Prefer not to say</option>
                            {COUNTRIES.map(c => <option key={c.code} value={c.code}>{c.name}</option>)}
                        </select>
                    </label>
                    <label className="field">
                        <span>Language</span>
                        <select className="input" value={form.language} onChange={e => set('language')(e.target.value)}>
                            <option value="">Any</option>
                            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
                        </select>
                    </label>
                </div>
            </fieldset>

            {/* Sticks to the bottom of the screen while there's something to save */}
            {changed && (
                <div className={styles.saveBar} role="status">
                    <span>You have unsaved changes</span>
                    <div className={styles.saveActions}>
                        <button type="button" className="btn btn-ghost" onClick={() => setForm(saved)} disabled={busy}>Discard</button>
                        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
                    </div>
                </div>
            )}
        </form>
    );
}

function SoundToggle() {
    const { user, updateUser } = useAuth();
    const on = user.preferences?.sounds !== false;

    async function toggle() {
        const next = !on;
        updateUser({ ...user, preferences: { ...user.preferences, sounds: next } });
        try {
            updateUser(await usersApi.updateProfile({ preferences: { sounds: next } }));
        } catch {
            updateUser(user); // undo
        }
    }

    return (
        <div className={styles.toggleRow}>
            <div>
                <p className={styles.rowTitle} id="sound-label">Message sound</p>
                <p className={styles.muted} id="sound-hint">Play a short sound when a message arrives in a chat you don’t have open, or a stranger is found.</p>
            </div>
            <button
                role="switch"
                aria-checked={on}
                aria-labelledby="sound-label"
                aria-describedby="sound-hint"
                className={`${styles.switch} ${on ? styles.switchOn : ''}`}
                onClick={toggle}
            />
        </div>
    );
}

function PasswordForm() {
    const toast = useToast();
    const [fields, setFields] = useState({ current: '', next: '' });
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const set = name => value => setFields(current => ({ ...current, [name]: value }));

    async function submit(event) {
        event.preventDefault();
        if (!fields.current) return setError('Enter your current password');
        if (!isStrongPassword(fields.next)) return setError('Your new password needs everything on the list');
        setBusy(true);
        setError('');
        try {
            await authApi.changePassword(fields.current, fields.next, fields.next);
            setFields({ current: '', next: '' });
            toast.success('Password changed');
        } catch (err) {
            setError(errorMessage(err, 'Couldn’t change your password.'));
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <div className="field">
                <label htmlFor="current-password"><span className={styles.fieldLabel}>Current password</span></label>
                <PasswordInput id="current-password" value={fields.current} onChange={set('current')} autoComplete="current-password" />
            </div>
            <div className="field">
                <label htmlFor="new-password"><span className={styles.fieldLabel}>New password</span></label>
                <PasswordInput id="new-password" value={fields.next} onChange={set('next')} autoComplete="new-password" describedBy="new-password-rules" />
                <ul className={styles.rules} id="new-password-rules" aria-label="Password requirements">
                    {checkPassword(fields.next).map(rule => (
                        <li key={rule.id} className={rule.met ? styles.met : ''}>
                            <Check size={13} aria-hidden="true" /> {rule.label}
                            <span className="visually-hidden">{rule.met ? '(done)' : '(missing)'}</span>
                        </li>
                    ))}
                </ul>
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <div>
                <button className="btn btn-ghost" disabled={busy}>{busy ? 'Changing…' : 'Change password'}</button>
            </div>
        </form>
    );
}

function BlockedList({ active }) {
    const toast = useToast();
    const [blocked, setBlocked] = useState(null);

    const load = useCallback(() => {
        usersApi.getBlockedUsers().then(setBlocked).catch(() => setBlocked([]));
    }, []);
    // Settings stays mounted, so refresh each time it comes into view
    useEffect(() => {
        if (active) load();
    }, [active, load]);

    async function unblock(person) {
        try {
            await usersApi.unblockUser(person._id);
            setBlocked(list => list.filter(p => p._id !== person._id));
            toast.info(`Unblocked ${person.displayName || person.username}`);
        } catch (error) {
            toast.error(errorMessage(error, 'Couldn’t unblock.'));
        }
    }

    if (!blocked) return <p className={styles.muted}>Loading…</p>;
    if (!blocked.length) return <p className={styles.muted}>You haven’t blocked anyone. You can block a friend from their profile.</p>;

    return (
        <ul className={styles.blocked}>
            {blocked.map(person => (
                <li key={person._id}>
                    <Avatar src={person.avatar} name={person.displayName || person.username} size={36} />
                    <span className={styles.blockedName}>
                        {person.displayName || person.username}
                        <span className={styles.muted}>@{person.username}</span>
                    </span>
                    <button className="btn btn-ghost" onClick={() => unblock(person)}>Unblock</button>
                </li>
            ))}
        </ul>
    );
}

function DeleteAccount() {
    const { deleteAccount } = useAuth();
    const toast = useToast();
    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    const close = () => {
        setOpen(false);
        setPassword('');
        setError('');
    };

    async function confirm(event) {
        event.preventDefault();
        if (!password) return setError('Enter your password to confirm');
        setBusy(true);
        setError('');
        try {
            await deleteAccount(password);
            toast.info('Your account was deleted');
        } catch (err) {
            setError(errorMessage(err, 'Couldn’t delete your account.'));
            setBusy(false);
        }
    }

    return (
        <>
            <button className="btn btn-danger" onClick={() => setOpen(true)}>
                <Trash2 size={18} aria-hidden="true" /> Delete account
            </button>
            {open && (
                <Modal title="Delete your account?" onClose={close} size="sm">
                    <form onSubmit={confirm} noValidate className={styles.form}>
                        <p className={styles.muted}>
                            This removes your profile, your friends and your private messages for good.
                            It can’t be undone.
                        </p>
                        <div className="field">
                            <label htmlFor="delete-password"><span className={styles.fieldLabel}>Your password</span></label>
                            <PasswordInput id="delete-password" value={password} onChange={setPassword} autoComplete="current-password" invalid={Boolean(error)} />
                        </div>
                        {error && <p className="field-error" role="alert">{error}</p>}
                        <div className={styles.modalActions}>
                            <button type="button" className="btn btn-ghost" onClick={close}>Cancel</button>
                            <button className="btn btn-danger" disabled={busy}>{busy ? 'Deleting…' : 'Delete forever'}</button>
                        </div>
                    </form>
                </Modal>
            )}
        </>
    );
}

function Section({ id, title, description, children }) {
    return (
        <section className={styles.section} id={id} aria-labelledby={`${id}-title`}>
            <div className={styles.sectionHead}>
                <h2 id={`${id}-title`}>{title}</h2>
                {description && <p className={styles.muted}>{description}</p>}
            </div>
            {children}
        </section>
    );
}

const USER_SECTIONS = [
    { id: 'settings-profile', label: 'Profile' },
    { id: 'settings-theme', label: 'Theme' },
    { id: 'settings-notifications', label: 'Notifications' },
    { id: 'settings-privacy', label: 'Privacy' },
    { id: 'settings-account', label: 'Account' }
];

export default function SettingsPanel({ guest, active = true }) {
    const { logout, openAuth } = useAuth();

    const jump = id => event => {
        event.preventDefault();
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <div className={styles.page}>
            <div className={styles.column}>
                <h1 className={styles.heading}>{guest ? 'Theme' : 'Settings'}</h1>

                {!guest && (
                    <nav className={styles.jumpLinks} aria-label="Settings sections">
                        {USER_SECTIONS.map(section => (
                            <a key={section.id} href={`#${section.id}`} onClick={jump(section.id)}>{section.label}</a>
                        ))}
                    </nav>
                )}

                {!guest && (
                    <Section id="settings-profile" title="Profile" description="This is how strangers and friends see you.">
                        <ProfileForm />
                    </Section>
                )}

                <Section id="settings-theme" title="Theme" description="Pick a vibe. It changes instantly.">
                    <ThemePicker />
                </Section>

                {guest ? (
                    <Section id="settings-account" title="Make it yours" description="An account gives you unlimited chats, gender and country filters, and friends you can keep talking to.">
                        <div>
                            <button className="btn btn-primary" onClick={() => openAuth('signup')}>
                                <UserPlus size={18} aria-hidden="true" /> Create an account
                            </button>
                        </div>
                    </Section>
                ) : (
                    <>
                        <Section id="settings-notifications" title="Notifications">
                            <SoundToggle />
                        </Section>
                        <Section id="settings-privacy" title="Privacy" description="Blocked people can’t message you.">
                            <BlockedList active={active} />
                        </Section>
                        <Section id="settings-account" title="Account">
                            <div className={styles.subsection}>
                                <h3>Change password</h3>
                                <PasswordForm />
                            </div>
                            <div className={styles.accountActions}>
                                <button className="btn btn-ghost" onClick={logout}>
                                    <LogOut size={18} aria-hidden="true" /> Log out
                                </button>
                                <DeleteAccount />
                            </div>
                        </Section>
                    </>
                )}
            </div>
        </div>
    );
}
