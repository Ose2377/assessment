'use strict';
const userNameInput = document.getElementById('user-name');
const assessmentButton = document.getElementById('assessment');
const resultDivision = document.getElementById('result-area');
const tweetDivision = document.getElementById('tweet-area');
const themeButtons = document.querySelectorAll('#theme-switcher [data-theme]');
const historyList = document.getElementById('history-list');
const clearHistoryButton = document.getElementById('clear-history');

const THEME_STORAGE_KEY = 'assessment_theme';
const HISTORY_STORAGE_KEY = 'assessment_history';
const MAX_HISTORY_ITEMS = 20;

const THEMES = {
  rose: {
    bodyClass: 'bg-danger-subtle',
    navClass: 'bg-danger-subtle',
    navTheme: 'light',
    bodyAttrTheme: 'light'
  },
  dark: {
    bodyClass: 'bg-dark',
    navClass: 'bg-dark',
    navTheme: 'dark',
    bodyAttrTheme: 'dark'
  },
  ocean: {
    bodyClass: 'bg-info-subtle',
    navClass: 'bg-info-subtle',
    navTheme: 'light',
    bodyAttrTheme: 'light'
  }
};

/**
 * テーマを適用して保存する
 * @param {string} themeName テーマ名
 */
function applyTheme(themeName) {
  const theme = THEMES[themeName] ? themeName : 'rose';
  const config = THEMES[theme];
  const navbar = document.querySelector('header nav');

  Object.values(THEMES).forEach((item) => {
    document.body.classList.remove(item.bodyClass);
    if (navbar) {
      navbar.classList.remove(item.navClass);
    }
  });

  document.body.classList.add(config.bodyClass);
  document.body.setAttribute('data-bs-theme', config.bodyAttrTheme);

  if (navbar) {
    navbar.classList.add(config.navClass);
    navbar.setAttribute('data-bs-theme', config.navTheme);
  }

  themeButtons.forEach((btn) => {
    const isActive = btn.dataset.theme === theme;
    btn.classList.toggle('active', isActive);
  });

  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (e) {
    console.warn('テーマの保存に失敗しました:', e);
  }
}

/**
 * 保存された診断履歴を取得する
 * @return {Array<{name: string, result: string, timestamp: string}>}
 */
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.warn('履歴の読み込みに失敗しました:', e);
    return [];
  }
}

/**
 * 診断履歴を保存する
 * @param {Array<{name: string, result: string, timestamp: string}>} items
 */
function saveHistory(items) {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.warn('履歴の保存に失敗しました:', e);
  }
}

/**
 * 診断履歴を画面に描画する
 */
function renderHistory() {
  if (!historyList) return;

  const items = loadHistory();
  historyList.innerText = '';

  if (items.length === 0) {
    const emptyItem = document.createElement('li');
    emptyItem.className = 'list-group-item text-body-secondary';
    emptyItem.innerText = 'まだ診断履歴はありません。';
    historyList.appendChild(emptyItem);
    return;
  }

  items.forEach((entry) => {
    const li = document.createElement('li');
    li.className = 'list-group-item list-group-item-action d-flex flex-column gap-1';
    li.style.cursor = 'pointer';
    li.title = 'クリックするとこの名前を再診断できます';

    const metaRow = document.createElement('div');
    metaRow.className = 'd-flex justify-content-between align-items-center small text-body-secondary';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'fw-semibold text-body';
    nameSpan.innerText = entry.name;

    const timeSpan = document.createElement('span');
    timeSpan.innerText = entry.timestamp || '';

    metaRow.appendChild(nameSpan);
    metaRow.appendChild(timeSpan);

    const textP = document.createElement('div');
    textP.className = 'small';
    textP.innerText = entry.result;

    li.appendChild(metaRow);
    li.appendChild(textP);

    li.addEventListener('click', () => {
      userNameInput.value = entry.name;
      assessmentButton.dispatchEvent(new Event('click'));
    });

    historyList.appendChild(li);
  });
}

/**
 * 新しい診断結果を履歴に追加する
 * @param {string} userName
 * @param {string} resultText
 */
function addHistoryEntry(userName, resultText) {
  const now = new Date();
  const timestamp = now.toLocaleTimeString('ja-JP', {
    hour: '2-digit',
    minute: '2-digit'
  });

  const current = loadHistory();
  const next = [
    { name: userName, result: resultText, timestamp },
    ...current
  ].slice(0, MAX_HISTORY_ITEMS);

  saveHistory(next);
  renderHistory();
}

themeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyTheme(btn.dataset.theme);
  });
});

if (clearHistoryButton) {
  clearHistoryButton.addEventListener('click', () => {
    saveHistory([]);
    renderHistory();
  });
}

