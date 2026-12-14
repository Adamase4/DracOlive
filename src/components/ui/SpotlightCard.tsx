import React from 'react';

interface SpotlightCardProps {
  as?: 'div' | 'button' | 'section';
  darkMode?: boolean;
  specular?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: () => void;
  type?: 'button' | 'submit';
  children: React.ReactNode;
}

/**
 * Contenidor Obsidian Precision: actualitza --mx/--my directament al DOM sense provocar re-renders de React.
 */
export const SpotlightCard: React.FC<SpotlightCardProps> = ({
  as = 'div',
  darkMode = true,
  specular = false,
  className = '',
  style,
  onClick,
  type = 'button',
  children,
}) => {
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const spotStyle = {
    '--spot-color': darkMode ? 'rgba(234, 179, 8, 0.085)' : 'rgba(22, 48, 32, 0.055)',
    ...style,
  } as React.CSSProperties;

  const classes = `spotlight-surface ${specular ? 'specular-top' : ''} ${className}`;

  if (as === 'button') {
    return (
      <button
        type={type}
        onClick={onClick}
        onMouseMove={handleMouseMove}
        style={spotStyle}
        className={classes}
      >
        {children}
      </button>
    );
  }

  if (as === 'section') {
    return (
      <section onMouseMove={handleMouseMove} style={spotStyle} className={classes}>
        {children}
      </section>
    );
  }

  return (
    <div onClick={onClick} onMouseMove={handleMouseMove} style={spotStyle} className={classes}>
      {children}
    </div>
  );
};
