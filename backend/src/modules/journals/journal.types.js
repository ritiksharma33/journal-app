const JOURNAL_TYPES = {
  DAILY_DIARY: 'DAILY_DIARY',
  RAP_BOOK: 'RAP_BOOK',
  FREE_THOUGHT: 'FREE_THOUGHT',
  IDEA_DUMP: 'IDEA_DUMP',
  TRAVEL_LOG: 'TRAVEL_LOG',
  DREAM_JOURNAL: 'DREAM_JOURNAL',
  TASK_JOURNAL: 'TASK_JOURNAL',
  CUSTOM: 'CUSTOM'
};

const DEFAULT_JOURNAL_CONFIG = {
  [JOURNAL_TYPES.DAILY_DIARY]: {
    paperType: 'cream_aged',
    defaultPen: 'fountain_black',
    handwritingFont: 'messy_morning',
    coverColor: '#8B7355',
    features: ['date_stamp', 'mood_tracker', 'weather_log']
  },
  [JOURNAL_TYPES.RAP_BOOK]: {
    paperType: 'grid',
    defaultPen: 'bold_marker',
    handwritingFont: 'bold_marker',
    coverColor: '#1a1a2e',
    features: ['rhyme_assistant', 'bar_counter', 'punchline_highlighter']
  },
  [JOURNAL_TYPES.FREE_THOUGHT]: {
    paperType: 'blank',
    defaultPen: 'pencil',
    handwritingFont: 'pencil_graphite',
    coverColor: '#f5f0e8',
    features: ['mind_map', 'word_cloud']
  },
  [JOURNAL_TYPES.IDEA_DUMP]: {
    paperType: 'blank',
    defaultPen: 'pencil',
    handwritingFont: 'pencil_graphite',
    coverColor: '#e8e0d0',
    features: ['quick_capture', 'tagging']
  },
  [JOURNAL_TYPES.TRAVEL_LOG]: {
    paperType: 'watercolor',
    defaultPen: 'fountain_black',
    handwritingFont: 'neat_architect',
    coverColor: '#2d5a3d',
    features: ['geo_tagging', 'stamp_collection', 'route_drawing']
  },
  [JOURNAL_TYPES.DREAM_JOURNAL]: {
    paperType: 'dark_navy',
    defaultPen: 'glowing_ink',
    handwritingFont: 'dreamy_script',
    coverColor: '#0f0e17',
    features: ['lucidity_tracker', 'dream_analysis']
  },
  [JOURNAL_TYPES.TASK_JOURNAL]: {
    paperType: 'lined',
    defaultPen: 'fountain_black',
    handwritingFont: 'neat_architect',
    coverColor: '#2c3e50',
    features: ['checklists', 'priority_tracking', 'due_dates']
  }
};

const isValidJournalType = (type) => {
  return Object.values(JOURNAL_TYPES).includes(type);
};

module.exports = {
  JOURNAL_TYPES,
  DEFAULT_JOURNAL_CONFIG,
  isValidJournalType
};