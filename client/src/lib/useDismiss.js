import { useEffect } from 'react';

/**
 * Close a popover (menu, picker) on a click outside `ref` or on Escape.
 */
export function useDismiss(ref, open, onClose) {
    useEffect(() => {
        if (!open) return undefined;
        const onDown = event => {
            if (!ref.current?.contains(event.target)) onClose();
        };
        const onKey = event => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onClose();
            }
        };
        document.addEventListener('pointerdown', onDown);
        document.addEventListener('keydown', onKey, true);
        return () => {
            document.removeEventListener('pointerdown', onDown);
            document.removeEventListener('keydown', onKey, true);
        };
    }, [ref, open, onClose]);
}
