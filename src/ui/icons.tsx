/**
 * Tide line icons: one consistent 24px set, 1.6 stroke, round caps and joins.
 * Each value is SVG inner markup drawn with currentColor.
 */
const I: Record<string, string> = {
  // flow
  drop: '<path d="M12 3.5c3 4 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.7C6.5 10.5 9 7.5 12 3.5Z"/>',
  drop1: '<path d="M12 6c2.2 2.9 4 5.1 4 7.4a4 4 0 0 1-8 0C8 11.1 9.8 8.9 12 6Z"/>',
  drop2: '<path d="M12 3.5c3 4 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.7C6.5 10.5 9 7.5 12 3.5Z"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4"/>',
  drop3: '<path d="M12 3.5c3 4 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.7C6.5 10.5 9 7.5 12 3.5Z" fill="currentColor" fill-opacity=".22"/><path d="M9.5 14.5a2.6 2.6 0 0 0 2.5 2.4"/>',
  wave: '<path d="M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  dot: '<circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/>',
  dots: '<circle cx="8" cy="9" r="1.4"/><circle cx="15" cy="8" r="1.1"/><circle cx="11" cy="14" r="1.6"/><circle cx="16.5" cy="15.5" r="1.2"/>',
  circle: '<circle cx="12" cy="12" r="6.5"/>',
  alert: '<path d="M12 4 21 19.5H3Z"/><path d="M12 10v4.2M12 17h.01"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  between: '<path d="M4 18h4M16 18h4"/><path d="M12 8c1.4 1.9 2.5 3.2 2.5 4.6a2.5 2.5 0 0 1-5 0c0-1.4 1.1-2.7 2.5-4.6Z"/>',
  // pain
  bolt: '<path d="M13 3 5.5 13.5H11L10 21l7.5-10.5H12Z"/>',
  cramp: '<path d="M5 12c1.5-3 3-3 4.5 0s3 3 4.5 0 3-3 4.5 0"/><path d="M6 17.5h12"/><path d="M8 6.5h8"/>',
  back: '<path d="M12 3v18"/><path d="M9 6h6M9 10h6M9 14h6M9 18h6"/>',
  head: '<circle cx="12" cy="11" r="6.5"/><path d="M9 21v-3.5M15 21v-3.5"/><path d="M8.5 8.5 11 10M15.5 8.5 13 10"/>',
  migraine: '<circle cx="11" cy="12" r="6.5"/><path d="m17.5 4.5-2 3.5h3l-2 3.5"/>',
  breast: '<path d="M4 9c0 4 3 7 6 7s5-2 5-5"/><path d="M20 9c0 4-2 6-4 7"/><circle cx="10" cy="11.5" r=".9" fill="currentColor"/>',
  joint: '<circle cx="12" cy="12" r="2.6"/><path d="M5 5l5.2 5.2M13.8 13.8 19 19"/><path d="M4 8V4h4M20 16v4h-4"/>',
  pelvic: '<path d="M5 6c0 7 3 11 7 11s7-4 7-11"/><path d="M9 9.5a3 3 0 0 0 6 0"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>',
  // energy
  battery: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/><path d="M6 10.5v3M9 10.5v3"/>',
  battery0: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/>',
  battery1: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/><path d="M6 10.5v3"/>',
  battery2: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/><path d="M6 10.5v3M9 10.5v3"/>',
  battery3: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/><path d="M6 10.5v3M9 10.5v3M12 10.5v3"/>',
  battery4: '<rect x="3" y="7.5" width="16" height="9" rx="2.2"/><path d="M21 10.5v3"/><path d="M6 10.5v3M9 10.5v3M12 10.5v3M15 10.5v3"/>',
  // mind
  mind: '<path d="M9 20v-3.2A6.5 6.5 0 1 1 18.5 11c0 1-.2 1.6.8 2.8l.7.9-1.8.7v1.8a1.8 1.8 0 0 1-1.8 1.8H14V20"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14Z"/><path d="M5 19 13 11"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  anxious: '<path d="M3 12h3l2-5 3 10 3-8 2 3h5"/>',
  thorn: '<path d="M4 20 20 4"/><path d="m8 16-3-1M12 12l-1-3.5M16 8l3 .5M10 14l3.5 1"/>',
  cloud: '<path d="M7.5 18.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.5 3.3 3.3 0 0 1-.6 6.5Z"/>',
  tear: '<path d="M12 4c2.6 3.5 4.5 6 4.5 8.7a4.5 4.5 0 0 1-9 0C7.5 10 9.4 7.5 12 4Z"/><path d="M5 20h14"/>',
  fog: '<path d="M4 9h11M7 13h13M4 17h9"/><path d="M17 17h3"/>',
  waves: '<path d="M3 10c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
  flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4.5-4-6.5-4.5-11-2.5 2-3 4.5-2.5 6.5-1.3-.6-2-1.8-2.2-3C6.9 9.4 6 11.7 6 15a6 6 0 0 0 6 6Z"/>',
  // sleep
  moon: '<path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10Z"/>',
  moonHalf: '<path d="M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10Z"/><path d="M15 4l.6 1.4L17 6l-1.4.6L15 8l-.6-1.4L13 6l1.4-.6Z"/>',
  moonCloud: '<path d="M15.5 4.5a5 5 0 0 0 4 7.5"/><path d="M6.5 19.5a3.5 3.5 0 0 1-.3-7 4.7 4.7 0 0 1 9 1.2 3 3 0 0 1-.4 5.8Z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>',
  droplets: '<path d="M8 4c2 2.6 3.4 4.4 3.4 6.2a3.4 3.4 0 0 1-6.8 0C4.6 8.4 6 6.6 8 4Z"/><path d="M16.5 10c1.6 2 2.8 3.5 2.8 5a2.8 2.8 0 0 1-5.6 0c0-1.5 1.2-3 2.8-5Z"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/>',
  // body
  body: '<circle cx="12" cy="5" r="2.2"/><path d="M12 8v7M7 10.5h10M9.5 21l2.5-6 2.5 6"/>',
  heartbeat: '<path d="M20.4 6.6a4.8 4.8 0 0 0-8.4-1 4.8 4.8 0 0 0-8.4 1C2.4 10.4 6 14.5 12 19.5c2.5-2 4.5-4 5.9-5.7"/><path d="M3 12h4l1.5-2.5L11 15l2-4 1.2 1H21"/>',
  bloat: '<ellipse cx="12" cy="13" rx="7" ry="6"/><path d="M12 7V4M9 4h6"/>',
  spiral: '<path d="M12 12a1.5 1.5 0 1 1 1.5 1.5A3 3 0 1 1 16.5 10.5a4.5 4.5 0 1 1-4.5-4.5 6 6 0 1 1-6 6"/>',
  itch: '<path d="M5 8c1.5-1.5 3-1.5 4.5 0M14.5 8c1.5-1.5 3-1.5 4.5 0M5 14c1.5-1.5 3-1.5 4.5 0M14.5 14c1.5-1.5 3-1.5 4.5 0M9.5 19c1.5-1.5 3-1.5 4.5 0"/>',
  ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5.5 1.6"/><path d="M10 9.5a2 2 0 0 1 4 0"/><path d="M19.5 7c.8 1.3.8 3.7 0 5M21.5 5.5c1.5 2.3 1.5 6.7 0 9"/>',
  cookie: '<path d="M20.5 12A8.5 8.5 0 1 1 12 3.5a3 3 0 0 0 3.5 3.5 3 3 0 0 0 5 5Z"/><circle cx="9" cy="10" r=".9" fill="currentColor"/><circle cx="14" cy="15" r=".9" fill="currentColor"/><circle cx="9" cy="15.5" r=".9" fill="currentColor"/>',
  nausea: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 10h.01M15.5 10h.01"/><path d="M8 16c1.3-1 2.6-1 4 0s2.7 1 4 0"/>',
  snow: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="m9.5 4.5 2.5 2 2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
  // skin
  sparkle: '<path d="M12 3c.8 4.5 2.5 6.2 7 7-4.5.8-6.2 2.5-7 7-.8-4.5-2.5-6.2-7-7 4.5-.8 6.2-2.5 7-7Z"/><path d="M19 16v4M17 18h4"/>',
  crack: '<path d="M4 6h16v12H4Z"/><path d="m9 6 2 4-2.5 3 2 5M15 18l-1.5-3.5 2-2.5"/>',
  hair: '<path d="M6 20c0-8 2-15 6-16M12 4c4 1 6 8 6 16"/><path d="M9.5 20c0-6 1-10 2.5-12M14.5 20c0-6-1-10-2.5-12"/>',
  // sex
  heart: '<path d="M12 19.5C6 14.5 2.5 10.6 3.6 6.6a4.8 4.8 0 0 1 8.4-1 4.8 4.8 0 0 1 8.4 1c1.1 4-2.4 7.9-8.4 12.9Z"/>',
  heartLow: '<path d="M12 19.5C6 14.5 2.5 10.6 3.6 6.6a4.8 4.8 0 0 1 8.4-1 4.8 4.8 0 0 1 8.4 1c1.1 4-2.4 7.9-8.4 12.9Z"/><path d="M8 12h8"/>',
  heartHigh: '<path d="M12 19.5C6 14.5 2.5 10.6 3.6 6.6a4.8 4.8 0 0 1 8.4-1 4.8 4.8 0 0 1 8.4 1c1.1 4-2.4 7.9-8.4 12.9Z" fill="currentColor" fill-opacity=".22"/>',
  hearts: '<path d="M9 18C4.5 14.3 2 11.4 2.8 8.4a3.6 3.6 0 0 1 6.2-.7 3.6 3.6 0 0 1 6.2.7"/><path d="M16 20c-3.2-2.6-5-4.7-4.4-6.8a2.6 2.6 0 0 1 4.4-.5 2.6 2.6 0 0 1 4.4.5c.6 2.1-1.2 4.2-4.4 6.8Z"/>',
  // movement
  run: '<circle cx="14.5" cy="4.5" r="1.8"/><path d="M6 20l3.5-4.5 2.5 2V13l-2.5-2.5L12 7l2.5 3 3 1"/><path d="M12 13l3 2.5L14 20"/><path d="M5 11l2.5-3.5H11"/>',
  walk: '<circle cx="12.5" cy="4.5" r="1.8"/><path d="M10 21l2-6.5 2.5 2.5V21"/><path d="M12 14.5 13 9l3 3 2.5.5M13 9l-3 1.5-1 3"/>',
  dumbbell: '<path d="M3 10v4M21 10v4M6 7.5v9M18 7.5v9M6 12h12"/>',
  lotus: '<path d="M12 18c-3-2-4.5-4.5-4.5-7.5C10 11.5 12 14 12 18Zm0 0c3-2 4.5-4.5 4.5-7.5C14 11.5 12 14 12 18Z"/><path d="M12 18c-1.8-3-1.8-7 0-11 1.8 4 1.8 8 0 11Z"/><path d="M12 18c-4 0-7-1.5-9-4 3 0 5.5 1 9 4Zm0 0c4 0 7-1.5 9-4-3 0-5.5 1-9 4Z"/>',
  bike: '<circle cx="5.5" cy="16" r="3.5"/><circle cx="18.5" cy="16" r="3.5"/><path d="M5.5 16 9 9h6l3.5 7M9 9l3 7h-6.5M14 6h2.5L15 9"/>',
  ball: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 2.5 14.5 0 17M12 3.5c-2.5 2.5-2.5 14.5 0 17"/>',
  // sick
  thermo: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0Z"/><path d="M12 9v8"/>',
  tissue: '<path d="M4 9h16v10H4Z"/><path d="M9 9c0-3 1.5-5 3-5s3 2 3 5"/>',
  virus: '<circle cx="12" cy="12" r="5"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M18.4 5.6l-2.9 2.9M8.5 15.5l-2.9 2.9"/>',
  flower: '<circle cx="12" cy="9" r="2.2"/><path d="M12 6.8c-1-3 2-3 1-0M12 6.8C13 3.8 10 3.8 11 6.8"/><path d="M9.8 9c-3-1-3 2 0 1M14.2 9c3-1 3 2 0 1M10.5 10.8c-2 2.5.5 3.5 1 1M13.5 10.8c2 2.5-.5 3.5-1 1"/><path d="M12 11.2V21M12 17c-2-2-4-2-5-1.5M12 15c2-2 4-2 5-1.5"/>',
  // events
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  syringe: '<path d="m17 3 4 4M19 5l-3 3M15 6l3 3-9 9H6v-3Z"/><path d="M3 21l3-3M10 11l2 2M12.5 8.5l2 2"/>',
  plane: '<path d="M10.5 13.5 4 12l-1-2 7 .5L15 4.5c1-1 3-1 3.5-.5s.5 2.5-.5 3.5l-6 5 .5 7-2 1-1.5-6.5Z"/>',
  glass: '<path d="M7 3.5h10l-1 7a4 4 0 0 1-8 0Z"/><path d="M12 14.5v6M8.5 20.5h7M7.5 7.5h9"/>',
  plate: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  cup: '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-.8 1 .8 2 0 3M12 3.5c-.8 1 .8 2 0 3"/>',
  stetho: '<path d="M6 3.5v5a4 4 0 0 0 8 0v-5"/><path d="M10 12.5v2a4.5 4.5 0 0 0 9 0v-2"/><circle cx="19" cy="10.5" r="2"/>',
  // app
  home: '<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  chevronLeft: '<path d="m14.5 5-7 7 7 7"/>',
  chevronRight: '<path d="m9.5 5 7 7-7 7"/>',
  chevronDown: '<path d="m5 9.5 7 7 7-7"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  insight: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3Z"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.3-6.5 8-6.5s7 2 8 6.5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 9 19.4a1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
  download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
  ai: '<path d="M10 3.5c.7 3.8 2.2 5.3 6 6-3.8.7-5.3 2.2-6 6-.7-3.8-2.2-5.3-6-6 3.8-.7 5.3-2.2 6-6Z"/><path d="M17.5 14c.4 2 1.2 2.8 3 3.2-1.8.4-2.6 1.2-3 3.2-.4-2-1.2-2.8-3-3.2 1.8-.4 2.6-1.2 3-3.2Z"/>',
  scale: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M8 9.5a5.5 5.5 0 0 1 8 0"/><path d="m12 11 1.5-2.5"/>',
  pill: '<rect x="2.8" y="8.2" width="18.4" height="7.6" rx="3.8" transform="rotate(-45 12 12)"/><path d="m8.8 8.8 6.4 6.4"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
  doc: '<path d="M6 3h8l4 4v14H6Z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  note: '<path d="M5 4h14v11l-5 5H5Z"/><path d="M14 20v-5h5M8.5 9h7M8.5 12.5h4"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16Z"/><path d="m13.5 6.5 4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  timeline: '<path d="M3 12h18"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/>',
  sunrise: '<path d="M4 18h16M7 14.5a5 5 0 0 1 10 0M12 4v4M5 9l1.5 1.5M19 9l-1.5 1.5"/>',
  sunset: '<path d="M4 18h16M7 14.5a5 5 0 0 1 10 0M12 8V4M9.5 6 12 8.5 14.5 6"/>',
  periodStart: '<path d="M12 3.5c3 4 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.7C6.5 10.5 9 7.5 12 3.5Z"/><path d="M12 10.5v6M9 13.5h6"/>',
  periodEnd: '<path d="M12 3.5c3 4 5.5 7 5.5 10.2A5.5 5.5 0 0 1 6.5 13.7C6.5 10.5 9 7.5 12 3.5Z"/><path d="m9.3 13.8 2 2 3.6-4"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  wifi: '<path d="M2.5 9a14 14 0 0 1 19 0M5.5 12.5a9.5 9.5 0 0 1 13 0M8.8 16a5 5 0 0 1 6.4 0"/><circle cx="12" cy="19.3" r=".9" fill="currentColor"/>',
};

export function Icon({ name, size = 22, class: cls, title }: { name: string; size?: number; class?: string; title?: string }) {
  const body = I[name] ?? I.dot;
  return (
    <svg
      class={`icon ${cls ?? ''}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden={title ? undefined : 'true'}
      role={title ? 'img' : undefined}
      dangerouslySetInnerHTML={{ __html: (title ? `<title>${title}</title>` : '') + body }}
    />
  );
}

export const ICON_NAMES = Object.keys(I);
