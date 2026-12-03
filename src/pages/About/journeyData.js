// Identity/artwork are independent of scroll timing. Replace references here later.
const prototypePeople = [
  { id: 'spark', letter: 'S', title: 'The spark.', thought: 'What if…?', outfit: 'blazer', color: '#F48C79', pattern: 'dots', prop: 'pencil', headScale: 1, bodyScale: 1, face: null, name: null, bio: null,
    note: 'Every studio starts somewhere. Ours starts with curiosity, a love of the ocean, and a belief that thoughtful work can have plenty of personality.',
    poses: [{ head: -10, body: -5, left: 12, right: -14, leg: -4, prop: -9 }, { head: 5, body: 3, left: -15, right: -55, leg: 4, prop: 12 }, { head: -3, body: 0, left: 3, right: -25, leg: 0, prop: 0 }] },
  { id: 'thinker', letter: 'Y', title: 'The thinker.', thought: 'Hear me out.', outfit: 'rugby', color: '#779EE8', pattern: 'stripes', prop: 'paper', headScale: 1.03, bodyScale: 1, face: null, name: null, bio: null,
    note: 'We ask the useful questions first: who is this for, what do they need, and what makes you worth choosing?',
    poses: [{ head: 12, body: 3, left: -8, right: 8, leg: 3, prop: 0 }, { head: -12, body: -2, left: 15, right: -72, leg: -4, prop: -12 }, { head: 3, body: 0, left: 0, right: -35, leg: 0, prop: 5 }] },
  { id: 'diver', letter: 'R', title: 'The deep diver.', thought: 'In the zone.', outfit: 'hoodie', color: '#202B46', pattern: 'flowers', prop: 'lens', headScale: .98, bodyScale: 1.03, face: null, name: null, bio: null,
    note: 'The good-looking part should work beautifully. Thoughtful websites, useful interactions, and content that gives people a reason to act.',
    poses: [{ head: 10, body: 9, left: -4, right: -20, leg: 5, prop: 0 }, { head: 18, body: 14, left: 7, right: -44, leg: 8, prop: -14 }, { head: -4, body: 0, left: 2, right: -15, leg: 0, prop: 8 }] },
  { id: 'sunshine', letter: 'E', title: 'The sunshine.', thought: 'Oh, hey!', outfit: 'cardigan', color: '#F7E49A', pattern: 'checks', prop: 'flower', headScale: 1.05, bodyScale: .98, face: null, name: null, bio: null,
    note: 'Clear conversations, honest feedback, and a shared sense of humour. We do our best work together.',
    poses: [{ head: -6, body: -3, left: 3, right: -65, leg: -3, prop: -8 }, { head: 8, body: 4, left: -10, right: -110, leg: 4, prop: 14 }, { head: -2, body: 0, left: 0, right: -85, leg: 0, prop: 0 }] },
  { id: 'observer', letter: 'N', title: 'The observer.', thought: 'Worth a sketch.', outfit: 'coat', color: '#EEE9DC', pattern: 'plaid', prop: 'notebook', headScale: .96, bodyScale: 1, face: null, name: null, bio: null,
    note: 'Ask another question. Follow the interesting detail. Good work starts with paying attention.',
    poses: [{ head: 3, body: 0, left: 9, right: -12, leg: 0, prop: 12 }, { head: 15, body: 6, left: -20, right: -45, leg: 3, prop: -9 }, { head: -9, body: -2, left: -10, right: -25, leg: -2, prop: 0 }] },
];

const names = ['Shweta', 'Aryan', 'Viraj', 'Jitendra', 'Astha'];
export const people = prototypePeople.map((person, index) => ({ ...person, id: names[index].toLowerCase(), name: names[index], title: names[index], bio: null, skills: null }));

