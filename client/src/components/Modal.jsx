import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useFocusTrap } from '../lib/useFocusTrap';
import styles from './Modal.module.css';

/**
 * Dialog that becomes a bottom sheet on small screens.
 * Keeps keyboard focus inside, closes on Escape, the scrim or the close button,
 * and gives focus back afterwards.
 */
export default function Modal({ title, onClose, children, size = 'md' }) {
    const panelRef = useRef(null);
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useFocusTrap(panelRef);

    useEffect(() => {
        const onKey = event => {
            if (event.key === 'Escape') onCloseRef.current();
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, []);

    return createPortal(
        <div className={styles.scrim} onMouseDown={event => event.target === event.currentTarget && onClose()}>
            <div
                ref={panelRef}
                className={`${styles.panel} ${styles[size]}`}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                tabIndex={-1}
            >
                <header className={styles.header}>
                    <h2>{title}</h2>
                    <button className="icon-btn" onClick={onClose} aria-label="Close" data-close>
                        <X size={20} />
                    </button>
                </header>
                {children}
            </div>
        </div>,
        document.body
    );
}
