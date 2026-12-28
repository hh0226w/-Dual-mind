// DUAL MIND - 50-Question Multi-Subject Quiz Bank
// Subjects: math, english, science, history, logic (10 questions each)
// Difficulties: EASY, NORMAL, HARD

const QUIZ_BANK = [
  // ================= 數學 MATH (10) =================
  { id: 'MATH_01', subject: 'math', difficulty: 'EASY', question: '若 x + 7 = 19，則 x 的值為多少？', options: ['10', '11', '12', '13'], answer: 2, explanation: '19 - 7 = 12。' },
  { id: 'MATH_02', subject: 'math', difficulty: 'EASY', question: '直角三角形兩股長為 3 與 4，斜邊長為多少？', options: ['5', '6', '7', '8'], answer: 0, explanation: '畢氏定理：√(3² + 4²) = 5。' },
  { id: 'MATH_03', subject: 'math', difficulty: 'EASY', question: '(-2)³ 的計算結果為何？', options: ['-8', '-6', '6', '8'], answer: 0, explanation: '負數的奇數次方仍為負數，(-2)³ = -8。' },
  { id: 'MATH_04', subject: 'math', difficulty: 'NORMAL', question: '一次函數 y = 2x - 5 的圖形與 y 軸的交點座標為何？', options: ['(5, 0)', '(0, -5)', '(-5, 0)', '(2.5, 0)'], answer: 1, explanation: '令 x = 0，得 y = -5，交點為 (0, -5)。' },
  { id: 'MATH_05', subject: 'math', difficulty: 'NORMAL', question: '某商品定價 1000 元，先打八折再加 10% 營業稅，最後售價為多少？', options: ['800 元', '880 元', '900 元', '960 元'], answer: 1, explanation: '1000 × 0.8 × 1.1 = 880 元。' },
  { id: 'MATH_06', subject: 'math', difficulty: 'NORMAL', question: '等差數列 4, 9, 14, ... 的第 10 項為何？', options: ['44', '49', '54', '59'], answer: 1, explanation: '首項 a₁ = 4，公差 d = 5，a₁₀ = 4 + 9×5 = 49。' },
  { id: 'MATH_07', subject: 'math', difficulty: 'NORMAL', question: '一元二次方程式 x² - 5x + 6 = 0 的兩根之和為多少？', options: ['-6', '-5', '5', '6'], answer: 2, explanation: '由根與係數關係，兩根之和為 -(-5)/1 = 5。' },
  { id: 'MATH_08', subject: 'math', difficulty: 'HARD', question: 'log₂(8) + log₂(4) 的值為何？', options: ['3', '4', '5', '6'], answer: 2, explanation: 'log₂(8×4) = log₂(32) = 5。' },
  { id: 'MATH_09', subject: 'math', difficulty: 'HARD', question: '從 5 名學生中任選 2 人組成搭檔，共有幾種選法？', options: ['8', '10', '12', '20'], answer: 1, explanation: '組合數 C(5, 2) = 10。' },
  { id: 'MATH_10', subject: 'math', difficulty: 'HARD', question: '若 sinθ = 3/5 且 θ 為銳角，則 tanθ 為何？', options: ['3/4', '4/5', '4/3', '5/4'], answer: 0, explanation: 'cosθ = 4/5，故 tanθ = sinθ/cosθ = 3/4。' },

  // ================= 英文 ENGLISH (10) =================
  { id: 'ENG_01', subject: 'english', difficulty: 'EASY', question: 'Choose the correct word: "She ____ to school every day."', options: ['go', 'goes', 'going', 'gone'], answer: 1, explanation: '第三人稱單數現在式動詞需加 -es。' },
  { id: 'ENG_02', subject: 'english', difficulty: 'EASY', question: 'Which word is closest in meaning to "rapid"?', options: ['slow', 'fast', 'quiet', 'heavy'], answer: 1, explanation: 'rapid 意為迅速的，與 fast 同義。' },
  { id: 'ENG_03', subject: 'english', difficulty: 'EASY', question: 'Fill in the blank: "I have lived here ____ 2020."', options: ['for', 'since', 'at', 'in'], answer: 1, explanation: 'since 後接明確時間點（如 2020）。' },
  { id: 'ENG_04', subject: 'english', difficulty: 'NORMAL', question: 'Choose the correct passive form: "The cake ____ by my mom."', options: ['baked', 'was baked', 'is baking', 'has bake'], answer: 1, explanation: '蛋糕被媽媽烤，使用被動語態 was baked。' },
  { id: 'ENG_05', subject: 'english', difficulty: 'NORMAL', question: 'Which sentence uses the correct conditional?', options: ['If it rains, we stay home.', 'If it will rain, we stay.', 'If it rained, we will stay.', 'If it rain, we stayed.'], answer: 0, explanation: '零條件句／現在真實條件句使用 If + 現在式, 主詞 + 現在式。' },
  { id: 'ENG_06', subject: 'english', difficulty: 'NORMAL', question: 'What does "reluctant" mean?', options: ['eager', 'hesitant', 'confident', 'careless'], answer: 1, explanation: 'reluctant 意為勉強的、猶豫的。' },
  { id: 'ENG_07', subject: 'english', difficulty: 'NORMAL', question: 'Choose the best connector: "____ it was late, they kept studying."', options: ['Because', 'Although', 'Unless', 'Since'], answer: 1, explanation: '表示讓步轉折用 Although（雖然）。' },
  { id: 'ENG_08', subject: 'english', difficulty: 'HARD', question: 'Complete the inversion: "Not only ____ the exam, she also won a prize."', options: ['she passed', 'did she pass', 'passed she', 'she did pass'], answer: 1, explanation: '否定副詞置句首需倒裝：did + 主詞 + 原形動詞。' },
  { id: 'ENG_09', subject: 'english', difficulty: 'HARD', question: 'Which word means "to make a problem less severe"?', options: ['aggravate', 'mitigate', 'proliferate', 'fabricate'], answer: 1, explanation: 'mitigate 意為減輕、緩和。' },
  { id: 'ENG_10', subject: 'english', difficulty: 'HARD', question: 'Choose the correct subjunctive: "I wish I ____ more time yesterday."', options: ['have', 'had', 'had had', 'would have'], answer: 2, explanation: '對過去事實的假設語氣使用過去完成式 had had。' },

  // ================= 自然 SCIENCE (10) =================
  { id: 'SCI_01', subject: 'science', difficulty: 'EASY', question: '水在標準大氣壓下的沸點約為攝氏幾度？', options: ['0°C', '50°C', '100°C', '120°C'], answer: 2, explanation: '1 大氣壓下純水沸點為 100°C。' },
  { id: 'SCI_02', subject: 'science', difficulty: 'EASY', question: '植物進行光合作用時，主要吸收哪一種氣體？', options: ['氧氣', '二氧化碳', '氮氣', '氫氣'], answer: 1, explanation: '光合作用吸收二氧化碳與水，釋放氧氣與葡萄糖。' },
  { id: 'SCI_03', subject: 'science', difficulty: 'EASY', question: '地球自轉一圈大約需要多長時間？', options: ['1 小時', '12 小時', '24 小時', '30 天'], answer: 2, explanation: '地球自轉一週約 24 小時，造成晝夜交替。' },
  { id: 'SCI_04', subject: 'science', difficulty: 'NORMAL', question: '根據歐姆定律 V = IR，當電阻 4Ω、電流 3A 時，電壓為多少？', options: ['7V', '12V', '1.33V', '0.75V'], answer: 1, explanation: 'V = 4 × 3 = 12V。' },
  { id: 'SCI_05', subject: 'science', difficulty: 'NORMAL', question: '下列哪一種物質溶於水後呈酸性？', options: ['氫氧化鈉', '檸檬酸', '小蘇打', '氨水'], answer: 1, explanation: '檸檬酸在水溶液中解離出氫離子，呈酸性。' },
  { id: 'SCI_06', subject: 'science', difficulty: 'NORMAL', question: '細胞中負責產生 ATP 能量的胞器主要是哪一個？', options: ['核糖體', '粒線體', '高基氏體', '液泡'], answer: 1, explanation: '粒線體是細胞呼吸與能量製造的主要場所。' },
  { id: 'SCI_07', subject: 'science', difficulty: 'NORMAL', question: '聲音在下列哪一種介質中傳播速率最快？', options: ['真空', '空氣', '水', '鋼鐵'], answer: 3, explanation: '力學波在固體（如鋼鐵）中分子排列最緊密，傳播最快。' },
  { id: 'SCI_08', subject: 'science', difficulty: 'HARD', question: '放射性元素半衰期為 2 小時，經過 6 小時後剩餘比例為何？', options: ['1/2', '1/4', '1/8', '1/16'], answer: 2, explanation: '6 / 2 = 3 個半衰期，(1/2)³ = 1/8。' },
  { id: 'SCI_09', subject: 'science', difficulty: 'HARD', question: '光由空氣斜射入水中時，折射角與入射角的關係為何？', options: ['折射角大於入射角', '折射角小於入射角', '兩者相等', '必定發生全反射'], answer: 1, explanation: '光從光疏介質進入光密介質會偏向法線，折射角較小。' },
  { id: 'SCI_10', subject: 'science', difficulty: 'HARD', question: 'DNA 雙股螺旋中，腺嘌呤（A）通常與哪一種鹼基配對？', options: ['鳥嘌呤（G）', '胞嘧啶（C）', '胸腺嘧啶（T）', '尿嘧啶（U）'], answer: 2, explanation: 'DNA 中 A 與 T 配對，C 與 G 配對。' },

  // ================= 歷史 HISTORY (10) =================
  { id: 'HIS_01', subject: 'history', difficulty: 'EASY', question: '台灣進入信史時期的起點，通常與哪一類文獻或航海紀錄有關？', options: ['大航海時代歐洲文獻', '工業革命工廠誌', '太空競賽報告', '中世紀莊園契約'], answer: 0, explanation: '16–17 世紀大航海時代留下較系統的台灣記載。' },
  { id: 'HIS_02', subject: 'history', difficulty: 'EASY', question: '造紙術在中國東漢時期由誰改良並推廣？', options: ['張衡', '蔡倫', '畢昇', '沈括'], answer: 1, explanation: '蔡倫改良造紙術，促進知識傳播。' },
  { id: 'HIS_03', subject: 'history', difficulty: 'EASY', question: '古埃及文明主要發源於哪一條河川流域？', options: ['幼發拉底河', '尼羅河', '印度河', '多瑙河'], answer: 1, explanation: '尼羅河定期氾濫帶來肥沃土壤，支撐古埃及農業。' },
  { id: 'HIS_04', subject: 'history', difficulty: 'NORMAL', question: '18 世紀末爆發的法國大革命，其核心口號包含哪三項？', options: ['富國強兵', '自由、平等、博愛', '君權神授', '閉關鎖國'], answer: 1, explanation: '法國大革命提出 Liberté, égalité, fraternité。' },
  { id: 'HIS_05', subject: 'history', difficulty: 'NORMAL', question: '台灣日治時期的「嘉南大圳」主要由哪位技師規劃興建？', options: ['八田與一', '劉銘傳', '沈葆楨', '莫那魯道'], answer: 0, explanation: '八田與一主導嘉南大圳設計與建造，改善農業灌溉。' },
  { id: 'HIS_06', subject: 'history', difficulty: 'NORMAL', question: '文藝復興運動最早興起於哪一個歐洲地區？', options: ['伊比利半島', '義大利半島', '斯堪地那維亞', '巴爾幹半島'], answer: 1, explanation: '文藝復興自 14 世紀起在義大利城邦率先萌芽。' },
  { id: 'HIS_07', subject: 'history', difficulty: 'NORMAL', question: '第一次世界大戰結束後成立的國際組織為何？', options: ['聯合國', '國際聯盟', '歐洲聯盟', '世界貿易組織'], answer: 1, explanation: '一戰後於 1920 年成立國際聯盟（League of Nations）。' },
  { id: 'HIS_08', subject: 'history', difficulty: 'HARD', question: '「西發里亞和約」（1648）主要結束了哪一場歐洲戰爭？', options: ['百年戰爭', '三十年戰爭', '七年戰爭', '拿破崙戰爭'], answer: 1, explanation: '西發里亞和約結束三十年戰爭，奠定近代主權國家體系。' },
  { id: 'HIS_09', subject: 'history', difficulty: 'HARD', question: '明治維新時期日本推行的「廢藩置縣」，主要目的為何？', options: ['強化中央集權', '恢復幕府軍政', '全面禁止貿易', '解散國會制度'], answer: 0, explanation: '收回各藩領地與兵權，建立中央集權近代國家。' },
  { id: 'HIS_10', subject: 'history', difficulty: 'HARD', question: '冷戰時期「馬歇爾計畫」的主要目標是什麼？', options: ['封鎖太平洋航線', '援助西歐戰後經濟復甦', '建立華沙公約組織', '推動月球登陸競賽'], answer: 1, explanation: '美國透過經濟援助重建西歐並防堵共產勢力擴張。' },

  // ================= 邏輯 LOGIC (10) =================
  { id: 'LOG_01', subject: 'logic', difficulty: 'EASY', question: '數列 2, 6, 18, 54, ? 下一個數字應為多少？', options: ['108', '162', '216', '324'], answer: 1, explanation: '等比數列公比為 3，54 × 3 = 162。' },
  { id: 'LOG_02', subject: 'logic', difficulty: 'EASY', question: '若「所有正方形都是矩形」，則下列何者必為真？', options: ['所有矩形都是正方形', '有些矩形是正方形', '沒有矩形是正方形', '正方形不是四邊形'], answer: 1, explanation: '集合包含關係下，交集非空故有些矩形是正方形。' },
  { id: 'LOG_03', subject: 'logic', difficulty: 'EASY', question: '今天是星期三，再過 100 天是星期幾？', options: ['星期四', '星期五', '星期六', '星期日'], answer: 1, explanation: '100 mod 7 = 2，三 + 2 = 星期五。' },
  { id: 'LOG_04', subject: 'logic', difficulty: 'NORMAL', question: '「若下雨，則地面會濕。」已知地面沒濕，可推論出什麼？', options: ['正在下雨', '沒有下雨', '曾經下過雪', '無法推論'], answer: 1, explanation: '逆否命題：¬Q → ¬P，地面沒濕代表沒下雨。' },
  { id: 'LOG_05', subject: 'logic', difficulty: 'NORMAL', question: '甲、乙、丙三人排隊，甲不在最前，丙不在最後，若乙在最前，順序為何？', options: ['乙、甲、丙', '乙、丙、甲', '甲、乙、丙', '丙、乙、甲'], answer: 1, explanation: '乙在最前，丙不在最後，故丙在中間、甲在最後。' },
  { id: 'LOG_06', subject: 'logic', difficulty: 'NORMAL', question: '時鐘在 3:15 時，時針與分針的夾角為幾度？', options: ['0°', '7.5°', '15°', '30°'], answer: 1, explanation: '分針在 90°，時針在 90 + 15×0.5 = 97.5°，差 7.5°。' },
  { id: 'LOG_07', subject: 'logic', difficulty: 'NORMAL', question: '找出不同類的一項：2, 3, 5, 7, 9, 11', options: ['3', '7', '9', '11'], answer: 2, explanation: '9 為合數（3×3），其餘皆為質數。' },
  { id: 'LOG_08', subject: 'logic', difficulty: 'HARD', question: '三只箱子分別標示「蘋果」「橘子」「混合」，但標籤全貼錯。只拿一顆水果就能全對，應開哪一箱？', options: ['蘋果', '橘子', '混合', '任一箱皆可'], answer: 2, explanation: '從「混合」取出即可確定其真實內容，再推論其餘兩箱。' },
  { id: 'LOG_09', subject: 'logic', difficulty: 'HARD', question: '「只有通過測驗才能進入殿堂。」小華進了殿堂，下列何者正確？', options: ['小華未必通過測驗', '小華一定通過測驗', '測驗必定滿分', '無法判斷'], answer: 1, explanation: '必要條件成立，進入殿堂代表必定通過測驗。' },
  { id: 'LOG_10', subject: 'logic', difficulty: 'HARD', question: '5 個人互相握手一次（不重複），總共握手幾次？', options: ['8', '10', '15', '20'], answer: 1, explanation: 'C(5, 2) = 5×4/2 = 10 次。' }
];

