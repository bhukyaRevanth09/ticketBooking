
// Shared settings for the screens feature

export const ROUTES = {
  seats: (screenId) => `/manager/screens/${screenId}/seats`,
};

// Auditorium type
export const SCREEN_TYPES = [
  { value: "standard", label: "Standard" },
  { value: "imax", label: "IMAX" },
  { value: "4dx", label: "4DX" },
  { value: "screenx", label: "ScreenX" },
];

// Projection format
export const PROJECTION_FORMATS = [
  { value: "2d", label: "2D" },
  { value: "3d", label: "3D" },
];

// Projection technology
export const PROJECTION_TECHNOLOGIES = [
  { value: "digital", label: "Digital" },
  { value: "laser", label: "Laser" },
  { value: "imax_laser", label: "IMAX Laser" },
];

// Form fields
export const FIELDS = [
  {
    name: "name",
    label: "Screen name",
    type: "text",
    placeholder: "e.g. Screen 1",
    required: true,
    max: 100,
    full: true,
  },
  {
    name: "screen_type",
    label: "Screen type",
    type: "select",
    options: SCREEN_TYPES,
    default: "standard",
    required: true,
  },
  {
    name: "projection_format",
    label: "Projection format",
    type: "select",
    options: PROJECTION_FORMATS,
    default: "2d",
    required: true,
  },
  {
    name: "projection_technology",
    label: "Projection technology",
    type: "select",
    options: PROJECTION_TECHNOLOGIES,
    default: "digital",
    required: true,
  },
  {
    name: "sound_system",
    label: "Sound system",
    type: "text",
    placeholder: "e.g. Dolby Atmos",
    list: [
      "Dolby Atmos",
      "DTS:X",
      "Dolby Digital 7.1",
      "Stereo",
    ],
    max: 100,
    full: true,
  },
  {
    name: "total_seats",
    label: "Total seats",
    type: "number",
    placeholder: "e.g. 120",
    required: true,
    min: 1,
    max: 5000,
  },
];

// Display labels
export const labelFor = (options, value) =>
  options.find((o) => o.value === value)?.label ?? value ?? "Not set";

export const FILTERS = ["all", "active", "inactive"];

// Accepts [..], { data: [..] } or { screens: [..] }
export const normalizeList = (res) => {
  const data = res?.data ?? res;

  if (Array.isArray(data)) return data;

  return data?.screens ?? [];
};
