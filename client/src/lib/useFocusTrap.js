import { useEffect } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keep Tab / Shift+Tab inside `ref` while it is mounted (dialogs, full-screen overlays),
 * and give focus back to whatever had it before.
 */
export function useFocusTrap(ref, { initialFocus = true } = {}) {
    useEffect(() => {
        const root = ref.current;
        if (!root) return undefined;
        const previouslyFocused = document.activeElement;

        if (initialFocus) {
            // Skip the close button, so focus lands on the first real choice
            const first = root.querySelector('[data-autofocus]')
                || [...root.querySelectorAll(FOCUSABLE)].find(el => !el.hasAttribute('data-close'));
            (first || root).focus();
        }

        const onKey = event => {
            if (event.key !== 'Tab') return;
            const items = [...root.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
            if (!items.length) return;
            const first = items[0];
            const last = items[items.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            } else if (!root.contains(document.activeElement)) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            previouslyFocused?.focus?.();
        };
    }, [ref, initialFocus]);
}
