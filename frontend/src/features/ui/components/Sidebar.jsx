import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, PlusCircle, LogOut, Home } from 'lucide-react';
import useAuthStore from '../../auth/store/authStore';
import useJournalStore from '../../journals/store/journalStore';

export default function Sidebar() {
  const { logout } = useAuthStore();
  const { createJournal } = useJournalStore();
  const navigate = useNavigate();

  const handleCreateJournal = async () => {
    const name = prompt('What would you like to name your journal?');
    if (name) {
      const journal = await createJournal({ name });
      if (journal) {
        navigate(`/journals/${journal.id}`);
      }
    }
  };

  return (
    <aside className="w-64 bg-white border-r border-stone-200 p-4 flex flex-col shadow-sm">
      <div className="flex items-center gap-2 text-2xl font-serif text-ink-brown mb-8">
        <BookOpen className="w-7 h-7" />
        <span>Journal</span>
      </div>
      
      <nav className="flex-1 space-y-1">
        <Link 
          to="/journals" 
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-stone-100 transition text-stone-700 hover:text-ink-brown"
        >
          <BookOpen size={18} /> All Journals
        </Link>
        
        <button 
          onClick={handleCreateJournal}
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-stone-100 transition text-stone-700 hover:text-ink-brown w-full text-left"
        >
          <PlusCircle size={18} /> New Journal
        </button>
      </nav>

      <div className="border-t border-stone-200 pt-4 mt-4">
        <button 
          onClick={logout} 
          className="flex items-center gap-3 px-4 py-2.5 rounded-lg hover:bg-red-50 text-stone-700 hover:text-red-600 transition w-full"
        >
          <LogOut size={18} /> Logout
        </button>
      </div>
    </aside>
  );
}