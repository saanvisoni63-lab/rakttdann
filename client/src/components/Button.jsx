import { Link } from 'react-router-dom';

/** Shared button that renders as a link when `to` is supplied. */
export default function Button({
  to,
  variant = 'primary',
  size,
  children,
  className = '',
  icon: Icon,
  iconPosition = 'right',
  ...props
}) {
  const classes = [
    'btn',
    `btn-${variant}`,
    size ? `btn-${size}` : '',
    className,
  ].filter(Boolean).join(' ');

  const content = (
    <>
      {Icon && iconPosition === 'left' && <Icon size={17} />}
      {children}
      {Icon && iconPosition === 'right' && <Icon size={17} />}
    </>
  );

  if (to) {
    return <Link to={to} className={classes} {...props}>{content}</Link>;
  }
  return <button className={classes} {...props}>{content}</button>;
}
