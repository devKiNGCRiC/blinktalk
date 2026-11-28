import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import styles from './PasswordInput.module.css';

/** Password field with a show / hide button */
const PasswordInput = forwardRef(function PasswordInput({ value, onChange, invalid, describedBy, ...props }, ref) {
    const [visible, setVisible] = useState(false);
    return (
        <div className={styles.wrap}>
            <input
                ref={ref}
                className="input"
                type={visible ? 'text' : 'password'}
                value={value}
                onChange={event => onChange(event.target.value)}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                {...props}
            />
            <button
                type="button"
                className={styles.reveal}
                onClick={() => setVisible(v => !v)}
                aria-label={visible ? 'Hide password' : 'Show password'}
                aria-pressed={visible}
            >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
        </div>
    );
});

export default PasswordInput;
