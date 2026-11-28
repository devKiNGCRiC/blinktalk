import { useState } from 'react';
import { ArrowLeft, UserMinus, Ban, UserRound } from 'lucide-react';
import { useChat } from '../../context/ChatContext';
import Avatar from '../../components/Avatar';
import Composer from '../../components/Composer';
import Modal from '../../components/Modal';
import Menu from '../../components/Menu';
import MessageList from './MessageList';
import MessageActions from './MessageActions';
import { formatLastSeen } from '../../lib/format';
import { countryName } from '../../lib/countries';
import { LogoMark } from '../../components/Logo';
import styles from './ChatPanel.module.css';

const displayName = user => user.displayName || user.username;

/** The friend as the contacts list knows them (it has bio and country) */
function useFriend() {
    const chat = useChat();
    const { user } = chat.active;
    return chat.contacts?.find(contact => contact.user._id === user._id)?.user || user;
}

function ChatHeader({ onProfile, onConfirm }) {
    const chat = useChat();
    const { active } = chat;
    const typing = chat.typing[chat.activeKey];

    let name;
    let avatar;
    let status;
    let online;

    if (active.type === 'private') {
        const { user } = active;
        const presence = chat.presence[user._id] || {};
        online = presence.isOnline ?? user.isOnline;
        name = displayName(user);
        avatar = user.avatar;
        status = typing ? 'typing…' : online ? 'online' : formatLastSeen(presence.lastSeen ?? user.lastSeen);
    } else {
        const { room } = active;
        const current = chat.rooms?.find(r => r._id === room._id) || room;
        name = room.name;
        avatar = room.avatar;
        const members = current.stats?.memberCount ?? current.members?.length ?? 0;
        status = typing ? `${typing} is typing…` : `${members} ${members === 1 ? 'member' : 'members'}`;
    }

    const isPrivate = active.type === 'private';
    const identity = (
        <>
            <Avatar src={avatar} name={name} size={42} online={isPrivate ? online : undefined} />
            <span className={styles.title}>
                <span className={styles.name}>{name}</span>
                <span className={`${styles.status} ${typing ? styles.typing : ''} ${online && !typing ? styles.online : ''}`} aria-live="polite">
                    {status}
                </span>
            </span>
        </>
    );

    return (
        <header className={styles.header}>
            <button className={`icon-btn ${styles.back}`} onClick={chat.closeChat} aria-label="Back to friends">
                <ArrowLeft size={22} />
            </button>
            {isPrivate ? (
                <button className={styles.identity} onClick={onProfile} aria-label={`View ${name}’s profile`}>
                    {identity}
                </button>
            ) : (
                <div className={styles.identity}>{identity}</div>
            )}
            {isPrivate && (
                <div className={styles.headerEnd}>
                    <Menu
                        label="Chat options"
                        items={[
                            { label: 'View profile', icon: UserRound, onSelect: onProfile },
                            { label: 'Unfriend', icon: UserMinus, onSelect: () => onConfirm('unfriend'), danger: true },
                            { label: 'Block', icon: Ban, onSelect: () => onConfirm('block'), danger: true }
                        ]}
                    />
                </div>
            )}
        </header>
    );
}

/** Who you're talking to: bio, country, and the rarer actions */
function ProfileSheet({ onClose, onConfirm }) {
    const chat = useChat();
    const friend = useFriend();
    const presence = chat.presence[friend._id] || {};
    const online = presence.isOnline ?? friend.isOnline;

    return (
        <Modal title="Profile" onClose={onClose} size="sm">
            <div className={styles.profile}>
                <Avatar src={friend.avatar} name={displayName(friend)} size={88} online={online} />
                <p className={styles.profileName}>{displayName(friend)}</p>
                <p className={styles.muted}>
                    @{friend.username}
                    {friend.country && <> · {countryName(friend.country)}</>}
                </p>
                <p className={styles.muted}>{online ? 'Online now' : formatLastSeen(presence.lastSeen ?? friend.lastSeen)}</p>
                {friend.bio && <p className={styles.bio}>{friend.bio}</p>}
            </div>
            <div className={styles.profileActions}>
                <button className="btn btn-ghost btn-block" onClick={() => onConfirm('unfriend')}>
                    <UserMinus size={18} aria-hidden="true" /> Unfriend
                </button>
                <button className="btn btn-danger btn-block" onClick={() => onConfirm('block')}>
                    <Ban size={18} aria-hidden="true" /> Block
                </button>
            </div>
        </Modal>
    );
}

