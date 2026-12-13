import { tools } from "./catalog";
const valid = new Set<string>(tools.map((tool) => tool.id));
export function readToolIds(key: "lubo-favourites" | "lubo-recent"): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(value)
      ? [
          ...new Set(
            value.filter(
              (id): id is string => typeof id === "string" && valid.has(id),
            ),
          ),
        ].slice(0, tools.length)
      : [];
  } catch {
    return [];
  }
}
export function writeToolIds(
  key: "lubo-favourites" | "lubo-recent",
  ids: string[],
): boolean {
  try {
    localStorage.setItem(
      key,
      JSON.stringify(
        [...new Set(ids.filter((id) => valid.has(id)))].slice(0, tools.length),
      ),
    );
    return true;
  } catch {
    return false;
  }
}
