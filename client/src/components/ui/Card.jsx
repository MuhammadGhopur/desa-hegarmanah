function Card({ children, className = '' }) {
  return (
    <div className={`rounded-xl border border-slate-100 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  )
}

export default Card


