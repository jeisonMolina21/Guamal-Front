import { getTodayBogotaIso } from './formatters';

/**
 * Utility to export tabular data to clean, Excel-compatible CSV files with UTF-8 BOM.
 * Supports Spanish characters, accents, Colombian Pesos, and prevents CSV formula injection.
 */
export function exportToCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const BOM = '\uFEFF';

  const escapeCell = (val: unknown) => {
    if (val === null || val === undefined) return '""';
    let raw = String(val);
    // Guard against Excel formula injection
    if (/^[=+\-@\t\r]/.test(raw)) {
      raw = `'${raw}`;
    }
    const str = raw.replace(/"/g, '""');
    return `"${str}"`;
  };

  const headerLine = headers.map(escapeCell).join(';');
  const dataLines = rows.map((row) => row.map(escapeCell).join(';'));

  const csvContent = BOM + [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${getTodayBogotaIso()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
