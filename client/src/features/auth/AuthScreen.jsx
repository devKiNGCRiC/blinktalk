import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, MailCheck, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import * as authApi from '../../api/auth';
import { errorMessage } from '../../api/client';
import { checkPassword, emailError, isStrongPassword, signupErrors } from '../../lib/password';
import { useFocusTrap } from '../../lib/useFocusTrap';
import Logo from '../../components/Logo';
import PasswordInput from '../../components/PasswordInput';
import DemoChat from './DemoChat';
import styles from './AuthScreen.module.css';

/** Live checklist under a new password */
function PasswordRules({ value, id }) {
    return (
        <ul className={styles.rules} id={id} aria-label="Password requirements">
            {checkPassword(value).map(rule => (
                <li key={rule.id} className={rule.met ? styles.met : ''}>
                    <Check size={14} aria-hidden="true" />
                    {rule.label}
                    <span className="visually-hidden">{rule.met ? '(done)' : '(missing)'}</span>
                </li>
            ))}
        </ul>
    );
}

function FieldError({ id, children }) {
    if (!children) return null;
    return <span id={id} className="field-error">{children}</span>;
}

function LoginForm({ onDirty, onForgot }) {
    const { login } = useAuth();
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [missing, setMissing] = useState({});
    const [busy, setBusy] = useState(false);
    const identifierRef = useRef(null);
    const passwordRef = useRef(null);

    useEffect(() => onDirty(Boolean(identifier || password)), [identifier, password, onDirty]);

    async function submit(event) {
        event.preventDefault();
        const empty = { identifier: !identifier.trim(), password: !password };
        setMissing(empty);
        if (empty.identifier) return identifierRef.current?.focus();
        if (empty.password) return passwordRef.current?.focus();

        setBusy(true);
        setError('');
        try {
            await login(identifier.trim(), password);
        } catch (err) {
            setError(errorMessage(err, 'Couldn\'t log in. Try again.'));
            setBusy(false);
        }
    }

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <label className="field">
                <span>Email or username</span>
                <input
                    ref={identifierRef}
                    className="input"
                    value={identifier}
                    onChange={event => setIdentifier(event.target.value)}
                    autoComplete="username"
                    aria-invalid={missing.identifier || undefined}
                    aria-describedby={missing.identifier ? 'login-identifier-error' : undefined}
                    data-autofocus
                />
                <FieldError id="login-identifier-error">{missing.identifier && 'Enter your email or username'}</FieldError>
            </label>
            <div className="field">
                <div className={styles.labelRow}>
                    <label htmlFor="login-password"><span className={styles.label}>Password</span></label>
                    <button type="button" className={styles.forgot} onClick={onForgot}>Forgot password?</button>
                </div>
                <PasswordInput
                    ref={passwordRef}
                    id="login-password"
                    value={password}
                    onChange={setPassword}
                    autoComplete="current-password"
                    invalid={missing.password}
                    describedBy={missing.password ? 'login-password-error' : undefined}
                />
                <FieldError id="login-password-error">{missing.password && 'Enter your password'}</FieldError>
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'Logging in…' : 'Log in'}
            </button>
        </form>
    );
}