class QuizSession {
  constructor(options = {}) {
    this.maxQuestions = Math.min(QUIZ_BANK.length, Math.max(1, options.maxQuestions || 10));
    this.subject = options.subject || 'ALL';
    this.difficulty = options.difficulty || 'ALL';
    this.usedIds = new Set(options.usedIds || []);
    this.questions = this._pickNonRepeating();
    this.currentIndex = 0;
    this.records = [];
    this.isPausedBattle = false;
  }

  _pickNonRepeating() {
    let pool = this._shuffle(QUIZ_BANK.filter(q => !this.usedIds.has(q.id)));
    if (pool.length < this.maxQuestions) {
      const rest = this._shuffle(QUIZ_BANK.filter(q => !pool.some(p => p.id === q.id)));
      pool = pool.concat(rest);
    }
    const picked = pool.slice(0, this.maxQuestions).map(q => {
      const choices = this._shuffle(q.options.map((text, i) => ({ text, correct: i === q.answer })));
      return { ...q, options: choices.map(c => c.text), answer: choices.findIndex(c => c.correct) };
    });
    picked.forEach(q => this.usedIds.add(q.id));
    return picked;
  }

  _shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  getCurrentQuestion() {
    return this.questions[this.currentIndex] || null;
  }

  startQuestion(battleState) {
    if (battleState) battleState.paused = true;
    this.isPausedBattle = true;
    return this.getCurrentQuestion();
  }

