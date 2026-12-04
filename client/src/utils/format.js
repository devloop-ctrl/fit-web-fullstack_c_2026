// ============================================================
// format.js: small helpers for showing data on the pages
// ============================================================

// A date as text for tables, using the browser's language settings (e.g. "12/4/2026")
export const showDate = (value) => (value ? new Date(value).toLocaleDateString() : '-');

// A date for <input type="date">, which needs "YYYY-MM-DD" in the user's own time zone
export const toInputDate = (value) => {
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};

// Today's date for <input type="date">
export const today = () => toInputDate(Date.now());

// Short invoice number from the last 6 characters of the MongoDB _id
export const invoiceNumber = (bill) => `INV-${bill._id.slice(-6).toUpperCase()}`;

// A bill's items as one line, e.g. "Black Tee ×2, White Tee ×1"
export const formatItems = (items) => items.map((item) => `${item.title} ×${item.qty}`).join(', ');
