
const imageUpload = document.getElementById('imageUpload');
const preview = document.getElementById('preview');
const textInput = document.getElementById('textInput');
const detectBtn = document.getElementById('detectBtn');

let mobilenetModel = null;
let textEn = '', textId = '', textJa = '';

// 食品ラベルリスト（例）
const foodLabels = ['apple','banana','orange','pizza','sandwich','cake','bread','hotdog','egg','carrot','burger','milk','cheese','rice','noodle','soup','meat','fish','chocolate','cookie'];

// モデルロード
async function loadModel() {
  detectBtn.textContent = 'モデル読み込み中...';
  mobilenetModel = await mobilenet.load();
  detectBtn.textContent = '画像をアップロードしてください';
}
loadModel();

// プレビュー + 自動判定
imageUpload.addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const objectURL = URL.createObjectURL(file);
  preview.src = objectURL;
  preview.classList.remove('hidden');
  detectBtn.textContent = '画像を解析中...';

  while (!mobilenetModel) await new Promise(r => setTimeout(r, 200));

  try {
    const predictions = await mobilenetModel.classify(preview);
    if (predictions && predictions.length > 0) {
      // 食品のみ抽出
      let foodPrediction = predictions.find(p => {
        return foodLabels.some(f => p.className.toLowerCase().includes(f));
      });
      if(foodPrediction){
        await translateLabels(foodPrediction.className.split(',')[0].trim());
      } else {
        detectBtn.textContent = '食品ではない可能性があります。';
        textInput.value = '';
      }
    } else {
      detectBtn.textContent = '判定できませんでした。';
      textInput.value = '';
    }
  } catch (err) {
    console.error('AI判定エラー:', err);
    detectBtn.textContent = '解析に失敗しました';
  } finally {
    URL.revokeObjectURL(objectURL);
  }
});

// 翻訳関数
async function translate(text, targetLang){
  try {
    const endpoint = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + targetLang + '&dt=t&q=' + encodeURIComponent(text);
    const res = await fetch(endpoint);
    const data = await res.json();
    return (data && data[0] && data[0][0] && data[0][0][0]) ? data[0][0][0] : text;
  } catch(err){
    console.error('翻訳エラー:', err);
    return text;
  }
}

// ラベル翻訳
async function translateLabels(englishText){
  textEn = englishText;
  textId = await translate(englishText,'id'); // 英語→インドネシア語
  textJa = await translate(textId,'ja');     // インドネシア語→日本語
  textInput.value = textId;                  // 画面表示はインドネシア語
  detectBtn.textContent = '画像解析完了';
}

// 音声再生
function speak(langCode){
  let text = '';
  if(langCode.startsWith('id')) text = textId;
  else if(langCode.startsWith('en')) text = textEn;
  else if(langCode.startsWith('ja')) text = textJa;

  if(!text) { alert('テキストを取得できません'); return; }
  if(!('speechSynthesis' in window)){ alert('このブラウザでは音声再生がサポートされていません'); return; }

  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = langCode;
  window.speechSynthesis.speak(utter);
}
