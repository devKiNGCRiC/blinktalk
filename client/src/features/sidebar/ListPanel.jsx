import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import { privateKey } from '../../context/chatReducer';
import Avatar from '../../components/Avatar';
import SkeletonRows from '../../components/Skeleton';
import { formatListTime } from '../../lib/format';
import styles from './ListPanel.module.css';

// Search shows up once the list is long enough to need it
const SEARCH_FROM = 6;

function Preview({ lastMessage, typing }) {
    if (typing) return <span className={styles.typing}>typing…</span>;
    if (!lastMessage) return <span>Say hi 👋</span>;
    if (lastMessage.isDeleted) return <em>Message deleted</em>;
    return <span>{lastMessage.fromMe ? 'You: ' : ''}{lastMessage.content}</span>;
}

function ContactRow({ contact, isActive, typing, presence, onOpen }) {
    const online = presence?.isOnline ?? contact.user.isOnline;
    const name = contact.user.displayName || contact.user.username;
    const unread = contact.unreadCount;
    return (
        <li>
            <button
                className={`${styles.row} ${isActive ? styles.active : ''} ${unread ? styles.hasUnread : ''}`}
                onClick={onOpen}
                aria-current={isActive ? 'true' : undefined}
            >
                <Avatar src={contact.user.avatar} name={name} size={48} online={online} />
                <span className={styles.body}>
                    <span className={styles.top}>
                        <span className={styles.name}>{name}</span>
                        <span className={styles.time}>{formatListTime(contact.lastMessage?.createdAt)}</span>
                    </span>
                    <span className={styles.bottom}>
                        <span className={styles.preview}><Preview lastMessage={contact.lastMessage} typing={typing} /></span>
                        {unread > 0 && (
                            <span className={styles.unread}>
                                {unread > 99 ? '99+' : unread}
                                <span className="visually-hidden"> unread</span>
                            </span>
                        )}
                    </span>
                </span>
            </button>
        </li>
    );
}

function Empty({ title, children }) {
    return (
        <div className={styles.empty}>
            <p className={styles.emptyTitle}>{title}</p>
            <p>{children}</p>
        </div>
    );
}

/** Friends made in stranger chat, most recent conversation first */
export default function ListPanel() {
    const chat = useChat();
    const [query, setQuery] = useState('');

    const contacts = chat.contacts;
    const needle = query.trim().toLowerCase();
    const shown = needle && contacts
        ? contacts.filter(({ user }) =>
            (user.displayName || '').toLowerCase().includes(needle) || user.username.toLowerCase().includes(needle))
        : contacts;

    function renderFriends() {
        if (!contacts) return <SkeletonRows />;
        if (!contacts.length) {
            return (
                <Empty title="No friends yet">
                    Meet someone in Meet and tap Add friend. If they accept, they show up here.
                </Empty>
            );
        }
        if (!shown.length) {
            return <Empty title="No matches">Nobody in your friends is called “{query.trim()}”.</Empty>;
        }
        return (
            <ul className={styles.list}>
                {shown.map(contact => (
                    <ContactRow
                        key={contact.user._id}
                        contact={contact}
                        isActive={chat.activeKey === privateKey(contact.user._id)}
                        typing={Boolean(chat.typing[privateKey(contact.user._id)])}
                        presence={chat.presence[contact.user._id]}
                        onOpen={() => chat.openChat({ type: 'private', user: contact.user })}
                    />
                ))}
            </ul>
        );
    }

    return (
        <aside className={styles.panel} data-pane="list" aria-label="Friends">
            <header className={styles.header}>
                <h1>Friends</h1>
                {contacts?.length > 0 && <span className={styles.count}>{contacts.length}</span>}
            </header>
            {contacts?.length >= SEARCH_FROM && (
                <label className={styles.search}>
                    <Search size={18} aria-hidden="true" />
                    <span className="visually-hidden">Search friends</span>
                    <input
                        type="search"
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                        onKeyDown={event => event.key === 'Escape' && setQuery('')}
                        placeholder="Search friends"
                    />
                    {query && (
                        <button className={styles.clear} onClick={() => setQuery('')} aria-label="Clear search" type="button">
                            <X size={16} />
                        </button>
                    )}
                </label>
            )}
            <div className={styles.scroll}>{renderFriends()}</div>
        </aside>
    );
}
