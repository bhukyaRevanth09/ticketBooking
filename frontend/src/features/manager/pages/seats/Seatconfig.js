// Shared settings and helpers for the seats feature (matches the `seats` table).
// Prices are NOT stored on seats. They live in show_category_prices, per show.

export const SEAT_TYPES = [
  { value: "regular", label: "Regular" },
  { value: "premium", label: "Premium" },
  { value: "recliner", label: "Recliner" },
];

export const LIMITS = { rows: 100, perRow: 100, perRequest: 500 };

export const labelFor = (value) =>
  SEAT_TYPES.find((t) => t.value === value)?.label ?? value;

// Row names are 1 to 3 letters (A, B ... Z, AA ...)
export const isValidRow = (v) => /^[A-Za-z]{1,3}$/.test(String(v).trim());

// 0 -> A, 25 -> Z, 26 -> AA
export const rowName = (index) => {
  let n = index + 1;
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

// A -> 0, Z -> 25, AA -> 26
export const rowIndex = (name) =>
  String(name)
    .toUpperCase()
    .split("")
    .reduce((acc, c) => acc * 26 + (c.charCodeAt(0) - 64), 0) - 1;

// Accepts snake_case (database) or camelCase keys
export const normalizeSeat = (s) => ({
  id: s.id,
  row: String(s.seat_row ?? s.seatRow ?? "").toUpperCase(),
  number: Number(s.seat_number ?? s.seatNumber),
  label:
    s.seat_label ??
    s.seatLabel ??
    `${s.seat_row ?? s.seatRow}${s.seat_number ?? s.seatNumber}`,
  type: s.seat_type ?? s.seatType,
  status: s.status,
  // walkway (walking gap) right after this seat: gap_after TINYINT(1)
  gapAfter: Boolean(Number(s.gap_after ?? s.gapAfter ?? 0)),
});

// Accepts [..], { data: [..] } or { seats: [..] }
export const normalizeList = (res) => {
  const data = res?.data ?? res;
  const list = Array.isArray(data) ? data : data?.seats ?? [];
  return list.map(normalizeSeat);
};

const compareRows = (a, b) => a.length - b.length || a.localeCompare(b);

// [{ row: "A", seats: [...] }, ...] sorted for display
export const groupByRow = (seats) => {
  const map = new Map();
  seats.forEach((s) => {
    if (!map.has(s.row)) map.set(s.row, []);
    map.get(s.row).push(s);
  });
  return [...map.keys()]
    .sort(compareRows)
    .map((row) => ({ row, seats: map.get(row).sort((a, b) => a.number - b.number) }));
};

// Seat numbers that have a walkway right after them
export const getGapNumbers = (seats) =>
  [...new Set(seats.filter((s) => s.gapAfter).map((s) => s.number))].sort((a, b) => a - b);

// "5, 10" -> [5, 10]
export const parseNumberList = (text) =>
  String(text ?? "").split(/[,\s]+/).filter(Boolean).map(Number);

// Block of seats between walkways: use on the customer booking page.
// Seats in different blocks are NOT next to each other.
export const blockOf = (number, gapNumbers) => gapNumbers.filter((g) => g < number).length;
export const areTogether = (a, b, gapNumbers) => blockOf(a, gapNumbers) === blockOf(b, gapNumbers);

// Every seat number used by any row becomes a column.
export const buildColumns = (rows, gapNumbers = []) => {
  const gapSet = new Set(gapNumbers);
  const nums = [...new Set(rows.flatMap((r) => r.seats.map((s) => s.number)))].sort((a, b) => a - b);
  const cols = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) cols.push({ aisle: true, count: n - nums[i - 1] - 1, key: `aisle-${n}` });
    cols.push({ number: n, key: `n-${n}`, walkwayAfter: gapSet.has(n) && i < nums.length - 1 });
  });
  return cols;
};

// Category label when every seat in the row has the same non-regular category
export const rowTag = (seats) => {
  const types = new Set(seats.map((s) => s.type));
  if (types.size !== 1) return null;
  const [t] = types;
  return t === "regular" ? null : labelFor(t);
};

// Row letters skipped between two rows (A -> C skips 1): drawn as a cross aisle
export const skippedRows = (prevRow, row) =>
  prevRow ? Math.max(rowIndex(row) - rowIndex(prevRow) - 1, 0) : 0;

// "A-E=regular, F-J=premium" -> { tiers: [{from, to, type}] } or { error }
export function parseTypeTiers(text) {
  const tiers = [];
  const parts = String(text).split(",").map((p) => p.trim()).filter(Boolean);
  for (const part of parts) {
    const m = /^([A-Za-z]{1,3})\s*-\s*([A-Za-z]{1,3})\s*[=:]\s*([A-Za-z]+)$/.exec(part);
    const type = m?.[3].toLowerCase();
    if (!m || !SEAT_TYPES.some((t) => t.value === type))
      return { error: `"${part}" is not valid. Use A-E=regular, F-J=premium.` };
    const from = rowIndex(m[1].toUpperCase());
    const to = rowIndex(m[2].toUpperCase());
    if (to < from) return { error: `In "${part}" the last row comes before the first row.` };
    tiers.push({ from, to, type });
  }
  return { tiers };
}

export const tierType = (tiers, row) => {
  const i = rowIndex(row);
  return tiers.find((t) => i >= t.from && i <= t.to)?.type;
};