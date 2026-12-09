/**
 * Fish Audio pronunciation dictionary, sent inline with every Fish request (`pronunciation_dictionary`) when it
 * has rules. Fish reads math names and terms well on its own (checked by ear 2026-12-04: Lagrange, Fermat,
 * eigenvalue, supremum, …), so rules are for what it gets wrong, mostly systems acronyms and kernel names.
 *
 * A rule: { key, value, type, case_sensitive }. `key` is a literal substring of the spoken text (after LEX in
 * speech.mjs), matched case-insensitively unless `case_sensitive`; the longest key wins at a position.
 *   type 'alias'    value = words to say instead ("L R U")
 *   type 'phoneme'  value = CMU Arpabet with stress digits ("M Y UW1 T EH0 K S")
 *
 * Clip names don't include these rules: after changing one, re-record the clips that use the word
 * (`node lectern/tts/gen.mjs --redo '<word>'`). Gemini has no dictionary: a fix it needs too goes into LEX.
 */
export const DICTIONARY = [];
