import { Redirect } from 'expo-router';

// 없어진 화면이나 잘못 적힌 링크로 열면 영어로 된 오류 화면 대신 길로 보냅니다.
export default function NotFound() { return <Redirect href="/" />; }
