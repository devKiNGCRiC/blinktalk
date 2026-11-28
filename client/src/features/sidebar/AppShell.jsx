import { useCallback, useState } from 'react';
import { Ghost, Users, Settings, Palette, LogIn } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useChat } from '../../context/ChatContext';
import { useSocket } from '../../context/SocketContext';
import Avatar from '../../components/Avatar';
import { LogoMark } from '../../components/Logo';
import ListPanel from './ListPanel';
import ChatPanel from '../chat/ChatPanel';
import StrangerPanel from '../stranger/StrangerPanel';
import SettingsPanel from '../settings/SettingsPanel';
import styles from './AppShell.module.css';

const USER_TABS = [
    { id: 'meet', label: 'Meet', icon: Ghost, hint: 'Talk to a random stranger' },
    { id: 'friends', label: 'Friends', icon: Users, hint: 'Chats with your friends' },
    { id: 'settings', label: 'Settings', icon: Settings, hint: 'Profile, theme and account' }
];

const GUEST_TABS = [
    { id: 'meet', label: 'Meet', icon: Ghost, hint: 'Talk to a random stranger' },
    { id: 'settings', label: 'Theme', icon: Palette, hint: 'Change the colors' }
];

function Nav({ tabs, tab, setTab, unread, strangerActivity, user, onSignIn }) {
    return (
        <nav className={styles.nav} aria-label="Main">
            <div className={styles.navTop}>
                {user ? (
                    <button className={styles.me} onClick={() => setTab('settings')} aria-label="Your profile" title="Your profile">
                        <Avatar src={user.avatar} name={user.displayName || user.username} size={40} />
                    </button>
                ) : (
                    <span className={styles.me}><LogoMark size={36} /></span>
                )}
            </div>
            <ul className={styles.navList}>
                {tabs.map(({ id, label, icon: Icon, hint }) => (
                    <li key={id}>
                        <button
                            className={`${styles.navItem} ${tab === id ? styles.navActive : ''}`}
                            onClick={() => setTab(id)}
                            aria-current={tab === id ? 'page' : undefined}
                            title={hint}
                        >
                            <span className={styles.navIcon}>
                                <Icon size={22} aria-hidden="true" />
                                {id === 'friends' && unread > 0 && (
                                    <span className={styles.badge}>
                                        {unread > 99 ? '99+' : unread}
                                        <span className="visually-hidden"> unread</span>
                                    </span>
                                )}
                                {id === 'meet' && strangerActivity && tab !== 'meet' && (
                                    <span className={styles.dot}>
                                        <span className="visually-hidden">New activity in stranger chat</span>
                                    </span>
                                )}
                            </span>
                            <span className={styles.navLabel}>{label}</span>
                        </button>
                    </li>
                ))}
            </ul>
            {onSignIn && (
                <button className={styles.signIn} onClick={onSignIn}>
                    <LogIn size={18} aria-hidden="true" />
                    <span>Sign in</span>
                </button>
            )}
        </nav>
    );
}

function ReconnectBanner() {
    const { reconnecting } = useSocket();
    if (!reconnecting) return null;
    return (
        <div className={styles.banner} role="status">
            <span className={styles.spinner} aria-hidden="true" />
            Reconnecting…
        </div>
    );
}

/** Tab state plus the "something happened in stranger chat" dot */
function useTabs() {
    const [tab, setTabState] = useState('meet');
    const [strangerActivity, setStrangerActivity] = useState(false);

    const setTab = useCallback(next => {
        setTabState(next);
        if (next === 'meet') setStrangerActivity(false);
    }, []);

    const onStrangerActivity = useCallback(() => setStrangerActivity(true), []);
    return { tab, setTab, strangerActivity, onStrangerActivity };
}

function UserShell() {
    const { user } = useAuth();
    const { active, totalUnread, openChat } = useChat();
    const { tab, setTab, strangerActivity, onStrangerActivity } = useTabs();

    const inFriends = tab === 'friends';

    // "Message" on a new friend in stranger chat opens their chat here
    const openFriend = friend => {
        openChat({ type: 'private', user: friend });
        setTab('friends');
    };

    return (
        <div className={`${styles.shell} ${inFriends && active ? styles.chatOpen : ''}`}>
            <Nav
                tabs={USER_TABS}
                tab={tab}
                setTab={setTab}
                unread={totalUnread}
                strangerActivity={strangerActivity}
                user={user}
            />

            {inFriends && (
                <>
                    <ListPanel />
                    <ChatPanel />
                </>
            )}

            {/* Kept mounted so a stranger chat survives switching tabs */}
            <div className={styles.full} hidden={tab !== 'meet'}>
                <StrangerPanel active={tab === 'meet'} onOpenFriend={openFriend} onActivity={onStrangerActivity} />
            </div>

            {/* Kept mounted so unsaved profile edits survive switching tabs */}
            <div className={styles.full} hidden={tab !== 'settings'}>
                <SettingsPanel active={tab === 'settings'} />
            </div>

            <ReconnectBanner />
        </div>
    );
}

function GuestShell() {
    const { openAuth } = useAuth();
    const { tab, setTab, strangerActivity, onStrangerActivity } = useTabs();
    return (
        <div className={styles.shell}>
            <Nav
                tabs={GUEST_TABS}
                tab={tab}
                setTab={setTab}
                strangerActivity={strangerActivity}
                onSignIn={() => openAuth('login')}
            />
            <div className={styles.full} hidden={tab !== 'meet'}>
                <StrangerPanel active={tab === 'meet'} guest onActivity={onStrangerActivity} />
            </div>
            <div className={styles.full} hidden={tab !== 'settings'}>
                <SettingsPanel guest />
            </div>
            <ReconnectBanner />
        </div>
    );
}

export default function AppShell({ guest }) {
    return guest ? <GuestShell /> : <UserShell />;
}
