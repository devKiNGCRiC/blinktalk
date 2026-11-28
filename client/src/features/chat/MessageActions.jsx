import { useState } from 'react';
import { CornerUpLeft, Copy, Trash2, Users } from 'lucide-react';
import Modal from '../../components/Modal';
import { useToast } from '../../context/ToastContext';
import { REACTIONS } from './MessageBubble';
import styles from './MessageActions.module.css';

/**
 * Actions for one message: react, reply, copy, delete for me, delete for everyone.
 * Opened by the "⋯" button (mouse) or a long-press (touch).
 * Deleting for everyone can't be undone, so it asks once more.
 */
export default function MessageActions({ message, isMine, onClose, onReply, onDelete, onReact }) {
    const toast = useToast();
    const [confirmEveryone, setConfirmEveryone] = useState(false);

    const run = action => () => {
        action();
        onClose();
    };

    const copy = () => {
        navigator.clipboard?.writeText(message.content)
            .then(() => toast.success('Copied'))
            .catch(() => toast.error('Couldn’t copy. Select the text instead.'));
    };

    if (confirmEveryone) {
        return (
            <Modal key="confirm" title="Delete for everyone?" onClose={onClose} size="sm">
                <p className={styles.preview}>{message.content}</p>
                <p className={styles.confirmText}>
                    It disappears for both of you and can’t be brought back.
                </p>
                <div className={styles.confirmActions}>
                    <button className="btn btn-ghost" onClick={() => setConfirmEveryone(false)} data-autofocus>Back</button>
                    <button className="btn btn-danger" onClick={run(() => onDelete('everyone'))}>Delete</button>
                </div>
            </Modal>
        );
    }

    return (
        <Modal key="actions" title="Message" onClose={onClose} size="sm">
            <p className={styles.preview}>{message.content}</p>
            {onReact && (
                <div className={styles.reactions} role="group" aria-label="React">
                    {REACTIONS.map(emoji => (
                        <button key={emoji} onClick={run(() => onReact(emoji))} aria-label={`React ${emoji}`}>{emoji}</button>
                    ))}
                </div>
            )}
            <ul className={styles.list}>
                <li>
                    <button onClick={run(onReply)}><CornerUpLeft size={18} /> Reply</button>
                </li>
                <li>
                    <button onClick={run(copy)}><Copy size={18} /> Copy text</button>
                </li>
                <li>
                    <button className={styles.danger} onClick={run(() => onDelete('me'))}>
                        <Trash2 size={18} /> Delete for me
                    </button>
                </li>
                {isMine && (
                    <li>
                        <button className={styles.danger} onClick={() => setConfirmEveryone(true)}>
                            <Users size={18} /> Delete for everyone…
                        </button>
                    </li>
                )}
            </ul>
        </Modal>
    );
}
