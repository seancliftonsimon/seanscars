import { currentSharemony as show } from '../../data/currentSharemony';
import { FILMS, rankFor, type Watchlist } from './watchlist';

export type CardKind = 'seen' | 'want';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1350;
const MARGIN = 90;
const INNER = CARD_WIDTH - MARGIN * 2;
const WANT_SHOWN = 7;
const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** The words on the card, separate from drawing so they can be tested and read aloud. */
export function cardContent(list: Watchlist, kind: CardKind) {
  const titles = (ids: string[]) => ids.flatMap((id) => FILMS.find((f) => f.id === id)?.title ?? []);
  const name = list.name.trim();
  if (kind === 'want') {
    return {
      heading: name ? `${name}’s 2026 wishlist` : 'My 2026 wishlist',
      count: String(list.want.length),
      caption: list.want.length === 1 ? 'movie still to see' : 'movies still to see',
      badge: '',
      listTitle: 'Up next',
      films: titles(list.want.slice(0, WANT_SHOWN)),
      more: Math.max(0, list.want.length - WANT_SHOWN),
      numbered: false,
    };
  }
  return {
    heading: name ? `${name}’s 2026 in movies` : 'My 2026 in movies',
    count: String(list.seen.length),
    caption: `of ${FILMS.length} movies seen`,
    badge: rankFor(list.seen.length),
    listTitle: list.top.length ? (list.top.length === 1 ? 'My favorite' : `My top ${list.top.length}`) : '',
    films: titles(list.top),
    more: 0,
    numbered: list.top.length > 1,
  };
}

export function cardAlt(list: Watchlist, kind: CardKind) {
  const c = cardContent(list, kind);
  return [
    `${c.heading}: ${c.count} ${c.caption}.`,
    c.badge && `Rank: ${c.badge}.`,
    c.films.length > 0 && `${c.listTitle}: ${c.films.join(', ')}${c.more ? `, and ${c.more} more` : ''}.`,
  ].filter(Boolean).join(' ');
}

/** Shortens text with an ellipsis until it fits. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number) {
  if (ctx.measureText(text).width <= width) return text;
  let cut = text;
  while (cut && ctx.measureText(`${cut.trimEnd()}…`).width > width) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

export function drawCard(canvas: HTMLCanvasElement, list: Watchlist, kind: CardKind) {
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const c = cardContent(list, kind);
  const font = (weight: number, size: number) => { ctx.font = `${weight} ${size}px ${FONT}`; };

  const teal = ctx.createRadialGradient(850, 330, 0, 850, 330, 1300);
  teal.addColorStop(0, '#0a8f74');
  teal.addColorStop(0.5, '#007560');
  teal.addColorStop(1, '#00493c');
  ctx.fillStyle = teal;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  // Wordmark: "seansc●rs"
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  font(700, 54);
  ctx.fillText('seansc', MARGIN, 130);
  const orbX = MARGIN + ctx.measureText('seansc').width + 18;
  ctx.beginPath();
  ctx.arc(orbX, 115, 15, 0, Math.PI * 2);
  ctx.fillStyle = '#8fd8c8';
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText('rs', orbX + 18, 130);

  font(400, 54);
  ctx.fillText(fit(ctx, c.heading, INNER), MARGIN, 265);

  font(700, 250);
  ctx.fillText(c.count, MARGIN - 8, 500);
  const countWidth = ctx.measureText(c.count).width;
  font(300, 46);
  ctx.fillText(fit(ctx, c.caption, INNER - countWidth - 24), MARGIN + countWidth + 24, 500);

  let y = 600;
  if (c.badge) {
    font(700, 40);
    const width = ctx.measureText(c.badge).width + 64;
    ctx.fillStyle = '#ffe097';
    ctx.beginPath();
    ctx.roundRect(MARGIN, 560, width, 78, 39);
    ctx.fill();
    ctx.fillStyle = '#4a3206';
    ctx.fillText(c.badge, MARGIN + 32, 613);
    y = 740;
  }

  if (c.films.length) {
    ctx.fillStyle = '#a9e3d6';
    font(700, 34);
    ctx.fillText(c.listTitle, MARGIN, y);
    ctx.fillStyle = '#fff';
    font(400, 44);
    c.films.forEach((title, i) => {
      y += 70;
      if (c.numbered) ctx.fillText(String(i + 1), MARGIN, y);
      const indent = c.numbered ? 56 : 0;
      ctx.fillText(fit(ctx, title, INNER - indent), MARGIN + indent, y);
    });
    if (c.more) {
      font(300, 38);
      ctx.fillText(`and ${c.more} more`, MARGIN, y + 66);
    }
  }

  ctx.fillStyle = '#ffffff55';
  ctx.fillRect(MARGIN, 1235, INNER, 2);
  ctx.fillStyle = '#fff';
  font(300, 32);
  ctx.fillText(fit(ctx, `The Seanscars · ${show.day}`, INNER), MARGIN, 1290);
}
