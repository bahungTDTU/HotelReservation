export type Language = "vi" | "en";

export const DEFAULT_LANGUAGE: Language = "vi";
export const LANGUAGE_STORAGE_KEY = "preferredLanguage";

export function isLanguage(value: string | null | undefined): value is Language {
  return value === "vi" || value === "en";
}

