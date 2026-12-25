// 웹에서는 받아 두지 않고 주소에서 바로 틉니다.
export const localAudio = (url: string, _name: string): Promise<string> => Promise.resolve(url);