assessmentButton.addEventListener(
  'click',
  () => {
    const userName = userNameInput.value;
    if (userName.length === 0) {
      // 名前が空の時は処理を終了する
      return;
    }

    // 診断結果表示エリアの作成
    resultDivision.innerText = '';

    //headerDivisionの作成
    const headerDivision = document.createElement('div');
    headerDivision.setAttribute('class', 'card-header text-bg-primary');
    headerDivision.innerText = '診断結果';

    //bodyDivisionの作成
    const bodyDivision = document.createElement('div');
    bodyDivision.setAttribute('class', 'card-body');

    const paragraph = document.createElement('p');
    paragraph.setAttribute('class', 'card-text');
    const result = assessment(userName);
    paragraph.innerText = result;
    bodyDivision.appendChild(paragraph);

    //resultDivisionにBootstrapのスタイルを適用する
    resultDivision.setAttribute('class', 'card');
    //headerDivisionとbodyDivisionをresultDivisionに差し込む
    resultDivision.appendChild(headerDivision);
    resultDivision.appendChild(bodyDivision);

    // 履歴に追加・更新
    addHistoryEntry(userName, result);

    // ツイートエリアの作成
    tweetDivision.innerText = '';
    const anchor = document.createElement('a');
    const hrefValue =
      'https://x.com/intent/tweet?button_hashtag=' +
      encodeURIComponent('あなたのいいところ') +
      '&ref_src=twsrc%5Etfw';

    anchor.setAttribute('href', hrefValue);
    anchor.setAttribute('class', 'twitter-hashtag-button');
    anchor.setAttribute('data-text', result);
    anchor.innerText = 'Tweet #あなたのいいところ';

    tweetDivision.appendChild(anchor);

    const script = document.createElement('script');
    script.setAttribute('src', 'https://platform.twitter.com/widgets.js');
    tweetDivision.appendChild(script);
  }
);

userNameInput.addEventListener(
  'keydown',
  (event) => {
    if (event.key === 'Enter') {
      assessmentButton.dispatchEvent(new Event('click'));
    }
  }
);

const answers = [
  '###userName###のいいところは声です。###userName###の特徴的な声は皆を惹きつけ、心に残ります。',
  '###userName###のいいところはまなざしです。###userName###に見つめられた人は、気になって仕方がないでしょう。',
  '###userName###のいいところは情熱です。###userName###の情熱に周りの人は感化されます。',
  '###userName###のいいところは厳しさです。###userName###の厳しさがものごとをいつも成功に導きます。',
  '###userName###のいいところは知識です。博識な###userName###を多くの人が頼りにしています。',
  '###userName###のいいところはユニークさです。###userName###だけのその特徴が皆を楽しくさせます。',
  '###userName###のいいところは用心深さです。###userName###の洞察に、多くの人が助けられます。',
  '###userName###のいいところは見た目です。内側から溢れ出る###userName###の良さに皆が気を惹かれます。',
  '###userName###のいいところは決断力です。###userName###がする決断にいつも助けられる人がいます。',
  '###userName###のいいところは思いやりです。###userName###に気をかけてもらった多くの人が感謝しています。',
  '###userName###のいいところは感受性です。###userName###が感じたことに皆が共感し、わかりあうことができます。',
  '###userName###のいいところは節度です。強引すぎない###userName###の考えに皆が感謝しています。',
  '###userName###のいいところは好奇心です。新しいことに向かっていく###userName###の心構えが多くの人に魅力的に映ります。',
  '###userName###のいいところは気配りです。###userName###の配慮が多くの人を救っています。',
  '###userName###のいいところはそのすべてです。ありのままの###userName###自身がいいところなのです。',
  '###userName###のいいところは自制心です。やばいと思ったときにしっかりと衝動を抑えられる###userName###が皆から評価されています。'
];

/**
 * 名前の文字列を渡すと診断結果を返す関数
 * @param {string} userName ユーザの名前
 * @return {string} 診断結果
 */
function assessment(userName) {
  // 全文字のコード番号を取得してそれを足し合わせる
  let sumOfCharCode = 0;
  for (let i = 0; i < userName.length; i++) {
    sumOfCharCode = sumOfCharCode + userName.charCodeAt(i);
  }

  // 文字のコード番号の合計を回答の数で割って添字の数値を求める
  const index = sumOfCharCode % answers.length;
  let result = answers[index];

  result = result.replaceAll('###userName###', userName);
  return result;
}

// 初期状態の復元
let savedTheme = 'rose';
try {
  savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'rose';
} catch (e) {
  savedTheme = 'rose';
}
applyTheme(savedTheme);
renderHistory();

// テストを行う関数
function test() {
  console.log('診断結果の文章のテスト');

  //太郎
  console.log('太郎');
  console.assert(
    assessment('太郎') ===
    '太郎のいいところは決断力です。太郎がする決断にいつも助けられる人がいます。',
    '診断結果の文言の特定の部分を名前に置き換える処理が正しくありません。'
  );

  //次郎
  console.log('次郎');
  console.assert(
    assessment('次郎') ===
    '次郎のいいところは自制心です。やばいと思ったときにしっかりと衝動を抑えられる次郎が皆から評価されています。',
    '診断結果の文言の特定の部分を名前に置き換える処理が正しくありません。'
  );

  //花子
  console.log('花子');
  console.assert(
    assessment('花子') ===
    '花子のいいところはまなざしです。花子に見つめられた人は、気になって仕方がないでしょう。',
    '診断結果の文言の特定の部分を名前に置き換える処理が正しくありません。'
  );

  console.log('診断結果の文章のテスト終了');

  console.log('同じ名前なら、同じ結果を出力することのテスト');

  console.log('太郎');
  console.assert(
    assessment('太郎') === assessment('太郎'),
    '入力が同じ名前なら同じ診断結果を出力する処理が正しくありません。'
  );

  console.log('次郎');
  console.assert(
    assessment('次郎') === assessment('次郎'),
    '入力が同じ名前なら同じ診断結果を出力する処理が正しくありません。'
  );

  console.log('花子');
  console.assert(
    assessment('花子') === assessment('花子'),
    '入力が同じ名前なら同じ診断結果を出力する処理が正しくありません。'
  );

  console.log('同じ名前なら、同じ結果を出力することのテスト終了');
}

test();