  submitAnswer(optionIndex, battleState) {
    const q = this.getCurrentQuestion();
    if (!q) return null;
    const isCorrect = optionIndex === q.answer;
    const record = {
      id: q.id,
      subject: q.subject,
      difficulty: q.difficulty,
      chosen: optionIndex,
      correctAnswer: q.answer,
      isCorrect,
      explanation: q.explanation
    };
    this.records.push(record);
    this.currentIndex += 1;
    if (battleState) battleState.paused = false;
    this.isPausedBattle = false;
    return record;
  }

  isFinished() {
    return this.currentIndex >= this.questions.length;
  }

  getSummary() {
    const total = this.records.length;
    const correctCount = this.records.filter(r => r.isCorrect).length;
    const bySubject = {};
    const byDifficulty = {};

    for (const r of this.records) {
      if (!bySubject[r.subject]) bySubject[r.subject] = { total: 0, correct: 0 };
      bySubject[r.subject].total += 1;
      if (r.isCorrect) bySubject[r.subject].correct += 1;

      if (!byDifficulty[r.difficulty]) byDifficulty[r.difficulty] = { total: 0, correct: 0 };
      byDifficulty[r.difficulty].total += 1;
      if (r.isCorrect) byDifficulty[r.difficulty].correct += 1;
    }

    return {
      total,
      correctCount,
      wrongCount: total - correctCount,
      accuracy: total > 0 ? Number(((correctCount / total) * 100).toFixed(1)) : 0,
      bySubject,
      byDifficulty,
      records: this.records
    };
  }
}

