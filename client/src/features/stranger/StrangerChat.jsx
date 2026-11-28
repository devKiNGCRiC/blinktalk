import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
    Ghost, SkipForward, LogOut, Sparkles, Flag, Download, UserPlus, UserCheck, Check,
    MessageCircle, SmilePlus, Lightbulb, X, ArrowDown
} from 'lucide-react';
import Composer from '../../components/Composer';
import Avatar from '../../components/Avatar';
import Modal from '../../components/Modal';
import Menu from '../../components/Menu';
import { formatClock } from '../../lib/format';
import { countryName } from '../../lib/countries';
import { looksLikeContactInfo } from '../../lib/contactInfo';
import { buildTranscript, downloadText } from '../../lib/transcript';
import { useDismiss } from '../../lib/useDismiss';
import { setDraft } from '../../lib/drafts';
import { groupLines } from './groupLines';
import styles from './StrangerPanel.module.css';

const REACTIONS = ['❤️', '😂', '😮', '😢', '👍', '🔥'];
const REPORT_REASONS = [
    { value: 'spam', label: 'Spam or ads' },
    { value: 'harassment', label: 'Harassment or hate' },
    { value: 'sexual', label: 'Sexual content' },
    { value: 'underage', label: 'Seems under 18' },
    { value: 'other', label: 'Something else' }
];
const CONFIRM_WINDOW_MS = 2000;   // Esc Esc, or tap Next twice on phones
const NEAR_BOTTOM_PX = 120;

const isTouch = () => window.matchMedia('(pointer: coarse)').matches;

// Each match mounts a fresh StrangerChat; the counter gives every match its own draft
let matchCounter = 0;

function PartnerTitle({ partner, phase, typing }) {
    const status = phase === 'ended' ? 'chat ended' : typing ? 'typing…' : 'connected';
    const statusClass = typing ? styles.typing : phase === 'connected' ? styles.online : '';

    if (!partner?.registered) {
        return (
            <>
                <span className={styles.ghost}><Ghost size={22} aria-hidden="true" /></span>
                <div className={styles.title}>
                    <h2>Stranger</h2>
                    <p className={statusClass}>{status}</p>
                </div>
            </>
        );
    }

    return (
        <>
            <Avatar src={partner.avatar} name={partner.displayName} size={42} />
            <div className={styles.title}>
                <h2>{partner.displayName}</h2>
                <p>
                    <span className={statusClass}>{status}</span>
                    {partner.country && <span className={styles.country}> · {countryName(partner.country)}</span>}
                </p>
            </div>
        </>
    );
}

/** Add friend → Request sent → Accept → Friends */
function FriendButton({ friend, onRequest, onAccept, onMessage }) {
    if (friend === 'added') {
        return (
            <button className="btn btn-ghost" onClick={onMessage} title="Open your chat with this friend" aria-label="Message friend">
                <MessageCircle size={18} aria-hidden="true" />
                <span className={styles.actionLabel}>Message</span>
            </button>
        );
    }
    if (friend === 'received') {
        return (
            <button className={`btn btn-primary ${styles.pulse}`} onClick={onAccept} title="They want to be friends" aria-label="Accept friend request">
                <UserCheck size={18} aria-hidden="true" />
                <span className={styles.actionLabel}>Accept friend</span>
            </button>
        );
    }
    if (friend === 'sent') {
        return (
            <button className="btn btn-ghost" disabled title="Waiting for them to accept" aria-label="Friend request sent">
                <Check size={18} aria-hidden="true" />
                <span className={styles.actionLabel}>Request sent</span>
            </button>
        );
    }
    return (
        <button className="btn btn-ghost" onClick={onRequest} title="Ask to be friends" aria-label="Add friend">
            <UserPlus size={18} aria-hidden="true" />
            <span className={styles.actionLabel}>Add friend</span>
        </button>
    );
}