function SignupForm({ onDirty }) {
    const { register } = useAuth();
    const [fields, setFields] = useState({ username: '', email: '', password: '' });
    const [acceptedTerms, setAcceptedTerms] = useState(false);
    const [touched, setTouched] = useState({});
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const refs = { username: useRef(null), email: useRef(null), password: useRef(null), terms: useRef(null) };

    useEffect(() => onDirty(Boolean(fields.username || fields.email || fields.password)), [fields, onDirty]);

    const set = name => value => setFields(current => ({ ...current, [name]: value }));
    const touch = name => () => setTouched(current => ({ ...current, [name]: true }));

    const errors = signupErrors({ ...fields, acceptedTerms });
    // Show a field's problem once the person has left it, or after they press Create account
    const shown = name => (submitted || touched[name]) && errors[name];

    async function submit(event) {
        event.preventDefault();
        setSubmitted(true);
        const first = ['username', 'email', 'password', 'terms'].find(name => errors[name]);
        if (first) {
            refs[first].current?.focus();
            return;
        }
        setBusy(true);
        setError('');
        try {
            await register({
                username: fields.username.trim(),
                email: fields.email.trim(),
                password: fields.password,
                confirmPassword: fields.password, // the show/hide button replaces a second field
                acceptedTerms
            });
        } catch (err) {
            setError(errorMessage(err, 'Couldn\'t create your account. Try again.'));
            setBusy(false);
        }
    }

    return (
        <form className={styles.form} onSubmit={submit} noValidate>
            <label className="field">
                <span>Username</span>
                <input
                    ref={refs.username}
                    className="input"
                    value={fields.username}
                    onChange={event => set('username')(event.target.value)}
                    onBlur={touch('username')}
                    autoComplete="username"
                    aria-invalid={Boolean(shown('username')) || undefined}
                    aria-describedby="signup-username-hint"
                    data-autofocus
                />
                {shown('username')
                    ? <FieldError id="signup-username-hint">{errors.username}</FieldError>
                    : <span id="signup-username-hint" className="field-hint">3–30 letters, numbers or _</span>}
            </label>
            <label className="field">
                <span>Email</span>
                <input
                    ref={refs.email}
                    className="input"
                    type="email"
                    value={fields.email}
                    onChange={event => set('email')(event.target.value)}
                    onBlur={touch('email')}
                    autoComplete="email"
                    aria-invalid={Boolean(shown('email')) || undefined}
                    aria-describedby={shown('email') ? 'signup-email-error' : 'signup-email-hint'}
                />
                {shown('email')
                    ? <FieldError id="signup-email-error">{errors.email}</FieldError>
                    : <span id="signup-email-hint" className="field-hint">Only used to reset your password.</span>}
            </label>
            <div className="field">
                <label htmlFor="signup-password"><span className={styles.label}>Password</span></label>
                <PasswordInput
                    ref={refs.password}
                    id="signup-password"
                    value={fields.password}
                    onChange={set('password')}
                    autoComplete="new-password"
                    invalid={Boolean(shown('password'))}
                    describedBy="signup-password-rules"
                />
                <FieldError id="signup-password-error">{shown('password')}</FieldError>
                <PasswordRules value={fields.password} id="signup-password-rules" />
            </div>
            <div className="field">
                <label className={`${styles.terms} ${shown('terms') ? styles.termsError : ''}`}>
                    <input
                        ref={refs.terms}
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={event => setAcceptedTerms(event.target.checked)}
                        aria-invalid={Boolean(shown('terms')) || undefined}
                        aria-describedby={shown('terms') ? 'signup-terms-error' : undefined}
                    />
                    <span>I’m 18 or older and I’ll follow the rules: be kind, no harassment, no sharing anyone’s personal details.</span>
                </label>
                <FieldError id="signup-terms-error">{shown('terms')}</FieldError>
            </div>
            {error && <p className="field-error" role="alert">{error}</p>}
            <button className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'Creating account…' : 'Create account'}
            </button>
        </form>
    );
}

/** Email → 6-digit code + new password → logged in */
function ForgotForm({ onDirty, onBack }) {
    const { resetPassword } = useAuth();
    const [step, setStep] = useState('email');
    const [email, setEmail] = useState('');
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [busy, setBusy] = useState(false);
    const codeRef = useRef(null);

    useEffect(() => onDirty(Boolean(email || code || password)), [email, code, password, onDirty]);
    useEffect(() => {
        if (step === 'code') codeRef.current?.focus();
    }, [step]);

    async function sendCode(event) {
        event?.preventDefault();
        const problem = emailError(email);
        if (problem) return setError(problem);
        setBusy(true);
        setError('');
        try {
            await authApi.forgotPassword(email.trim());
            setStep('code');
            setNotice(`If ${email.trim()} has an account, a 6-digit code is on its way. Check spam too.`);
        } catch (err) {
            setError(errorMessage(err, 'Couldn’t send the code. Try again.'));
        } finally {
            setBusy(false);
        }
    }

    async function reset(event) {
        event.preventDefault();
        if (!/^\d{6}$/.test(code.trim())) return setError('Enter the 6-digit code from the email');
        if (!isStrongPassword(password)) return setError('Your new password needs everything on the list');
        setBusy(true);
        setError('');
        try {
            await resetPassword(email.trim(), code.trim(), password);
        } catch (err) {
            setError(errorMessage(err, 'Couldn’t reset your password. Try again.'));
            setBusy(false);
        }
    }

    return (
        <div className={styles.forgotWrap}>
            <button type="button" className={styles.back} onClick={onBack}>
                <ArrowLeft size={16} aria-hidden="true" /> Back to log in
            </button>
            <h2 className={styles.formTitle}>Reset your password</h2>

            {step === 'email' ? (
                <form className={styles.form} onSubmit={sendCode} noValidate>
                    <p className={styles.formLede}>Enter the email you signed up with and we’ll send you a code.</p>
                    <label className="field">
                        <span>Email</span>
                        <input
                            className="input"
                            type="email"
                            value={email}
                            onChange={event => setEmail(event.target.value)}
                            autoComplete="email"
                            aria-invalid={Boolean(error) || undefined}
                            data-autofocus
                        />
                    </label>
                    {error && <p className="field-error" role="alert">{error}</p>}
                    <button className="btn btn-primary btn-block" disabled={busy}>
                        {busy ? 'Sending…' : 'Send code'}
                    </button>
                </form>
            ) : (
                <form className={styles.form} onSubmit={reset} noValidate>
                    <p className={styles.notice} role="status"><MailCheck size={18} aria-hidden="true" /> {notice}</p>
                    <label className="field">
                        <span>6-digit code</span>
                        <input
                            ref={codeRef}
                            className={`input ${styles.code}`}
                            value={code}
                            onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            placeholder="••••••"
                        />
                    </label>
                    <div className="field">
                        <label htmlFor="reset-password"><span className={styles.label}>New password</span></label>
                        <PasswordInput
                            id="reset-password"
                            value={password}
                            onChange={setPassword}
                            autoComplete="new-password"
                            describedBy="reset-password-rules"
                        />
                        <PasswordRules value={password} id="reset-password-rules" />
                    </div>
                    {error && <p className="field-error" role="alert">{error}</p>}
                    <button className="btn btn-primary btn-block" disabled={busy}>
                        {busy ? 'Saving…' : 'Set password and log in'}
                    </button>
                    <p className={styles.note}>
                        No email? <button type="button" className="link-btn" onClick={() => sendCode()} disabled={busy}>Send a new code</button>
                    </p>
                </form>
            )}
        </div>
    );
}

