export default function AdminLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading admin view">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[rgba(176,141,87,0.15)]">
        <div className="space-y-2">
          <div className="h-3 w-28 bg-[rgba(176,141,87,0.15)] rounded-[2px]" />
          <div className="h-8 w-56 bg-[#1E1A17] rounded-[2px]" />
        </div>
        <div className="h-8 w-36 bg-[#1E1A17] border border-[rgba(176,141,87,0.15)] rounded-[2px]" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 bg-[#1E1A17] border border-[rgba(176,141,87,0.12)] rounded-[2px] p-5"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 h-80 bg-[#1E1A17] border border-[rgba(176,141,87,0.12)] rounded-[2px]" />
        <div className="h-80 bg-[#1E1A17] border border-[rgba(176,141,87,0.12)] rounded-[2px]" />
      </div>
    </div>
  );
}

