import { useEffect, useRef, useState } from 'react';
import { Ghost, Filter } from 'lucide-react';
import { useStranger } from './useStranger';
import StrangerIntro from './StrangerIntro';
import StrangerChat from './StrangerChat';
import styles from './StrangerPanel.module.css';

/** "0:07" since the search started */
function useElapsed(running) {
    const [seconds, setSeconds] = useState(0);
    useEffect(() => {
        if (!running) return undefined;
        setSeconds(0);
        const started = Date.now();
        const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
        return () => clearInterval(timer);
    }, [running]);
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/**
 * Tells the tab bar when something happens here while another tab is open:
 * a match, a new message or the stranger leaving.
 */
function useActivity(state, active, onActivity) {
    const seen = useRef({ phase: state.phase, count: 0 });
    useEffect(() => {
        const theirs = state.lines.filter(line => line.kind === 'them').length;
        const previous = seen.current;
        const changed = theirs > previous.count
            || (state.phase !== previous.phase && ['connected', 'ended'].includes(state.phase));
        seen.current = { phase: state.phase, count: theirs };
        if (changed && !active) onActivity?.();
    }, [state.lines, state.phase, active, onActivity]);
}

/**
 * Stranger chat screen: start → searching → chat.
 */
export default function StrangerPanel({ active, guest, onOpenFriend, onActivity }) {
    const stranger = useStranger();
    const { state, connected } = stranger;
    const searching = state.phase === 'searching';
    const elapsed = useElapsed(searching);
    useActivity(state, active, onActivity);

    // "Next" and "New chat" reuse the interests and filters from the last start
    const lastSearch = useRef({});
    const start = options => {
        lastSearch.current = options;
        stranger.search(options);
    };
    const again = () => stranger.search(lastSearch.current);

    if (state.phase === 'idle') {
        return (
            <StrangerIntro
                guest={guest}
                online={state.online}
                limit={state.limit}
                bannedUntil={state.bannedUntil}
                connected={connected}
                onStart={start}
            />
        );
    }

    if (searching) {
        return (
            <section className={styles.searching} aria-live="polite">
                <div className={styles.radar} aria-hidden="true">
                    <span /><span /><span />
                    <div className={styles.radarCore}><Ghost size={34} /></div>
                </div>
                {state.noMatch ? (
                    <>
                        <h2>No match yet</h2>
                        <p>Nobody who fits your filters is around right now. Widen your search to talk to anyone?</p>
                        <div className={styles.searchActions}>
                            <button className="btn btn-primary" onClick={stranger.widen}>
                                <Filter size={18} /> Widen search
                            </button>
                            <button className="btn btn-ghost" onClick={stranger.leave}>Cancel</button>
                        </div>
                    </>
                ) : (
                    <>
                        <h2>Looking for someone…</h2>
                        <p>This usually takes a few seconds. You can switch tabs, we’ll keep looking.</p>
                        <p className={styles.onlineCount}>
                            {/* Hidden from screen readers, or the live region would read it every second */}
                            <span className={styles.elapsed} aria-hidden="true">{elapsed}</span>
                            {state.online > 0 && <> · {state.online.toLocaleString()} online now</>}
                        </p>
                        <button className="btn btn-ghost" onClick={stranger.leave}>Cancel</button>
                    </>
                )}
            </section>
        );
    }

    return (
        <StrangerChat
            stranger={stranger}
            active={active}
            guest={guest}
            onNext={again}
            onOpenFriend={onOpenFriend}
        />
    );
}
