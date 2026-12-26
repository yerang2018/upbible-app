// 함께 통독의 방 이름과 별명은 다른 사람에게 보이므로 욕설과 성적인 말을 받지 않습니다.
// 같은 목록이 서버 규칙(supabase/migrations/202612260001_reading_groups.sql)에도 있습니다. 둘을 함께 고치세요.
export const blockedWords = '씨발|시발|씨팔|씹|병신|븅신|새끼|지랄|좆|존나|썅|느금|니애미|엠창|창녀|걸레|보지|자지|섹스|야동|강간|한남충|김치녀|fuck|shit|bitch|dick|pussy|porn|sex|nigger';

// 글자 사이에 띄어쓰기나 기호, 숫자를 넣어도 찾아냅니다.
export const isCleanGroupText = (value: string) => !new RegExp(blockedWords, 'i').test(value.replace(/[^가-힣a-zA-Z]/g, ''));
