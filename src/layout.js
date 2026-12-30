// Shared geometry of the baggage hall, used by both the renderer and physics.
const deg = Math.PI / 180;

export const BELT = { y: 1.0, halfW: 1.1, halfL: 24, speed: 1.25 };

// Steel chute: bags slide down it towards the camera (+z) onto the carousel.
export const SLIDE = { x0: -3.6, x1: -1.2, zTop: -7.2, zBot: -1.0, yBot: 1.3, angle: 20 * deg };
SLIDE.xc = (SLIDE.x0 + SLIDE.x1) / 2;
SLIDE.halfW = (SLIDE.x1 - SLIDE.x0) / 2;
SLIDE.lenZ = SLIDE.zBot - SLIDE.zTop;
SLIDE.len = SLIDE.lenZ / Math.cos(SLIDE.angle);
SLIDE.zc = (SLIDE.zTop + SLIDE.zBot) / 2;
SLIDE.yc = SLIDE.yBot + (SLIDE.lenZ / 2) * Math.tan(SLIDE.angle);
SLIDE.yAt = (z) => SLIDE.yBot + (SLIDE.zBot - z) * Math.tan(SLIDE.angle);

// Feeder conveyor: runs along the back wall, descending right-to-left (-x).
export const CONV = { sx: 12, ex: -1.3, ey: 3.8, zc: -6.0, halfW: 1.1, angle: 8 * deg, speed: 1.7, portalX: 9.4 };
CONV.sy = CONV.ey + (CONV.sx - CONV.ex) * Math.tan(CONV.angle);
CONV.len = (CONV.sx - CONV.ex) / Math.cos(CONV.angle);
CONV.xc = (CONV.sx + CONV.ex) / 2;
CONV.yc = (CONV.sy + CONV.ey) / 2;
CONV.yAt = (x) => CONV.ey + (x - CONV.ex) * Math.tan(CONV.angle);

export const WALL_Z = -7.9;
