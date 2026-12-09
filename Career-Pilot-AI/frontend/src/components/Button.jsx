const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  loadingLabel = 'Loading...',
  disabled = false,
  type = 'button',
  className = '',
  ...props
}) => {
  const variantClass = `ds-button ds-button--${variant}`
  const sizeClass = `ds-button--${size}`
  const widthClass = fullWidth ? 'ds-button--full' : ''

  return (
    <button
      type={type}
      className={`${variantClass} ${sizeClass} ${widthClass} ${className}`.trim()}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="button-spinner" aria-hidden="true" />}
      <span>{loading ? loadingLabel : children}</span>
    </button>
  )
}

export default Button
