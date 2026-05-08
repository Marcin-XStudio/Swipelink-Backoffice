/**
 * Tiny, shared formatters used by every workspace's column defs. Keep them
 * stateless and serializable so they can run in either server or client
 * components.
 */

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const numberFormatter = new Intl.NumberFormat("fr-FR");

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);

  return dateFormatter.format(date);
}

export function formatDateTime(
  value: Date | string | null | undefined,
): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);

  return dateTimeFormatter.format(date);
}

export function formatNumber(value: number | null | undefined): string {
  if (value == null) return "—";

  return numberFormatter.format(value);
}

export function formatPercent(
  value: number | null | undefined,
  digits = 0,
): string {
  if (value == null) return "—";

  return `${value.toFixed(digits)} %`;
}

export function formatYesNo(value: boolean | null | undefined): string {
  if (value == null) return "—";

  return value ? "Oui" : "Non";
}
