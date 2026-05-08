function PlaceholderPage({ title, description }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-5xl">
      <h3 className="text-lg font-bold text-slate-900">{title}</h3>
      {description ? (
        <p className="text-sm text-slate-500 mt-1">{description}</p>
      ) : (
        <p className="text-sm text-slate-500 mt-1">Halaman ini masih dalam pengembangan.</p>
      )}
    </div>
  )
}

export default PlaceholderPage