function ConfirmSheet({ action, onClose }) {
    const chat = useChat();
    const friend = useFriend();
    const name = displayName(friend);
    const blocking = action === 'block';

    const confirm = () => {
        onClose();
        if (blocking) chat.block(friend);
        else chat.unfriend(friend);
    };

    return (
        <Modal title={blocking ? `Block ${name}?` : `Unfriend ${name}?`} onClose={onClose} size="sm">
            <p className={styles.confirmText}>
                {blocking
                    ? `${name} will be removed from your friends and neither of you can message the other. You can unblock them later in Settings.`
                    : `You won’t be able to message each other. Your chat history stays, but you’d need to meet again in stranger chat to be friends.`}
            </p>
            <div className={styles.confirmActions}>
                <button className="btn btn-ghost" onClick={onClose} data-autofocus>Cancel</button>
                <button className="btn btn-danger" onClick={confirm}>{blocking ? 'Block' : 'Unfriend'}</button>
            </div>
        </Modal>
    );
}

function EmptyChat() {
    return (
        <div className={styles.emptyState}>
            <LogoMark size={72} />
            <h2>Pick a friend to keep talking</h2>
            <p>Friends you make in stranger chat show up in your list. Pick one to carry on where you left off.</p>
        </div>
    );
}

export default function ChatPanel() {
    const chat = useChat();
    const [actionsFor, setActionsFor] = useState(null);
    const [sheet, setSheet] = useState(null); // null | 'profile' | 'unfriend' | 'block'

    if (!chat.active) {
        return (
            <main className={styles.panel} data-pane="chat">
                <EmptyChat />
            </main>
        );
    }

    const messages = chat.messages[chat.activeKey];
    const isRoom = chat.active.type === 'room';

    return (
        <main className={styles.panel} data-pane="chat">
            <ChatHeader onProfile={() => setSheet('profile')} onConfirm={setSheet} />
            <MessageList
                key={chat.activeKey}
                messages={messages}
                myId={chat.myId}
                isRoom={isRoom}
                onReply={chat.setReplyTo}
                onActions={setActionsFor}
                onRetry={chat.retryMessage}
                onReact={isRoom ? undefined : chat.react}
                emptyText={isRoom
                    ? 'No messages in this room yet. Start the conversation.'
                    : `This is the start of your chat with ${displayName(chat.active.user)}. Say hi 👋`}
            />
            <Composer
                focusKey={chat.activeKey}
                onSend={text => chat.sendMessage(text)}
                onTyping={chat.emitTyping}
                replyTo={chat.replyTo}
                onCancelReply={() => chat.setReplyTo(null)}
                placeholder={isRoom ? `Message ${chat.active.room.name}` : `Message ${displayName(chat.active.user)}`}
            />
            {actionsFor && (
                <MessageActions
                    message={actionsFor}
                    isMine={actionsFor.sender?._id === chat.myId}
                    onClose={() => setActionsFor(null)}
                    onReply={() => chat.setReplyTo(actionsFor)}
                    onDelete={scope => chat.deleteMessage(actionsFor, scope)}
                    onReact={isRoom ? undefined : emoji => chat.react(actionsFor, emoji)}
                />
            )}
            {!isRoom && sheet === 'profile' && (
                <ProfileSheet onClose={() => setSheet(null)} onConfirm={setSheet} />
            )}
            {!isRoom && (sheet === 'unfriend' || sheet === 'block') && (
                <ConfirmSheet action={sheet} onClose={() => setSheet(null)} />
            )}
        </main>
    );
}
