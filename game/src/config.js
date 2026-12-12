// Level table and shared constants for Emberdeep.
// Each depth is bigger, darker and better guarded than the last, so the
// difficulty rises for a reason: longer routes, more sentries, less oil.
export const TILE = 44;
export const VIEW_W = 880;
export const VIEW_H = 572;

export const LEVELS = [
  { name: "The Shallow Dark", cols: 21, rows: 15, gems: 8,  sentries: 1, oil: 100, par: 75,
    wall: "#2a3352", wallTop: "#7d8fc4", floor: "#46538a", floorAlt: "#404d80", accent: "#40e0d0" },
  { name: "Gate of the Sun-Key", cols: 25, rows: 17, gems: 10, sentries: 2, oil: 95, par: 110,
    wall: "#332a4e", wallTop: "#a58cc9", floor: "#5d4d85", floorAlt: "#554779", accent: "#b565d8" },
  { name: "The Flooded Halls", cols: 29, rows: 19, gems: 12, sentries: 3, oil: 90, par: 150,
    wall: "#1d3d45", wallTop: "#5fa8b3", floor: "#356a75", floorAlt: "#30616b", accent: "#4dd0e1" },
  { name: "Ember Vaults", cols: 33, rows: 21, gems: 14, sentries: 4, oil: 85, par: 195,
    wall: "#4a2c20", wallTop: "#b57f5c", floor: "#7a4c38", floorAlt: "#714633", accent: "#ff8c42" },
  { name: "The Dawn Below", cols: 37, rows: 23, gems: 16, sentries: 5, oil: 80, par: 250,
    wall: "#3a2f52", wallTop: "#a58cc9", floor: "#66548f", floorAlt: "#5e4d85", accent: "#ffd166" },
];

export const PLAYER_SPEED = 4.6;      // tiles per second
export const DASH_MULTIPLIER = 1.65;
export const OIL_DRAIN = 0.55;        // per second while exploring
export const OIL_DASH_DRAIN = 2.4;    // extra per second while dashing
export const SENTRY_OIL_COST = 12;
export const SENTRY_TIME_COST = 5;    // seconds added to the clock
export const START_CHALK = 12;
export const START_FLARES = 3;
