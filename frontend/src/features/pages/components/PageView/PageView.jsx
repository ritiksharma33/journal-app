import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Stage, Layer, Rect, Text, Circle, Line } from 'react-konva';
import usePageStore from '../../store/pageStore';
import useJournalStore from '../../../journals/store/journalStore';

export default function PageView() {
  const { journalId, pageId } = useParams();
  const navigate = useNavigate();
  const { currentPage, getPage, updatePageContent, isLoading } = usePageStore();
  const { currentJournal, getJournal } = useJournalStore();
  const [text, setText] = useState('');
  const stageRef = useRef(null);

  // Load page and journal data
  useEffect(() => {
    if (pageId) {
      getPage(pageId);
    }
    if (journalId) {
      getJournal(journalId);
    }
  }, [pageId, journalId]);

  // Extract text from page content
  useEffect(() => {
    if (currentPage?.content?.text) {
      setText(currentPage.content.text);
    } else if (currentPage?.content?.blocks) {
      const blocksText = currentPage.content.blocks
        .filter(b => b.type === 'text')
        .map(b => b.text)
        .join('\n');
      setText(blocksText);
    }
  }, [currentPage]);

  // Handle text changes
  const handleTextChange = (e) => {
    const newText = e.target.value;
    setText(newText);
    
    // Auto-save with debounce
    if (currentPage) {
      const content = { ...currentPage.content, text: newText };
      updatePageContent(currentPage.id, content);
    }
  };

  if (isLoading || !currentPage) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-stone-500">Loading page...</div>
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
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-400">
            {new Date(currentPage.date).toLocaleDateString()}
          </span>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="flex-1 bg-stone-200 rounded-xl p-4 flex items-center justify-center shadow-inner">
        <div className="bg-paper-cream rounded-lg shadow-journal relative" style={{
          width: '800px',
          height: '1050px',
          maxWidth: '95%',
          maxHeight: '90%',
          aspectRatio: '800/1050'
        }}>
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
              
              {/* Paper Texture Overlay (subtle) */}
              <Rect
                x={0}
                y={0}
                width={800}
                height={1050}
                fill="#f5f0e8"
                opacity={0.5}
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

              {/* Text Input Layer */}
              {text !== undefined && (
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
              )}
            </Layer>
          </Stage>

          {/* Text Editor Overlay (for typing) - positioned absolutely on top */}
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
            onClick={() => navigate(`/journals/${journalId}/pages/${currentPage.pageNumber - 1}`)}
            className="hover:text-ink-brown transition disabled:opacity-30"
            disabled={currentPage.pageNumber <= 1}
          >
            ← Previous
          </button>
          <button 
            onClick={() => navigate(`/journals/${journalId}/pages/${currentPage.pageNumber + 1}`)}
            className="hover:text-ink-brown transition"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}