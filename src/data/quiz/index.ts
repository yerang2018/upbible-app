import { bible } from '../bible';
import type { Ready, Written } from '../../domain/quiz';
import { acts } from './acts';
import { genesis } from './genesis';
import { john } from './john';
import { luke } from './luke';
import { mark } from './mark';
import { matthew } from './matthew';
import { proverbs } from './proverbs';
import { romans } from './romans';

// 사람이 쓴 문제가 있는 책입니다. 책을 늘릴 때는 문제 파일을 만들어 여기에 더합니다.
const written: Record<string, Written[]> = { gn: genesis, pv: proverbs, mt: matthew, mc: mark, lc: luke, jo: john, atos: acts, rm: romans };
export const readyQuestions: Ready[] = Object.entries(written).flatMap(([book, list]) => list.map(question =>
  ({ written: question, places: question.proofs.map(({ place }) => bible.positionOf(`${book}:${place}`)) })));
