import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom'; // ✅ added useNavigate
import { ArrowLeft, PlusCircle, FileText } from 'lucide-react';
import useJournalStore from '../store/journalStore';
import usePageStore from '../../pages/store/pageStore';

export default function JournalView() {
  const { journalId } = useParams();
  const navigate = useNavigate(); // ✅ for navigation after page creation
  const { currentJournal, getJournal, generateIndex } = useJournalStore();
  const { pages, fetchPages, createPage, isLoading } = usePageStore();
  const [showIndex, setShowIndex] = useState(false);
  const [indexEntries, setIndexEntries] = useState([]);

  useEffect(() => {
    if (journalId) {
      getJournal(journalId);
      fetchPages(journalId);
    }
  }, [journalId, getJournal, fetchPages]);

  const handleGenerateIndex = async () => {
    const entries = await generateIndex(journalId);
    if (entries) {
      setIndexEntries(entries);
      setShowIndex(true);
    }
  };

  const handleCreatePage = async () => {
    const page = await createPage(journalId);
    if (page) {
      navigate(`/journals/${journalId}/pages/${page.id}`);
    }
  };

  if (!currentJournal) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-stone-500">Loading journal...</div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link to="/journals" className="text-stone-500 hover:text-ink-brown transition">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-3xl font-serif text-ink-brown">{currentJournal.name}</h1>
        <span className="text-sm bg-stone-100 px-3 py-1 rounded-full text-stone-600">
          {currentJournal.type?.replace('_', ' ')}
        </span>
      </div>

      <div className="flex gap-4 mb-6">
        <button
          onClick={handleCreatePage}
          className="flex items-center gap-2 bg-journal-cover text-white px-4 py-2 rounded-lg hover:bg-opacity-90 transition"
        >
          <PlusCircle size={18} /> New Page
        </button>

        {currentJournal.type === 'RAP_BOOK' && (
          <button
            onClick={handleGenerateIndex}
            className="flex items-center gap-2 bg-stone-700 text-white px-4 py-2 rounded-lg hover:bg-opacity-90 transition"
          >
            <FileText size={18} /> Generate Index
          </button>
        )}
      </div>

      {showIndex && indexEntries.length > 0 && (
        <div className="bg-white rounded-xl shadow-page p-6 border border-stone-200 mb-6">
          <h3 className="font-serif text-lg text-ink-brown mb-4">📑 Index</h3>
          <div className="space-y-2">
            {indexEntries.map((entry, i) => (
              <div key={i} className="flex items-center justify-between border-b border-stone-100 pb-2">
                <span className="text-stone-700">{entry.topic}</span>
                <span className="text-sm text-stone-500">
                  Pages {entry.startPage} - {entry.endPage}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pages.map((page) => (
          <Link
            key={page.id}
            to={`/journals/${journalId}/pages/${page.id}`}
            className="bg-white rounded-xl shadow-page p-4 border border-stone-200 hover:shadow-journal transition"
          >
            <div className="flex items-center justify-between">
              <span className="font-serif text-ink-brown">Page {page.pageNumber}</span>
              <span className="text-xs text-stone-400">
                {new Date(page.date).toLocaleDateString()}
              </span>
            </div>
            <p className="text-sm text-stone-500 mt-2 line-clamp-2">
              {page.content?.text?.substring(0, 100) || 'Empty page'}
            </p>
            {page.wordCount > 0 && (
              <p className="text-xs text-stone-400 mt-1">{page.wordCount} words</p>
            )}
          </Link>
        ))}
      </div>

      {pages.length === 0 && (
        <div className="bg-white rounded-xl shadow-page p-12 text-center border border-stone-200">
          <div className="text-4xl mb-4">📄</div>
          <p className="text-stone-500">No pages yet</p>
          <p className="text-stone-400 text-sm">Create your first page to start writing</p>
        </div>
      )}
    </div>
  );
}