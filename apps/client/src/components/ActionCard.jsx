import React from 'react';

/**
 * Keyboard-accessible card container triggering onClick on Enter or Space.
 */
const ActionCard = ({ onClick, className = '', children }) => (
    <div
        role="button"
        tabIndex={0}
        onClick={onClick}
        onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick?.(e);
            }
        }}
        className={className}
    >
        {children}
    </div>
);

export default ActionCard;
