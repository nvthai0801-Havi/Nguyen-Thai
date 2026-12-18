import { SavedWordRecord, ShadowingLine } from '../types';

export type ScriptActor = 'user' | 'ai';

export interface DialogueScriptLine {
  index: number;
  actor: ScriptActor;
  line: ShadowingLine;
}

export interface DialogueScriptSummary {
  items: DialogueScriptLine[];
  userSpeakerLabel: string;
  aiSpeakerLabel: string;
  userLineCount: number;
  aiLineCount: number;
}

function normalizeToken(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function speakerMatchesRole(speaker: string, roleLabel: string): number {
  const s = normalizeToken(speaker);
  const r = normalizeToken(roleLabel);
  if (!s || !r) return 0;
  if (s === r) return 100;
  if (r.includes(s)) return 80;
  const sTokens = s.split(' ').filter((t) => t.length >= 2);
  const rTokens = new Set(r.split(' ').filter((t) => t.length >= 2));
  let hits = 0;
  for (const token of sTokens) {
    if (rTokens.has(token)) hits += 1;
  }
  return hits > 0 ? 40 + hits * 15 : 0;
}

export function buildDialogueScript(
  lines: ShadowingLine[],
  userRole: string,
  aiRole: string,
  rolesSwapped = false,
  openingAiLine = '',
): DialogueScriptSummary {
  if (!Array.isArray(lines) || lines.length === 0) {
    return {
      items: [],
      userSpeakerLabel: rolesSwapped ? aiRole : userRole,
      aiSpeakerLabel: rolesSwapped ? userRole : aiRole,
      userLineCount: 0,
      aiLineCount: 0,
    };
  }

  const orderedSpeakers: string[] = [];
  const speakerKeys: string[] = [];
  for (const l of lines) {
    const label = (l.speaker || '').trim() || 'Speaker';
    const key = label.toLowerCase();
    if (!speakerKeys.includes(key)) {
      speakerKeys.push(key);
      orderedSpeakers.push(label);
    }
  }

  let defaultUserKey = '';
  let defaultAiKey = '';

  const youIdx = speakerKeys.findIndex((k) => k === 'you' || k === 'learner' || k === 'student');
  if (youIdx >= 0) {
    defaultUserKey = speakerKeys[youIdx];
    defaultAiKey = speakerKeys.find((k) => k !== defaultUserKey) || speakerKeys[0];
  } else if (speakerKeys.length === 1) {
    defaultUserKey = speakerKeys[0];
    defaultAiKey = speakerKeys[0];
  } else {
    const firstKey = speakerKeys[0];
    const secondKey = speakerKeys[1];
    const s0UserScore = speakerMatchesRole(orderedSpeakers[0], userRole);
    const s0AiScore = speakerMatchesRole(orderedSpeakers[0], aiRole);
    const s1UserScore = speakerMatchesRole(orderedSpeakers[1], userRole);
    const s1AiScore = speakerMatchesRole(orderedSpeakers[1], aiRole);

    const assignFirstAsAi = s0AiScore + s1UserScore;
    const assignFirstAsUser = s0UserScore + s1AiScore;

    if (assignFirstAsAi > assignFirstAsUser) {
      defaultAiKey = firstKey;
      defaultUserKey = secondKey;
    } else if (assignFirstAsUser > assignFirstAsAi) {
      defaultUserKey = firstKey;
      defaultAiKey = secondKey;
    } else if (
      openingAiLine &&
      lines[0]?.en &&
      openingAiLine.trim().toLowerCase().slice(0, 24) === lines[0].en.trim().toLowerCase().slice(0, 24)
    ) {
      defaultAiKey = firstKey;
      defaultUserKey = secondKey;
    } else {
      defaultAiKey = firstKey;
      defaultUserKey = secondKey;
    }
  }

  const activeUserKey = rolesSwapped ? defaultAiKey : defaultUserKey;
  const activeAiKey = rolesSwapped ? defaultUserKey : defaultAiKey;

  const items: DialogueScriptLine[] = lines.map((line, index) => {
    const key = ((line.speaker || '').trim() || 'Speaker').toLowerCase();
    let actor: ScriptActor;
    if (speakerKeys.length === 1) {
      actor = index % 2 === (rolesSwapped ? 0 : 1) ? 'user' : 'ai';
    } else if (key === activeUserKey) {
      actor = 'user';
    } else if (key === activeAiKey) {
      actor = 'ai';
    } else {
      actor = index % 2 === 0 ? 'ai' : 'user';
    }
    return { index, actor, line };
  });

  const userSpeakerLabel =
    orderedSpeakers.find((s) => s.toLowerCase() === activeUserKey) ||
    (rolesSwapped ? aiRole : userRole);
  const aiSpeakerLabel =
    orderedSpeakers.find((s) => s.toLowerCase() === activeAiKey) ||
    (rolesSwapped ? userRole : aiRole);

  return {
    items,
    userSpeakerLabel,
    aiSpeakerLabel,
    userLineCount: items.filter((it) => it.actor === 'user').length,
    aiLineCount: items.filter((it) => it.actor === 'ai').length,
  };
}

export function collectConsecutiveAiLines(
  scriptItems: DialogueScriptLine[],
  startIndex: number,
): {
  aiItems: DialogueScriptLine[];
  nextUserIndex: number | null;
  completed: boolean;
} {
  const aiItems: DialogueScriptLine[] = [];
  let cursor = Math.max(0, startIndex);

  while (cursor < scriptItems.length && scriptItems[cursor].actor === 'ai') {
    aiItems.push(scriptItems[cursor]);
    cursor += 1;
  }

  if (cursor >= scriptItems.length) {
    return { aiItems, nextUserIndex: null, completed: true };
  }

  return { aiItems, nextUserIndex: cursor, completed: false };
}

export function normalizeDialogueSaveKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isDialogueLineSaved(savedWords: SavedWordRecord[] | undefined, lineEn: string): boolean {
  if (!savedWords || savedWords.length === 0) return false;
  const key = normalizeDialogueSaveKey(lineEn);
  if (!key) return false;
  return savedWords.some((item) => normalizeDialogueSaveKey(item.word) === key);
}

export function buildSavedDialogueEntry(
  line: ShadowingLine,
  sourceTitle: string,
): Omit<SavedWordRecord, 'id'> {
  const cleanEn = (line.en || '').trim().slice(0, 500);
  const cleanVi = (line.vi || '').trim().slice(0, 500) || cleanEn;
  const cleanIpa = (line.ipa || '').trim().slice(0, 500);
  const cleanSpeaker = (line.speaker || '').trim();
  const posLabel = cleanSpeaker ? `câu thoại mẫu · ${cleanSpeaker}`.slice(0, 60) : 'câu thoại mẫu';
  const contextLabel = `${sourceTitle}${cleanSpeaker ? ` (${cleanSpeaker})` : ''}`.slice(0, 500);
  const noteLabel = line.focusPhoneme ? `Trọng tâm phát âm: ${line.focusPhoneme}`.slice(0, 500) : '';

  return {
    word: cleanEn,
    ipa: cleanIpa,
    partOfSpeech: posLabel,
    meaningVi: cleanVi,
    exampleEn: contextLabel,
    exampleVi: noteLabel,
  };
}