function pickQuizQuestions(options = {}) {
  const session = new QuizSession(options);
  return session.questions;
}
// 接在 questions.js 最尾端
window.DIFF_LABELS = {
  EASY: "基礎",
  NORMAL: "進階",
  HARD: "挑戰"
};

const SUBJECT_LABELS = {
  math: "數學",
  english: "英文",
  science: "自然",
  history: "歷史",
  logic: "邏輯"
};

window.QuizManager = {
  getBankStats() {
    const byDiff = { EASY: 0, NORMAL: 0, HARD: 0 };
    for (const q of QUIZ_BANK) {
      if (byDiff[q.difficulty] !== undefined) byDiff[q.difficulty]++;
    }
    return { total: QUIZ_BANK.length, byDiff };
  },
  createSession(maxQuestions = 10) {
    const session = new QuizSession({ maxQuestions });
    const history = [];
    let streak = 0;
    let maxStreak = 0;
    let idx = 0;

    return {
      maxQuestions: session.questions.length,
      hasNext() {
        return idx < session.questions.length;
      },
      drawNext() {
        const raw = session.questions[idx++];
        if (!raw) return null;
        return {
          ...raw,
          category: SUBJECT_LABELS[raw.subject] || raw.subject,
          persona: idx % 2 === 1 ? "blue" : "red",
          explain: raw.explanation
        };
      },
      recordAnswer(q, selectedIndex) {
        const isCorrect = selectedIndex === q.answer;
        streak = isCorrect ? streak + 1 : 0;
        maxStreak = Math.max(maxStreak, streak);
        history.push({
          ...q,
          selectedIndex,
          correctIndex: q.answer,
          isCorrect,
          explain: q.explanation
        });
        return { isCorrect };
      },
      getStreak() {
        return streak;
      },
      getMaxStreak() {
        return maxStreak;
      },
      getSummary() {
        const total = history.length;
        const correct = history.filter(h => h.isCorrect).length;
        const bySubject = Object.entries(SUBJECT_LABELS).map(([key, label]) => {
          const items = history.filter(h => h.subject === key);
          const subCorrect = items.filter(h => h.isCorrect).length;
          return {
            subject: label,
            total: items.length,
            correct: subCorrect,
            accuracy: items.length > 0 ? Math.round((subCorrect / items.length) * 1000) / 10 : null
          };
        });
        return {
          total,
          correct,
          wrong: total - correct,
          accuracy: total > 0 ? Math.round((correct / total) * 1000) / 10 : 0,
          maxStreak,
          bySubject,
          history
        };
      }
    };
  }
};
