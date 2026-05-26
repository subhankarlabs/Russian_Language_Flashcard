export interface Flashcard {
  id: string;
  word: string;
  phonetic: string;
  meaning: string;
  sentence: string;
  sentencePhonetic: string;
  sentenceEnglish: string;
  grammar: string;
  partOfSpeech: {
    en: string;
    ru: string;
  };
  endingChange: {
    en: string;
    ru: string;
  };
  sentenceStructure: {
    en: string;
    ru: string;
  };
}

export interface CardState {
  id: string;
  box: number; // SRS box (1, 2, 3, 4, etc.)
  nextReview: number; // Timestamp (date in epoch MS)
}

export interface InputVocabulary {
  id: string;
  scenario: string;
  word: string;
  phonetic: string;
  meaning: string;
  tag: string;
  sentence: string;
  sentencePhonetic: string;
  sentenceEnglish: string;
  blueprint: string;
}
