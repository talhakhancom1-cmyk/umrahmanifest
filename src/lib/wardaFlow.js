// Companies whose manifest is the Warda Bas document (or a rebrand of it, like
// Seer Al Mashaer) share one flow: the Arabic location picker, the trip
// number / notes / phone fields, and manifest-sheet import.
export function usesWardaFlow({ name, template_url } = {}) {
  if (/warda|mashaer|مشاعر|وردة/i.test(name || "")) return true;
  return (template_url || "") === "mashaer-warda-bas";
}

// Companies that can pull every passenger off a printed manifest sheet (photo
// of the sheet), instead of importing each ID photo one by one.
export function supportsSheetImport(company = {}) {
  if (usesWardaFlow(company)) return true;
  return /anjum|انجم|أنجم/i.test(company.name || "");
}