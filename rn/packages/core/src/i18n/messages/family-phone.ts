// Words of the phones in a room opened with no login, laid over the room's language (JoinRoom.tsx): people play at
// home, so nothing speaks of a teacher. Its languages are the ones such a room can have (publicRoomLocale in
// worker/public-autoclass-room.js). Written by hand: scripts/sync-i18n.mjs does not make this file.
const messages: Record<string, Record<string, string>> = {
  yue: {
    "join.endedTitle": "玩完喇！",
    "join.endedStatus": "多謝你一齊玩。想再玩，就掃大螢幕嘅新二維碼。",
    "join.rejoin": "再入房間",
    "join.roomGone": "呢個房已經閂咗。想再玩，就掃大螢幕嘅新二維碼。",
    "join.watchStatus": "而家唔使撳掣，望住大螢幕就得。",
    "join.inClassWaiting": "你入咗嚟喇，大螢幕好快會開始。",
    "join.waitingStatus": "請望住大螢幕，好快就會開始。",
    "join.invalidRoomCode": "請輸入大螢幕上嘅 6 位房號。",
    "join.cannotReach": "連唔到線。請再掃一次大螢幕嘅二維碼。",
    "openAnswer.waitTeacher": "準備好，好快就可以答。",
    "join.micBody": "要開口答，部手機要聽到你把聲。撳下面個掣，再撳「允許」。錄音玩完就刪除。",
  },
  en: {
    "join.endedTitle": "All done!",
    "join.endedStatus": "Thanks for playing. To play again, scan the new QR code on the big screen.",
    "join.rejoin": "Join a room",
    "join.roomGone": "This room is closed. To play again, scan the new QR code on the big screen.",
    "join.watchStatus": "Nothing to tap now. Just watch the big screen.",
    "join.inClassWaiting": "You're in. The big screen will start soon.",
    "join.waitingStatus": "Watch the big screen. It will start soon.",
    "join.invalidRoomCode": "Enter the 6-digit room code on the big screen.",
    "join.cannotReach": "Could not connect. Scan the QR code on the big screen again.",
    "openAnswer.waitTeacher": "Get ready. You can answer soon.",
    "join.micBody": "To answer out loud, your phone needs to hear you. Tap the button, then tap Allow. Recordings are deleted after the game.",
  },
  ja: {
    "join.endedTitle": "おしまい！",
    "join.endedStatus": "いっしょに遊んでくれてありがとう。また遊ぶときは、大きな画面の新しいQRコードを読み取ってね。",
    "join.rejoin": "部屋に入る",
    "join.roomGone": "この部屋は閉じました。また遊ぶときは、大きな画面の新しいQRコードを読み取ってね。",
    "join.watchStatus": "今は何も押さなくて大丈夫。大きな画面を見てね。",
    "join.inClassWaiting": "入りました。もうすぐ大きな画面で始まります。",
    "join.waitingStatus": "大きな画面を見てね。もうすぐ始まります。",
    "join.invalidRoomCode": "大きな画面にある6けたの部屋の番号を入れてね。",
    "join.cannotReach": "つながりませんでした。大きな画面のQRコードをもう一度読み取ってね。",
    "openAnswer.waitTeacher": "準備してね。もうすぐ答えられます。",
    "join.micBody": "声で答えるには、スマホがあなたの声を聞く必要があります。ボタンを押して「許可」を押してね。録音は終わったら消えます。",
  },
};
export default messages;
