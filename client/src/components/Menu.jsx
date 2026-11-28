import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { useDismiss } from '../lib/useDismiss';
import styles from './Menu.module.css';

/**
 * "⋯" button that opens a small list of actions.
 * items: [{ label, icon: Icon, onSelect, danger }]
 */
export default function Menu({ items, label = 'More options' }) {
    const [open, setOpen] = useState(false);
    const wrapRef = useRef(null);
    const listRef = useRef(null);
    const buttonRef = useRef(null);
    const id = useId();

    const close = useCallback(() => setOpen(false), []);
    useDismiss(wrapRef, open, close);

    // Focus the first item when the menu opens from the keyboard or a click
    useEffect(() => {
        if (open) listRef.current?.querySelector('button')?.focus();
    }, [open]);

    const onKeyDown = event => {
        const buttons = [...listRef.current.querySelectorAll('button')];
        const index = buttons.indexOf(document.activeElement);
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            buttons[(index + 1) % buttons.length].focus();
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            buttons[(index - 1 + buttons.length) % buttons.length].focus();
        } else if (event.key === 'Tab') {
            close();
        }
    };

    const select = item => () => {
        close();
        buttonRef.current?.focus();
        item.onSelect();
    };

    return (
        <div className={styles.wrap} ref={wrapRef}>
            <button
                ref={buttonRef}
                className="icon-btn"
                onClick={() => setOpen(o => !o)}
                aria-label={label}
                title={label}
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? id : undefined}
            >
                <MoreHorizontal size={20} />
            </button>
            {open && (
                <ul className={styles.menu} role="menu" id={id} ref={listRef} onKeyDown={onKeyDown}>
                    {items.map(({ label: itemLabel, icon: Icon, onSelect, danger }) => (
                        <li key={itemLabel} role="none">
                            <button role="menuitem" className={danger ? styles.danger : ''} onClick={select({ onSelect })}>
                                {Icon && <Icon size={18} aria-hidden="true" />}
                                {itemLabel}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
