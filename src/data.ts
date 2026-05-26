import { Flashcard, InputVocabulary } from "./types";
import { rawDataset1 } from "./data_batch1";
import { rawDataset2 } from "./data_batch2";

const rawDataset: InputVocabulary[] = [...rawDataset1, ...rawDataset2];

const translations: Record<string, string> = {
  "Noun": "Существительное",
  "Verb": "Глагол",
  "Adjective": "Прилагательное",
  "Adverb": "Наречие",
  "Pronoun": "Местоимение",
  "Preposition": "Предлог",
  "Interjection": "Междометие",
  "Particle": "Частица",
  "Fem": "Женский род",
  "Masc": "Мужской род",
  "Neut": "Средний род",
  "Common": "Общий род",
  "Singular": "Единственное число",
  "Plural": "Множественное число",
  "Infinitive": "Инфинитив",
  "Perfective": "Совершенный вид",
  "Imperfective": "Несовершенный вид",
  "СВ": "Совершенный вид",
  "НСВ": "Несовершенный вид",
  "Сущ.": "Существительное",
  "Гл.": "Глагол",
  "Прил.": "Прилагательное",
  "Нареч.": "Наречие"
};

function mapToFlashcard(input: InputVocabulary): Flashcard {
  const tag = input.tag || "";
  const blueprint = input.blueprint || "";
  const scenario = input.scenario || "";

  // Extract core parts using a clean regex / parser
  let partOfSpeechEn = "Vocabulary Item";
  let partOfSpeechRu = "Лексическая единица";

  if (tag.includes("Noun") || tag.includes("Сущ.")) {
    partOfSpeechEn = "Noun";
    partOfSpeechRu = "Существительное";
  } else if (tag.includes("Verb") || tag.includes("Гл.")) {
    partOfSpeechEn = "Verb";
    partOfSpeechRu = "Глагол";
  } else if (tag.includes("Adjective") || tag.includes("Прил.")) {
    partOfSpeechEn = "Adjective";
    partOfSpeechRu = "Прилагательное";
  } else if (tag.includes("Adverb") || tag.includes("Нареч.")) {
    partOfSpeechEn = "Adverb";
    partOfSpeechRu = "Наречие";
  } else if (tag.includes("Particle") || tag.includes("Частица")) {
    partOfSpeechEn = "Particle";
    partOfSpeechRu = "Частица";
  } else if (tag.includes("Interjection") || tag.includes("Междометие")) {
    partOfSpeechEn = "Interjection";
    partOfSpeechRu = "Междометие";
  } else if (tag.includes("Pronoun") || tag.includes("Местоимение")) {
    partOfSpeechEn = "Pronoun";
    partOfSpeechRu = "Местоимение";
  }

  const features: string[] = [];
  const featuresRu: string[] = [];

  if (tag.includes("Fem") || tag.includes("ж.р.")) {
    features.push("Feminine");
    featuresRu.push("женский род");
  }
  if (tag.includes("Masc") || tag.includes("м.р.")) {
    features.push("Masculine");
    featuresRu.push("мужской род");
  }
  if (tag.includes("Neut") || tag.includes("ср.р.")) {
    features.push("Neuter");
    featuresRu.push("средний род");
  }
  if (tag.includes("Common") || tag.includes("м.р./ж.р.")) {
    features.push("Common Gender");
    featuresRu.push("общий род");
  }
  if (tag.includes("Singular") || tag.includes("ед.ч.")) {
    features.push("Singular");
    featuresRu.push("единственное число");
  }
  if (tag.includes("Plural") || tag.includes("мн.ч.")) {
    features.push("Plural");
    featuresRu.push("множественное число");
  }
  if (tag.includes("Infinitive") || tag.includes("Инф.")) {
    features.push("Infinitive");
    featuresRu.push("инфинитив");
  }
  if (tag.includes("Perfective") || tag.includes("СВ")) {
    features.push("Perfective");
    featuresRu.push("совершенный вид");
  }
  if (tag.includes("Imperfective") || tag.includes("НСВ")) {
    features.push("Imperfective");
    featuresRu.push("несовершенный вид");
  }

  if (features.length > 0) {
    partOfSpeechEn += ` (${features.join(", ")})`;
  }
  if (featuresRu.length > 0) {
    partOfSpeechRu += ` (${featuresRu.join(", ")})`;
  }

  const cleanTagStr = tag.replace(/[\[\]]/g, "");
  const rulePattern = blueprint.replace(/^Pattern:\s*/, "");

  const endingChangeEn = `Used in the "${scenario}" scenario. Formula block: "${rulePattern}". Russian ending coordinates in gender, case, and number with ${partOfSpeechEn.toLowerCase()} agreement.`;
  const endingChangeRu = `Конструкция в сценарии «${scenario}». Схема: «${rulePattern}». Склонение/спряжение согласуется по роду, числу и падежу для слов класса [${partOfSpeechRu.toLowerCase()}].`;

  const sentenceStructureEn = `Pattern formula: ${rulePattern}`;
  const sentenceStructureRu = `Синтаксическая схема: ${rulePattern}`;

  return {
    id: input.id,
    word: input.word,
    phonetic: input.phonetic,
    meaning: input.meaning,
    sentence: input.sentence,
    sentencePhonetic: input.sentencePhonetic,
    sentenceEnglish: input.sentenceEnglish,
    grammar: `${scenario} | ${cleanTagStr}`,
    partOfSpeech: {
      en: partOfSpeechEn,
      ru: partOfSpeechRu
    },
    endingChange: {
      en: endingChangeEn,
      ru: endingChangeRu
    },
    sentenceStructure: {
      en: sentenceStructureEn,
      ru: sentenceStructureRu
    }
  };
}

export const russianVocabulary: Flashcard[] = rawDataset.map(mapToFlashcard);