const TABS = [
    { id: 'login', label: 'Log in' },
    { id: 'signup', label: 'Sign up' }
];

export default function AuthScreen() {
    const { authMode, closeAuth } = useAuth();
    const [mode, setMode] = useState(authMode || 'login');
    const dirty = useRef(false);
    const screenRef = useRef(null);
    const tabRefs = useRef({});

    useFocusTrap(screenRef);
    const onDirty = useRef(value => { dirty.current = value; }).current;

    // Esc goes back to chatting, unless that would throw away something you typed
    useEffect(() => {
        const onKey = event => {
            if (event.key === 'Escape' && !dirty.current) closeAuth();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [closeAuth]);

    const switchTo = next => {
        dirty.current = false;
        setMode(next);
    };

    // Arrow keys move between the two tabs
    const onTabKey = event => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const next = mode === 'login' ? 'signup' : 'login';
        switchTo(next);
        tabRefs.current[next]?.focus();
    };

    const title = mode === 'forgot' ? 'Reset password' : mode === 'login' ? 'Log in' : 'Sign up';

    return (
        <div className={styles.screen} role="dialog" aria-modal="true" aria-label={title} ref={screenRef}>
            <button className={`icon-btn ${styles.close}`} onClick={closeAuth} aria-label="Close and keep chatting" data-close>
                <X size={22} />
            </button>
            <div className={styles.glow} aria-hidden="true" />

            {/* Full-screen backdrop scrolls; the content stays centered */}
            <div className={styles.layout}>
                <section className={styles.hero}>
                    <Logo size={36} />
                    <h1 className={styles.headline}>
                        Met someone fun?
                        <br />
                        Keep them.
                    </h1>
                    <p className={styles.lede}>
                        With an account you get unlimited chats, gender and country filters, more interests, and friends you can message any time.
                    </p>
                    <div className={styles.demo}>
                        <DemoChat />
                    </div>
                </section>

                <section className={styles.cardWrap}>
                    <div className={styles.card}>
                        {mode === 'forgot' ? (
                            <ForgotForm onDirty={onDirty} onBack={() => switchTo('login')} />
                        ) : (
                            <>
                                <div className={styles.tabs} role="tablist" aria-label="Account" onKeyDown={onTabKey}>
                                    {TABS.map(tab => (
                                        <button
                                            key={tab.id}
                                            ref={el => { tabRefs.current[tab.id] = el; }}
                                            id={`auth-tab-${tab.id}`}
                                            role="tab"
                                            aria-selected={mode === tab.id}
                                            aria-controls="auth-panel"
                                            tabIndex={mode === tab.id ? 0 : -1}
                                            className={mode === tab.id ? styles.activeTab : ''}
                                            onClick={() => switchTo(tab.id)}
                                        >
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>

                                <div id="auth-panel" role="tabpanel" aria-labelledby={`auth-tab-${mode}`}>
                                    {mode === 'login'
                                        ? <LoginForm key="login" onDirty={onDirty} onForgot={() => switchTo('forgot')} />
                                        : <SignupForm key="signup" onDirty={onDirty} />}
                                </div>
                            </>
                        )}

                        <p className={styles.note}>
                            Or <button className="link-btn" onClick={closeAuth}>keep chatting without an account</button>
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
}
