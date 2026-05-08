function Button({ children, variant = 'primary', className = '', ...props }) {
  const base =
    'inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2'

  const variants = {
    primary: 'bg-emerald-600 text-white hover:bg-emerald-700',
    outline:
      'border border-emerald-600 text-emerald-700 hover:bg-emerald-50 bg-white',
    ghost: 'text-emerald-700 hover:bg-emerald-50',
  }

  const classes = `${base} ${variants[variant] || variants.primary} ${className}`

  return (
    <button className={classes} {...props}>
      {children}
    </button>
  )
}

export default Button