// A world map, not screen-sized slides. All coordinates are authored landmarks.
export const regions = [
  { id: 'S', person: 'shweta', x: 500, y: 300 },
  { id: 'Y', person: 'aryan', x: 400, y: 1400 },
  { id: 'R', person: 'viraj', x: 600, y: 2500 },
  { id: 'E', person: 'jitendra', x: 400, y: 3600 },
  { id: 'NA', person: 'astha', x: 400, y: 4700 },
];
const edge = (id, region, letter, d, from, to) => ({ id, region, letter, d, from, to });
export const edges = [
  edge('s-top','S','S','M780 150C650 220 180 210 170 370',[780,150],[170,370]),
  edge('s-bottom','S','S','M170 370C170 460 970 360 970 570C970 760 390 700 170 720',[170,370],[170,720]),
  edge('y-left','Y','Y','M250 100Q390 245 540 370',[250,100],[540,370]),
  edge('y-right','Y','Y','M540 370Q695 240 800 100',[540,370],[800,100]),
  edge('y-stem','Y','Y','M540 370Q430 575 300 720',[540,370],[300,720]),
  edge('r-upper','R','R','M300 100L300 370',[300,100],[300,370]),
  edge('r-lower','R','R','M300 370L300 740',[300,370],[300,740]),
  edge('r-bowl','R','R','M300 100C440 120 650 30 710 120L790 365L300 370',[300,100],[300,370]),
  edge('r-leg','R','R','M300 370Q560 610 850 740',[300,370],[850,740]),
  edge('e-top','E','E','M800 100Q560 130 280 100',[800,100],[280,100]),
  edge('e-upper','E','E','M280 100L280 390',[280,100],[280,390]),
  edge('e-middle','E','E','M280 390L800 390',[280,390],[800,390]),
  edge('e-lower','E','E','M280 390L280 700',[280,390],[280,700]),
  edge('e-bottom','E','E','M280 700Q560 710 800 700',[280,700],[800,700]),
  edge('na-intro','NA',null,'M900 100Q570 115 250 100',[900,100],[250,100]),
  edge('n-left','NA','N','M250 100L250 740',[250,100],[250,740]),
  edge('n-diagonal','NA','N','M250 100Q420 430 700 740',[250,100],[700,740]),
  edge('na-shared','NA','N','M700 740L900 100',[700,740],[900,100]),
  edge('a-cross','NA','A','M800 420L1000 420',[800,420],[1000,420]),
  edge('a-right','NA','A','M900 100Q990 430 1120 740',[900,100],[1120,740]),
];
const stop = (id, region, kind, x, y, side = 'right') => ({ id, region, kind, x, y, side, contentY: ['S','E'].includes(region) ? kind === 'about' ? -85 : kind === 'skills' ? 100 : 0 : 0, hold: kind === 'about' || kind === 'skills' ? .6 : .25 });
export const stops = [
  stop('shweta-person','S','person',780,150), stop('shweta-about','S','about',170,370,'left'), stop('shweta-skills','S','skills',170,720,'left'),
  stop('aryan-person','Y','person',540,370), stop('aryan-about','Y','about',800,100), stop('aryan-skills','Y','skills',300,720,'left'),
  stop('viraj-name','R','name',300,100), stop('viraj-person','R','person',300,740,'left'), stop('viraj-about','R','about',300,370,'left'), stop('viraj-skills','R','skills',850,740),
  stop('jitendra-name','E','name',800,100), stop('jitendra-person','E','person',280,100,'left'), stop('jitendra-about','E','about',800,390), stop('jitendra-skills','E','skills',800,700),
  stop('astha-name','NA','name',900,100), stop('astha-person','NA','person',250,740,'left'), stop('astha-about','NA','about',700,740,'left'), stop('astha-skills','NA','skills',1120,740),
];

// An itinerary explicitly describes backtracking. Reused edges never draw twice.
export const itinerary = [
  { stop: 'shweta-person' }, { edge: 's-top', stop: 'shweta-about' }, { edge: 's-bottom', stop: 'shweta-skills' },
  { connect: ['S',[170,720],'Y',[250,100]] }, { edge: 'y-left', stop: 'aryan-person' }, { edge: 'y-right', stop: 'aryan-about' }, { edge: 'y-right', reverse: true }, { edge: 'y-stem', stop: 'aryan-skills' },
  { connect: ['Y',[300,720],'R',[300,100]], stop: 'viraj-name' }, { edge: 'r-upper' }, { edge: 'r-lower', stop: 'viraj-person' }, { edge: 'r-lower', reverse: true, stop: 'viraj-about' }, { edge: 'r-bowl', reverse: true }, { edge: 'r-upper' }, { edge: 'r-leg', stop: 'viraj-skills' },
  { connect: ['R',[850,740],'E',[800,100]], stop: 'jitendra-name' }, { edge: 'e-top', stop: 'jitendra-person' }, { edge: 'e-upper' }, { edge: 'e-middle', stop: 'jitendra-about' }, { edge: 'e-middle', reverse: true }, { edge: 'e-lower' }, { edge: 'e-bottom', stop: 'jitendra-skills' },
  { connect: ['E',[800,700],'NA',[900,100]], stop: 'astha-name' }, { edge: 'na-intro' }, { edge: 'n-left', stop: 'astha-person' }, { edge: 'n-left', reverse: true }, { edge: 'n-diagonal', stop: 'astha-about' }, { edge: 'na-shared' },
  { edge: 'na-shared', reverse: true, end: .5 }, { edge: 'a-cross' }, { edge: 'a-cross', reverse: true }, { edge: 'na-shared', start: .5 }, { edge: 'a-right', stop: 'astha-skills' },
];
export const letterAnchors = [
  { letter:'S', above:'', below:'HWETA', name:'Shweta' },
  { letter:'Y', above:'AR', below:'AN', name:'Aryan' },
  { letter:'R', above:'VI', below:'AJ', name:'Viraj' },
  { letter:'E', above:'JIT', below:'', name:'Jitendra' },
  { letter:'N', above:'', below:'DRA', name:'Jitendra' },
  { letter:'A', above:'', below:'STHA', name:'Astha' },
];
export function worldPoint(regionId, point) {
  const region = regions.find(item => item.id === regionId);
  return { x: region.x + point[0], y: region.y + point[1] };
}
export const connections = itinerary.filter(item => item.connect).map((item, i) => {
  const [fromRegion, from, toRegion, to] = item.connect;
  const a = worldPoint(fromRegion, from), b = worldPoint(toRegion, to);
  return { id: `connection-${i}`, d: `M${a.x} ${a.y}C${a.x - 160} ${a.y + 180} ${b.x + 180} ${b.y - 180} ${b.x} ${b.y}`, item };
});

