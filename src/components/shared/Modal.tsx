import {useEffect, useRef} from 'react';
import {X} from 'lucide-react';

export function Modal({title, onClose, children}: { title: string; onClose: () => void; children: React.ReactNode; }) {
    const dialogRef = useRef<HTMLElement>(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const previousFocus = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const firstField = dialogRef.current?.querySelector<HTMLElement>('input:not([type="hidden"]), select, button');
        firstField?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeRef.current();
                return;
            }
            if (event.key !== 'Tab' || !dialogRef.current) return;
            // Keep keyboard focus inside the dialog while it is open.
            const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
            if (!focusable.length) {
                event.preventDefault();
                dialogRef.current.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKey);
            previousFocus?.focus();
        };
    }, []);
    return <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
    }}>
        <section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1}>
            <header className="modal-heading">
                <div><span className="modal-kicker">DOCTORTRACKER DIRECTORY</span><h2 id="dialog-title">{title}</h2></div>
                <button type="button" className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={19}/></button>
            </header>
            {children}</section>
    </div>;
}
