export type CsvCell = string | number | null | undefined;

/**
 * Builds CSV text. Cells that start with = + - @ (or a tab/CR) get a leading apostrophe so a
 * spreadsheet never runs user-supplied text as a formula ("CSV injection").
 */
export function toCsv(rows: CsvCell[][]): string {
  const cell = (value: CsvCell): string => {
    if (value === null || value === undefined) return '';
    let text = String(value);
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(cell).join(',')).join('\r\n');
}
