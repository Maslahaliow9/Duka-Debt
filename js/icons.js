// Line icons used across the app.
const ICON_PATHS = {
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-4 3-6 6.500-6s5.900 2 6.500 6M16 4.8a3.500 3.500 0 010 6.400M18.500 14.500c1.700.9 2.700 2.800 3 5.500"/>',
  group: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M14.800 9.300c-.5-.9-1.500-1.400-2.800-1.400-1.600 0-2.700.8-2.700 2 0 2.900 5.600 1.400 5.600 4.200 0 1.200-1.200 2-2.900 2-1.400 0-2.500-.6-3-1.600"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19"/>',
  moon: '<path d="M20 14.500A8.500 8.500 0 019.500 4a8.500 8.500 0 1010.500 10.500z"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM13.500 6.500l4 4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  phone: '<path d="M6 3h3l2 5-2.500 1.500a11 11 0 006 6L16 13l5 2v3a3 3 0 01-3 3A15 15 0 013 6a3 3 0 013-3z"/>',
  down: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
};
function icon(name) {
  return `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name]}</svg>`;
}
