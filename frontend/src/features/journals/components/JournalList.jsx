import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import useJournalStore from '../store/journalStore';

export default function JournalList() {
  const { journals, fetchJournals, isLoading, error } = useJournalStore();

  useEffect(() => {
    fetchJournals();
  }, []);

  // ✅ Defensive check for loading
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-stone-500">Loading your journals...</div>
      </div>
    );
  }

  // ✅ Defensive check for error
  if (error) {
    return (
      <div className="bg-red-50 text-red-600 p-4 rounded-lg border border-red-200">
        {error}
      </div>
    );
  }

  // ✅ Ensure journals is always an array before calling .map()
  const journalList = Array.isArray(journals) ? journals : [];

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-serif text-ink-brown">My Journals</h1>
        <span className="text-stone-500 text-sm">{journalList.length} journals</span>
      </div>
      
      {journalList.length === 0 ? (
        <div className="bg-white rounded-xl shadow-page p-12 text-center border border-stone-200">
          <div className="text-6xl mb-4">📓</div>
          <p className="text-stone-500 text-lg">No journals yet</p>
          <p className="text-stone-400 text-sm">Click "New Journal" to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {journalList.map((journal) => (
            <Link 
              key={journal.id} 
              to={`/journals/${journal.id}`}
              className="group"
            >
              <div className="bg-white rounded-xl shadow-page p-6 border border-stone-200 hover:shadow-journal transition-all hover:-translate-y-1 cursor-pointer">
                <div 
                  className="w-full h-32 rounded-lg mb-4 flex items-center justify-center text-white text-3xl"
                  style={{ backgroundColor: journal.coverColor || '#8B7355' }}
                >
                  {journal.type === 'RAP_BOOK' ? '🎤' : '📓'}
                </div>
                <h3 className="font-serif text-lg text-ink-brown group-hover:text-journal-cover transition">
                  {journal.name}
                </h3>
                <div className="flex items-center justify-between mt-1">
                  <p className="text-sm text-stone-500">
                    {journal._count?.pages || 0} pages
                  </p>
                  <span className="text-xs bg-stone-100 px-2 py-1 rounded-full text-stone-600">
                    {journal.type?.replace('_', ' ') || 'Custom'}
                  </span>
                </div>
                <p className="text-xs text-stone-400 mt-2">
                  Updated {new Date(journal.updatedAt).toLocaleDateString()}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}