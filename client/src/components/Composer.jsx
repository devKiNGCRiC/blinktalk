import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { SendHorizontal, Smile, X, CornerUpLeft } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useDismiss } from '../lib/useDismiss';
import { getDraft, setDraft } from '../lib/drafts';
import styles from './Composer.module.css';

// The emoji picker is large, so it's only downloaded the first time it opens
const EmojiPicker = lazy(() => import('emoji-picker-react'));

const MAX_LINES = 5;
const MAX_LENGTH = 5000;
const COUNTER_FROM = 4500;         // show "123 left" near the limit
const TYPING_REPEAT_MS = 2000;     // re-send "typing" at most this often
const TYPING_IDLE_MS = 1500;       // "stopped typing" after this long without input

const isTouch = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;

/**
 * Message input: auto-growing textarea, emoji picker and send button.
 * Desktop: Enter sends, Shift+Enter adds a line. Touch: Enter adds a line, the button sends.
 * Unsent text is kept per conversation (draftKey) while the app is open.
 * `seed` ({ text, id }) puts text in the box, e.g. an icebreaker to edit before sending.
 */
export default function Composer({
    onSend, onTyping, replyTo, onCancelReply, disabled, placeholder = 'Message', focusKey, draftKey = focusKey, seed
}) {
    const [text, setTextState] = useState(() => getDraft(draftKey));
    const [pickerOpen, setPickerOpen] = useState(false);
    const textareaRef = useRef(null);
    const pickerRef = useRef(null);
    const typingState = useRef({ lastSent: 0, idleTimer: null });
    const { isDark } = useTheme();

    const setText = useCallback(next => {
        setTextState(next);
        setDraft(draftKey, next);
    }, [draftKey]);

    // Load the saved draft when the conversation changes
    useEffect(() => {
        setTextState(getDraft(draftKey));
    }, [draftKey]);

    // Text handed in from outside (icebreaker)
    useEffect(() => {
        if (!seed?.text) return;
        setText(seed.text);
        requestAnimationFrame(() => {
            const textarea = textareaRef.current;
            textarea?.focus();
            textarea?.setSelectionRange(seed.text.length, seed.text.length);
        });
    }, [seed, setText]);

    // Focus the input when the conversation changes or a reply starts (not on phones,
    // where it would pop the keyboard up uninvited)
    useEffect(() => {
        if (!disabled && window.matchMedia('(pointer: fine)').matches) {
            textareaRef.current?.focus();
        }
    }, [focusKey, replyTo, disabled]);

    // Grow the textarea with its content, up to MAX_LINES
    useEffect(() => {
        const textarea = textareaRef.current;
        if (!textarea) return;
        textarea.style.height = 'auto';
        const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 22;
        textarea.style.height = `${Math.min(textarea.scrollHeight, lineHeight * MAX_LINES + 20)}px`;
    }, [text]);

    const closePicker = useCallback(() => setPickerOpen(false), []);
    useDismiss(pickerRef, pickerOpen, closePicker);

    // Stop "typing…" when leaving the conversation
    useEffect(() => () => {
        clearTimeout(typingState.current.idleTimer);
    }, [focusKey]);

    function signalTyping() {
        if (!onTyping) return;
        const state = typingState.current;
        const now = Date.now();
        if (now - state.lastSent > TYPING_REPEAT_MS) {
            onTyping(true);
            state.lastSent = now;
        }
        clearTimeout(state.idleTimer);
        state.idleTimer = setTimeout(() => {
            onTyping(false);
            state.lastSent = 0;
        }, TYPING_IDLE_MS);
    }

    function send() {
        const message = text.trim();
        if (!message || disabled) return;
        onSend(message);
        setText('');
        clearTimeout(typingState.current.idleTimer);
        if (typingState.current.lastSent) onTyping?.(false);
        typingState.current.lastSent = 0;
        textareaRef.current?.focus();
    }

    function handleKeyDown(event) {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && !isTouch()) {
            event.preventDefault();
            send();
        }
        if (event.key === 'Escape' && replyTo) onCancelReply?.();
    }

    function insertEmoji(emoji) {
        const textarea = textareaRef.current;
        const start = textarea?.selectionStart ?? text.length;
        const end = textarea?.selectionEnd ?? text.length;
        const next = (text.slice(0, start) + emoji + text.slice(end)).slice(0, MAX_LENGTH);
        setText(next);
        requestAnimationFrame(() => {
            textarea?.focus();
            textarea?.setSelectionRange(start + emoji.length, start + emoji.length);
        });
    }

    const replyName = replyTo?.sender?.displayName || replyTo?.sender?.username || 'message';
    const left = MAX_LENGTH - text.length;

    return (
        <div className={styles.wrap}>
            {replyTo && (
                <div className={styles.reply}>
                    <CornerUpLeft size={16} aria-hidden="true" />
                    <div className={styles.replyText}>
                        <strong>Replying to {replyName}</strong>
                        <span>{replyTo.isDeleted ? 'This message was deleted' : replyTo.content}</span>
                    </div>
                    <button className="icon-btn" onClick={onCancelReply} aria-label="Cancel reply">
                        <X size={18} />
                    </button>
                </div>
            )}

            <div className={styles.bar}>
                <div className={styles.emoji} ref={pickerRef}>
                    <button
                        className="icon-btn"
                        onClick={() => setPickerOpen(open => !open)}
                        aria-label="Add emoji"
                        aria-expanded={pickerOpen}
                        disabled={disabled}
                    >
                        <Smile size={22} />
                    </button>
                    {pickerOpen && (
                        <div className={styles.picker}>
                            <Suspense fallback={<div className={styles.pickerLoading}>Loading emoji…</div>}>
                                <EmojiPicker
                                    onEmojiClick={data => insertEmoji(data.emoji)}
                                    theme={isDark ? 'dark' : 'light'}
                                    emojiStyle="native"
                                    lazyLoadEmojis
                                    skinTonesDisabled
                                    previewConfig={{ showPreview: false }}
                                    searchPlaceHolder="Search emoji"
                                    width={320}
                                    height={380}
                                />
                            </Suspense>
                        </div>
                    )}
                </div>

                <label className="visually-hidden" htmlFor="composer-input">{placeholder}</label>
                <textarea
                    id="composer-input"
                    ref={textareaRef}
                    className={styles.input}
                    rows={1}
                    value={text}
                    placeholder={placeholder}
                    maxLength={MAX_LENGTH}
                    disabled={disabled}
                    enterKeyHint={isTouch() ? 'enter' : 'send'}
                    onChange={event => {
                        setText(event.target.value);
                        signalTyping();
                    }}
                    onKeyDown={handleKeyDown}
                />

                <button
                    className={styles.send}
                    onClick={send}
                    disabled={disabled || !text.trim()}
                    aria-label="Send message"
                >
                    <SendHorizontal size={20} />
                </button>
            </div>

            {text.length >= COUNTER_FROM && (
                <p className={`${styles.counter} ${left <= 100 ? styles.counterLow : ''}`} aria-live="polite">
                    {left.toLocaleString()} characters left
                </p>
            )}
        </div>
    );
}
