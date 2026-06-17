import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Stage, Layer, Rect, Text } from 'react-konva';
import usePageStore from '../../store/pageStore';
import useJournalStore from '../../../journals/store/journalStore';

export default function PageView() {
  const { journalId, pageId } = useParams();
  const navigate = useNavigate();
  const { currentPage, getPage, updatePageContent, isLoading } = usePageStore();
  const { currentJournal, getJournal } = useJournalStore();
  const [text, setText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState('');
  const stageRef = useRef(null);
  const debounceRef = useRef(null);
  const isInitialLoad = useRef(true);

  // ✅ Load page only once when pageId changes
  useEffect(() => {
    let mounted = true;
    
    const loadPage = async () => {
      if (pageId) {
        const result = await getPage(pageId);
        if (result && mounted) {
          const contentText = result.content?.text || '';
          setText(contentText);
        }
      }
      if (journalId) {
        await getJournal(journalId);
      }
    };
    
    loadPage();
    
    return () => {
      mounted = false;
    };
  }, [pageId]); // ✅ ONLY depends on pageId – NOT currentPage

  // ✅ Handle text changes with proper debounce
  const handleTextChange = (e) => {
    const newText = e.target.value;
    setText(newText);
    setSaveStatus('typing...');

    // Clear existing timeout
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // ✅ Save after 800ms (longer debounce for stability)
    debounceRef.current = setTimeout(async () => {
      if (currentPage && newText !== currentPage.content?.text) {
        setIsSaving(true);
        setSaveStatus('saving...');
        try {
          await updatePageContent(currentPage.id, { text: newText });
          setSaveStatus('saved ✓');
          setTimeout(() => setSaveStatus(''), 2000);
        } catch (error) {
          setSaveStatus('failed!');
          console.error('Save error:', error);
        } finally {
          setIsSaving(false);
        }
      }
    }, 800);
  };

  // Cleanup
  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  // ✅ Navigate to previous/next page
  const goToPage = useCallback(async (direction) => {
    if (!currentPage) return;
    
    const pageNumber = direction === 'prev' 
      ? currentPage.pageNumber - 1 
      : currentPage.pageNumber + 1;
    
    if (pageNumber < 1) return;
    
    try {
      // ✅ Use navigate to go to page by number
      const result = await getPage(pageId); // temporarily stays on same page
      // Navigate to the new page ID
      // You might need to fetch the page ID by number from your API
      // For now, we'll navigate by page number using the route
      navigate(`/journals/${journalId}/pages/${pageNumber}`);
    } catch (error) {
      console.error('Navigation error:', error);
    }
  }, [currentPage, journalId, navigate]);

  // Loading state
  if (isLoading || !currentPage) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-stone-500">📖 Loading page...</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(`/journals/${journalId}`)}
            className="text-stone-500 hover:text-ink-brown transition"
          >
            ← Back
          </button>
          <h2 className="text-xl font-serif text-ink-brown">
            {currentJournal?.name}
          </h2>
          <span className="text-sm text-stone-400">
            Page {currentPage.pageNumber}
          </span>
          <span className="text-xs text-stone-400">
            {saveStatus && (
              <span className={`ml-2 ${saveStatus === 'saved ✓' ? 'text-green-600' : 'text-stone-400'}`}>
                {saveStatus}
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-400">
            {new Date(currentPage.date).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="flex-1 bg-stone-200 rounded-xl p-4 flex items-center justify-center shadow-inner">
        <div
          className="bg-paper-cream rounded-lg shadow-journal relative"
          style={{
            width: '800px',
            height: '1050px',
            maxWidth: '95%',
            maxHeight: '90%',
            aspectRatio: '800/1050'
          }}
        >
          <Stage
            ref={stageRef}
            width={800}
            height={1050}
            className="rounded-lg"
          >
            <Layer>
              {/* Paper Background */}
              <Rect
                x={0}
                y={0}
                width={800}
                height={1050}
                fill="#f5f0e8"
                cornerRadius={2}
              />
              
              {/* Paper Texture Overlay */}
              <Rect
                x={0}
                y={0}
                width={800}
                height={1050}
                fill="#f5f0e8"
                opacity={0.3}
              />

              {/* Page Number (bottom) */}
              <Text
                x={380}
                y={1000}
                text={`— ${currentPage.pageNumber} —`}
                fontSize={12}
                fill="#999"
                fontFamily="serif"
                width={40}
              />

              {/* Date Stamp (top right) */}
              <Text
                x={650}
                y={30}
                text={new Date(currentPage.date).toLocaleDateString('en-US', {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}
                fontSize={14}
                fill="#8B7355"
                fontFamily="serif"
                opacity={0.6}
              />

              {/* Journal Type Badge */}
              {currentJournal?.type && (
                <Text
                  x={30}
                  y={30}
                  text={currentJournal.type.replace('_', ' ')}
                  fontSize={12}
                  fill="#aaa"
                  fontFamily="serif"
                  opacity={0.5}
                />
              )}

              {/* Text Rendering */}
              <Text
                x={60}
                y={80}
                text={text || 'Start writing...'}
                fontSize={22}
                fill="#1a1a1a"
                fontFamily="'Caveat', cursive"
                width={680}
                lineHeight={1.8}
                wrap="word"
              />
            </Layer>
          </Stage>

          {/* Text Editor Overlay */}
          <div className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            <textarea
              className="w-full h-full bg-transparent p-12 text-transparent caret-ink-brown pointer-events-auto resize-none outline-none font-handwriting text-2xl leading-relaxed"
              style={{
                fontFamily: "'Caveat', cursive",
                fontSize: '22px',
                lineHeight: '1.8',
                paddingTop: '80px',
                paddingLeft: '60px',
                paddingRight: '60px',
                paddingBottom: '60px'
              }}
              value={text}
              onChange={handleTextChange}
              placeholder="Start writing your diary entry..."
              autoFocus
            />
          </div>
        </div>
      </div>

      {/* Page Info Footer */}
      <div className="flex items-center justify-between mt-4 text-xs text-stone-400">
        <span>{currentPage.wordCount || 0} words</span>
        <div className="flex gap-4">
          <button
            onClick={() => goToPage('prev')}
            className="hover:text-ink-brown transition disabled:opacity-30"
            disabled={currentPage.pageNumber <= 1}
          >
            ← Previous
          </button>
          <button
            onClick={() => goToPage('next')}
            className="hover:text-ink-brown transition"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}