function Bubble({ line, isFirst, isLast, canReact, onReact }) {
    const [picking, setPicking] = useState(false);
    const pressTimer = useRef(null);
    const rowRef = useRef(null);
    const { mine, theirs } = line.reaction || {};

    const closePicker = useCallback(() => setPicking(false), []);
    useDismiss(rowRef, picking, closePicker);

    // Long-press opens the picker on phones
    const startPress = () => { pressTimer.current = setTimeout(() => setPicking(true), 450); };
    const endPress = () => clearTimeout(pressTimer.current);

    const choose = emoji => {
        onReact(line.id, emoji === mine ? null : emoji);
        setPicking(false);
    };

    const rowClass = [
        styles.bubbleRow,
        styles[`${line.kind}Row`],
        isFirst ? styles.groupFirst : '',
        isLast ? styles.groupLast : ''
    ].join(' ');

    return (
        <div className={rowClass} ref={rowRef}>
            <div
                className={`${styles.bubble} ${styles[line.kind]}`}
                onTouchStart={canReact ? startPress : undefined}
                onTouchEnd={endPress}
                onTouchMove={endPress}
            >
                <p>{line.text}</p>
                {/* One time per group keeps the conversation quiet */}
                {isLast && <span className={styles.time}>{formatClock(line.at)}</span>}
                {(mine || theirs) && (
                    <div className={styles.reactions} aria-label="Reactions">
                        {theirs && <span title="Stranger reacted">{theirs}</span>}
                        {mine && <span className={styles.mine} title="Your reaction">{mine}</span>}
                    </div>
                )}
            </div>
            {canReact && (
                <button className={styles.reactButton} onClick={() => setPicking(p => !p)} aria-label="React" aria-expanded={picking}>
                    <SmilePlus size={16} />
                </button>
            )}
            {picking && (
                <div className={styles.picker} role="group" aria-label="Pick a reaction">
                    {REACTIONS.map(emoji => (
                        <button
                            key={emoji}
                            className={emoji === mine ? styles.picked : ''}
                            onClick={() => choose(emoji)}
                            aria-label={emoji === mine ? `Remove ${emoji}` : `React ${emoji}`}
                            aria-pressed={emoji === mine}
                        >
                            {emoji}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

/** Scroll that follows new lines only when you're already at the bottom (or sent it) */
function useStickToBottom(lines, typing) {
    const scrollRef = useRef(null);
    const atBottom = useRef(true);
    const [showJump, setShowJump] = useState(false);
    const last = lines[lines.length - 1];

    useLayoutEffect(() => {
        const el = scrollRef.current;
        if (!el) return;
        if (atBottom.current || last?.kind === 'me') {
            el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
            setShowJump(false);
        } else if (last?.kind === 'them') {
            setShowJump(true);
        }
    }, [last, typing]);

    const onScroll = () => {
        const el = scrollRef.current;
        atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < NEAR_BOTTOM_PX;
        if (atBottom.current) setShowJump(false);
    };

    const jump = () => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
        setShowJump(false);
    };

    return { scrollRef, onScroll, showJump, jump };
}

/** The conversation with a stranger (connected, or ended with the transcript still visible) */
export default function StrangerChat({ stranger, active, guest, onNext, onOpenFriend }) {
    const { state, connected } = stranger;
    const { phase, lines, typing, partner, icebreaker, friend, friendUser } = state;
    const [reporting, setReporting] = useState(false);
    const [pendingText, setPendingText] = useState(null);
    const [skipArmed, setSkipArmed] = useState(null); // null | 'esc' | 'tap'
    const [reported, setReported] = useState(false);
    const [seed, setSeed] = useState(null);
    const [matchId] = useState(() => ++matchCounter);
    const startedAt = useRef(new Date());
    const skipTimer = useRef(null);
    const { scrollRef, onScroll, showJump, jump } = useStickToBottom(lines, typing);

    const isConnected = phase === 'connected';
    const canAddFriend = !guest && partner?.registered;
    const draftKey = `stranger:${matchId}`;

    useEffect(() => {
        if (isConnected) {
            startedAt.current = new Date();
            setReported(false);
        }
    }, [isConnected]);

    // An ended chat can't be answered, so its unsent text goes too
    useEffect(() => {
        if (phase === 'ended') setDraft(draftKey, '');
    }, [phase, draftKey]);
    useEffect(() => () => setDraft(draftKey, ''), [draftKey]);

    const disarm = useCallback(() => {
        clearTimeout(skipTimer.current);
        setSkipArmed(null);
    }, []);

    const arm = useCallback(kind => {
        clearTimeout(skipTimer.current);
        setSkipArmed(kind);
        skipTimer.current = setTimeout(() => setSkipArmed(null), CONFIRM_WINDOW_MS);
    }, []);

    const skip = useCallback(() => {
        disarm();
        onNext();
    }, [disarm, onNext]);

    // Esc twice (within 2 seconds) skips to the next stranger
    useEffect(() => {
        if (!active || !isConnected || reporting || pendingText !== null) return undefined;
        const onKey = event => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            if (skipArmed === 'esc') skip();
            else arm('esc');
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [active, isConnected, reporting, pendingText, skipArmed, skip, arm]);

    useEffect(() => {
        if (!isConnected) disarm();
    }, [isConnected, disarm]);
    useEffect(() => () => clearTimeout(skipTimer.current), []);

    // On phones the first tap on Next only asks; a mis-tap can't end a good chat
    const onNextClick = () => {
        if (!isTouch() || skipArmed === 'tap') skip();
        else arm('tap');
    };

    // Ask before sending something that looks like a phone number or email
    const send = text => {
        if (looksLikeContactInfo(text)) setPendingText(text);
        else stranger.send(text);
    };

    const saveChat = () => {
        const stamp = startedAt.current.toISOString().slice(0, 16).replace(/[:T]/g, '-');
        downloadText(`blinktalk-chat-${stamp}.txt`, buildTranscript(lines, { startedAt: startedAt.current }));
    };

    const report = reason => {
        setReporting(false);
        setReported(true);
        stranger.report(reason);
    };

    const applyIcebreaker = () => {
        setSeed({ text: icebreaker, id: Date.now() });
        stranger.dismissIcebreaker();
    };

    // Someone can still be reported for a few minutes after they leave
    const canReport = Boolean(partner) && !reported && (isConnected || phase === 'ended');
    const hasMessages = lines.some(line => line.kind !== 'system');
    const grouped = groupLines(lines);

    const menuItems = [
        hasMessages && { label: 'Save chat as text', icon: Download, onSelect: saveChat },
        canReport && { label: isConnected ? 'Report and skip' : 'Report', icon: Flag, onSelect: () => setReporting(true), danger: true },
        isConnected && { label: 'Leave chat', icon: LogOut, onSelect: stranger.leave }
    ].filter(Boolean);

    return (
        <section className={styles.chat}>
            <header className={styles.header}>
                <PartnerTitle partner={partner} phase={phase} typing={typing} />
                <div className={styles.actions}>
                    {canAddFriend && (isConnected || friend === 'added') && (
                        <FriendButton
                            friend={friend}
                            onRequest={stranger.requestFriend}
                            onAccept={stranger.acceptFriend}
                            onMessage={() => friendUser && onOpenFriend?.(friendUser)}
                        />
                    )}
                    {isConnected && (
                        <button
                            className={`btn ${skipArmed === 'tap' ? 'btn-primary' : 'btn-ghost'}`}
                            onClick={onNextClick}
                            title="Skip to a new stranger (Esc Esc)"
                            aria-label={skipArmed === 'tap' ? 'Tap again to skip' : 'Next stranger'}
                        >
                            <SkipForward size={18} aria-hidden="true" />
                            <span className={skipArmed === 'tap' ? '' : styles.actionLabel}>
                                {skipArmed === 'tap' ? 'Skip?' : 'Next'}
                            </span>
                        </button>
                    )}
                    {menuItems.length > 0 && <Menu items={menuItems} label="Chat options" />}
                </div>
            </header>

            <div className={styles.messagesWrap}>
                <div className={styles.messages} ref={scrollRef} onScroll={onScroll} role="log" aria-live="polite">
                    {icebreaker && isConnected && (
                        <div className={styles.icebreaker}>
                            <Lightbulb size={18} aria-hidden="true" />
                            <p><strong>Icebreaker:</strong> {icebreaker}</p>
                            <button className={styles.askIt} onClick={applyIcebreaker} title="Put it in your message box to edit or send">
                                Use it
                            </button>
                            <button className="icon-btn" onClick={stranger.dismissIcebreaker} aria-label="Dismiss icebreaker">
                                <X size={16} />
                            </button>
                        </div>
                    )}
                    {grouped.map(({ line, isFirst, isLast }) =>
                        line.kind === 'system' ? (
                            <p key={line.id} className={styles.system}>{line.text}</p>
                        ) : (
                            <Bubble
                                key={line.id}
                                line={line}
                                isFirst={isFirst}
                                isLast={isLast}
                                canReact={isConnected}
                                onReact={stranger.react}
                            />
                        )
                    )}
                    {typing && (
                        <div className={`${styles.bubble} ${styles.them} ${styles.dots}`} aria-label="Stranger is typing">
                            <i /><i /><i />
                        </div>
                    )}
                </div>

                {showJump && (
                    <button className={styles.jump} onClick={jump}>
                        <ArrowDown size={16} aria-hidden="true" />
                        New messages
                    </button>
                )}
            </div>

            {skipArmed === 'esc' && <div className={styles.escHint} role="status">Press Esc again to skip</div>}

            {isConnected ? (
                <Composer
                    focusKey={phase}
                    draftKey={draftKey}
                    seed={seed}
                    onSend={send}
                    onTyping={stranger.typing}
                    disabled={!active}
                    placeholder="Say something nice"
                />
            ) : (
                <footer className={styles.endBar}>
                    <p>This chat has ended.</p>
                    <button className="btn btn-primary" onClick={onNext} disabled={!connected}>
                        <Sparkles size={18} aria-hidden="true" />
                        New chat
                    </button>
                </footer>
            )}

            {reporting && (
                <Modal title="Report this stranger" onClose={() => setReporting(false)} size="sm">
                    <p className={styles.modalText}>
                        {isConnected ? 'What happened? You’ll be moved on from this chat right away.' : 'What happened?'}
                    </p>
                    <div className={styles.reasonList}>
                        {REPORT_REASONS.map(reason => (
                            <button key={reason.value} className="btn btn-ghost btn-block" onClick={() => report(reason.value)}>
                                {reason.label}
                            </button>
                        ))}
                    </div>
                </Modal>
            )}

            {pendingText !== null && (
                <Modal title="Share contact info?" onClose={() => setPendingText(null)} size="sm">
                    <p className={styles.modalText}>
                        This looks like a phone number or email. Strangers can misuse it.
                        Only share it if you really trust this person.
                    </p>
                    <blockquote className={styles.quote}>{pendingText}</blockquote>
                    <div className={styles.modalActions}>
                        <button className="btn btn-ghost" onClick={() => setPendingText(null)}>Don’t send</button>
                        <button className="btn btn-primary" onClick={() => { stranger.send(pendingText); setPendingText(null); }}>
                            Send anyway
                        </button>
                    </div>
                </Modal>
            )}
        </section>
    );
}
