// 함께 통독 서버 연결. 별명, 연속 일수, 오늘 읽은 절 수만 보내며 메모·저장한 말씀은 보내지 않습니다.
import type { SupabaseClient } from '@supabase/supabase-js';
import { isCleanGroupText } from '../domain/group-text';

export type GroupMember = { id: string; nickname: string; percent: number; day: number; today: number; date: string | null; me: boolean };
export type ReadingGroup = { id: string; code: string; name: string; isOwner: boolean; members: GroupMember[] };
export type SharedProgress = { percent: number; day: number; today: number; date: string };

const messages: Record<string, string> = {
  'group not found': '초대 코드를 찾지 못했습니다. 코드를 다시 확인해 주세요.',
  'group is full': '이 방은 30명이 모두 찼습니다.',
  'blocked from group': '이 방에는 다시 들어갈 수 없습니다.',
  'too many groups': '함께 통독 방은 5개까지 들어갈 수 있습니다.',
};
const notClean = '방 이름이나 별명에 쓸 수 없는 말이 있습니다. 다른 말로 바꿔 주세요.';
const checkText = (...texts: string[]) => { if (!texts.every(isCleanGroupText)) throw new Error(notClean); };

async function call<T>(client: SupabaseClient, name: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new Error(/clean_(group_name|nickname)/.test(error.message) ? notClean : messages[error.message] ?? '연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
  return data as T;
}
export const loadGroups = async (client: SupabaseClient) => (await call<ReadingGroup[] | null>(client, 'my_reading_groups', {})) ?? [];
export const createGroup = async (client: SupabaseClient, name: string, nickname: string) => {
  checkText(name, nickname);
  return call<string>(client, 'create_reading_group', { group_name: name, member_nickname: nickname });
};
export const joinGroup = async (client: SupabaseClient, code: string, nickname: string) => {
  checkText(nickname);
  return call<string>(client, 'join_reading_group', { invite_code: code, member_nickname: nickname });
};
export const leaveGroup = (client: SupabaseClient, group: string, member?: string) =>
  call<null>(client, 'leave_reading_group', { target_group: group, target_member: member ?? null });
export const shareProgress = (client: SupabaseClient, value: SharedProgress) =>
  call<null>(client, 'share_reading_progress', { new_percent: value.percent, new_day: value.day, new_today: value.today, on_date: value.date });
