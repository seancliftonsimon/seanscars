import { currentSharemony as show } from '../../data/currentSharemony';
import { byGenre, type Watchlist } from './watchlist';

export type CardKind = 'seen' | 'want';

export const CARD_WIDTH = 1080;
const MIN_HEIGHT = 1350;
const MARGIN = 80;
const INNER = CARD_WIDTH - MARGIN * 2;
const GAP = 36;
const LIST_TOP = 590;
const FOOTER = 150;
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** The words on the card, separate from drawing so they can be tested and read aloud. Every film is on it. */
export function cardContent(list: Watchlist, kind: CardKind) {
  const ids = list[kind];
  const name = list.name.trim();
  const movies = ids.length === 1 ? 'movie' : 'movies';
  return {
    heading: kind === 'seen' ? (name ? `${name}’s 2026 in movies` : 'My 2026 in movies') : (name ? `${name}’s 2026 watchlist` : 'My 2026 watchlist'),
    count: String(ids.length),
    caption: kind === 'seen' ? `${movies} seen` : `${movies} to see`,
    groups: byGenre(ids),
  };
}

export function cardAlt(list: Watchlist, kind: CardKind) {
  const c = cardContent(list, kind);
  const groups = c.groups.map((g) => ` ${g.genre}: ${g.films.map((f) => f.title).join(', ')}.`).join('');
  return `${c.heading}: ${c.count} ${c.caption}.${groups}`;
}

/** Breaks a title over as many lines as it needs. */
export function wrap(text: string, width: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && measure(longer) > width) {
      lines.push(line);
      line = word;
    } else line = longer;
  }
  return [...lines, line];
}

export type Block = { heading: boolean; lines: string[]; height: number };

/** Fills columns top to bottom, as short as they can be, never leaving a genre heading at the foot of one. */
export function toColumns(blocks: Block[], count: number): Block[][] {
  const fill = (limit: number) => {
    const columns: Block[][] = [[]];
    let used = 0;
    blocks.forEach((block, i) => {
      const needed = block.height + (block.heading ? blocks[i + 1]?.height ?? 0 : 0);
      if (used && used + needed > limit) {
        columns.push([]);
        used = 0;
      }
      columns.at(-1)!.push(block);
      used += block.height;
    });
    return columns;
  };
  const total = blocks.reduce((sum, b) => sum + b.height, 0);
  let limit = Math.ceil(total / count);
  while (fill(limit).length > count) limit += 10;
  return fill(limit);
}

export function drawCard(canvas: HTMLCanvasElement, list: Watchlist, kind: CardKind) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const c = cardContent(list, kind);
  const font = (weight: number, size: number) => { ctx.font = `${weight} ${size}px ${FONT}`; };
  const measure = (text: string) => ctx.measureText(text).width;

  // More films, more columns and smaller type; the card then grows as tall as it must.
  const total = list[kind].length;
  const [columnCount, size] = total <= 12 ? [1, 40] : total <= 45 ? [2, 31] : [3, 25];
  const width = (INNER - GAP * (columnCount - 1)) / columnCount;
  const lineHeight = Math.round(size * 1.22);
  const blocks: Block[] = c.groups.flatMap((g) => [
    { heading: true, lines: [`${g.genre} · ${g.films.length}`], height: Math.round(size * 2.3) },
    ...g.films.map((f) => {
      font(400, size);
      const lines = wrap(f.title, width, measure);
      return { heading: false, lines, height: lines.length * lineHeight + Math.round(size * 0.42) };
    }),
  ]);
  const columns = toColumns(blocks, columnCount);
  const listHeight = Math.max(...columns.map((column) => column.reduce((sum, b) => sum + b.height, 0)));
  const height = Math.max(MIN_HEIGHT, LIST_TOP + listHeight + FOOTER);

  // Resizing clears the canvas and its settings, so it comes before any drawing.
  canvas.width = CARD_WIDTH;
  canvas.height = height;
  const [glow, middle, edge] = kind === 'seen' ? ['#0a8f74', '#007560', '#00493c'] : ['#a05f12', '#844a08', '#553003'];
  const background = ctx.createRadialGradient(850, 300, 0, 850, 300, Math.max(1300, height));
  background.addColorStop(0, glow);
  background.addColorStop(0.5, middle);
  background.addColorStop(1, edge);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, CARD_WIDTH, height);

  // Wordmark: "seansc●rs"
  const pale = kind === 'seen' ? '#b4e9dc' : '#ffdfa8';
  ctx.fillStyle = '#fff';
  font(700, 50);
  ctx.fillText('seansc', MARGIN, 120);
  const orbX = MARGIN + measure('seansc') + 17;
  ctx.fillText('rs', orbX + 17, 120);
  ctx.fillStyle = pale;
  ctx.beginPath();
  ctx.arc(orbX, 106, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff';
  let headingSize = 58;
  do font(400, headingSize); while (measure(c.heading) > INNER && --headingSize > 24);
  ctx.fillText(c.heading, MARGIN, 240);

  font(700, 230);
  ctx.fillText(c.count, MARGIN - 8, 465);
  const countWidth = measure(c.count);
  font(300, 56);
  ctx.fillText(c.caption, MARGIN + countWidth + 22, 465);

  columns.forEach((column, i) => {
    const x = MARGIN + i * (width + GAP);
    let y = LIST_TOP;
    for (const [n, block] of column.entries()) {
      // Space above a heading, except at the top of a column.
      if (block.heading && n) y += size * 0.7;
      ctx.fillStyle = block.heading ? pale : '#fff';
      font(block.heading ? 700 : 400, size);
      block.lines.forEach((line, n) => ctx.fillText(line, x, y + n * lineHeight));
      y += block.heading ? size * 1.6 : block.height;
    }
  });

  ctx.fillStyle = '#ffffff55';
  ctx.fillRect(MARGIN, height - 110, INNER, 2);
  ctx.fillStyle = '#fff';
  font(300, 32);
  ctx.fillText(`The Seanscars · ${show.day}`, MARGIN, height - 56);
}
