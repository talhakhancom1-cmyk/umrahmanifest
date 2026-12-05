// Companies whose manifest is the Warda Bas document (or a rebrand of it, like
// Seer Al Mashaer) share one flow: the Arabic location picker, the trip
// number / notes / phone fields, and manifest-sheet import.
export function usesWardaFlow({ name, template_url } = {}) {
  if (/warda|mashaer|مشاعر|وردة/i.test(name || "")) return true;
  return (template_url || "") === "mashaer-warda-bas";
}