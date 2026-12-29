import { appLink } from './share-text.ts';
import { daysBetween } from './year-plan.ts';

// 함께 통독 방에서 서버가 알려 주는 한 사람의 기록입니다. day는 연속 일수, today는 date 날에 읽은 절 수입니다.
export type GroupReader = { day: number; today: number; date: string | null };

// 며칠째 앱을 열지 않은 사람은 연속이 끊긴 것으로 봅니다. 하루는 지켜 주는 기회가 있어 이틀까지 기다립니다.
export const streakNow = (reader: GroupReader, today: string) => reader.date && daysBetween(reader.date, today) <= 2 ? reader.day : 0;
export const readToday = (reader: GroupReader, today: string) => reader.date === today && reader.today > 0;
// '함께 N일'은 방 사람 모두가 끊기지 않고 이어 온 날입니다. 모두의 연속 가운데 가장 짧은 것이고, 한 사람이라도 끊기면 0입니다.
// 혼자 있는 방은 함께 읽는 것이 아니므로 세지 않습니다.
export const togetherDays = (readers: GroupReader[], today: string) => readers.length < 2 ? 0 : Math.min(...readers.map(reader => streakNow(reader, today)));
// 아직 안 읽은 친구에게 카카오톡 같은 앱으로 보내는 한마디입니다.
export const nudgeText = (nickname: string, room: string) => `${nickname} 님, 오늘 말씀 같이 읽어요.\n업바이블 "${room}"에서 기다리고 있어요.\n${appLink}`;
