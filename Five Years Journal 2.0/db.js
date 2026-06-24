/**
 * Five Years Journal - IndexedDB Layer
 * Handles all database operations for diaries, attachments,
 * Proust questionnaire answers, and settings.
 */
const DB = (() => {
  const DB_NAME = 'FiveYearsJournalDB';
  const DB_VERSION = 1;
  let dbInstance = null;

  const PROUST_QUESTIONS = [
    { questionCN: '你认为最完美的幸福是怎样的？', questionEN: 'What is your idea of perfect happiness?', displayOrder: 1 },
    { questionCN: '你最大的恐惧是什么？', questionEN: 'What is your greatest fear?', displayOrder: 2 },
    { questionCN: '你最痛恨自己的哪一点特质？', questionEN: 'What is the trait you most deplore in yourself?', displayOrder: 3 },
    { questionCN: '你最痛恨他人的哪一点特质？', questionEN: 'What is the trait you most deplore in others?', displayOrder: 4 },
    { questionCN: '你最钦佩的在世人物是谁？', questionEN: 'Which living person do you most admire?', displayOrder: 5 },
    { questionCN: '你最大的奢侈是什么？', questionEN: 'What is your greatest extravagance?', displayOrder: 6 },
    { questionCN: '你目前的心境如何？', questionEN: 'What is your current state of mind?', displayOrder: 7 },
    { questionCN: '你认为最被高估的美德是什么？', questionEN: 'What do you consider the most overrated virtue?', displayOrder: 8 },
    { questionCN: '你在什么场合会说谎？', questionEN: 'On what occasion do you lie?', displayOrder: 9 },
    { questionCN: '你最不喜欢自己外表的哪一点？', questionEN: 'What do you most dislike about your appearance?', displayOrder: 10 },
    { questionCN: '你最鄙视的在世人物是谁？', questionEN: 'Which living person do you most despise?', displayOrder: 11 },
    { questionCN: '你最喜欢男性身上的什么品质？', questionEN: 'What is the quality you most like in a man?', displayOrder: 12 },
    { questionCN: '你最喜欢女性身上的什么品质？', questionEN: 'What is the quality you most like in a woman?', displayOrder: 13 },
    { questionCN: '你最常使用的单词或短语是什么？', questionEN: 'Which words or phrases do you most overuse?', displayOrder: 14 },
    { questionCN: '你生命中最爱的人或物是什么？', questionEN: 'What or who is the greatest love of your life?', displayOrder: 15 },
    { questionCN: '你何时何地最快乐？', questionEN: 'When and where were you happiest?', displayOrder: 16 },
    { questionCN: '你最想拥有哪种才能？', questionEN: 'Which talent would you most like to have?', displayOrder: 17 },
    { questionCN: '如果你能改变自己的一件事，那会是什么？', questionEN: 'If you could change one thing about yourself, what would it be?', displayOrder: 18 },
    { questionCN: '你认为自己最大的成就是什么？', questionEN: 'What do you consider your greatest achievement?', displayOrder: 19 },
    { questionCN: '如果你死后能以人或物的形式重生，那会是什么？', questionEN: 'If you were to die and come back as a person or a thing, what would it be?', displayOrder: 20 },
    { questionCN: '你最想住在哪里？', questionEN: 'Where would you most like to live?', displayOrder: 21 },
    { questionCN: '你最珍视的财产是什么？', questionEN: 'What is your most treasured possession?', displayOrder: 22 },
    { questionCN: '你认为最深的痛苦是什么？', questionEN: 'What do you regard as the lowest depth of misery?', displayOrder: 23 },
    { questionCN: '你最喜欢的职业是什么？', questionEN: 'What is your favorite occupation?', displayOrder: 24 },
    { questionCN: '你最显著的特征是什么？', questionEN: 'What is your most marked characteristic?', displayOrder: 25 },
    { questionCN: '你最看重朋友的什么品质？', questionEN: 'What do you most value in your friends?', displayOrder: 26 },
    { questionCN: '你最喜欢的作家是谁？', questionEN: 'Who are your favorite writers?', displayOrder: 27 },
    { questionCN: '你小说中的英雄是谁？', questionEN: 'Who is your hero of fiction?', displayOrder: 28 },
    { questionCN: '你最认同哪位历史人物？', questionEN: 'Which historical figure do you most identify with?', displayOrder: 29 },
    { questionCN: '你现实生活中的英雄是谁？', questionEN: 'Who are your heroes in real life?', displayOrder: 30 },
    { questionCN: '你最喜欢的名字是什么？', questionEN: 'What are your favorite names?', displayOrder: 31 },
    { questionCN: '你最不喜欢什么？', questionEN: 'What is it that you most dislike?', displayOrder: 32 },
    { questionCN: '你最大的遗憾是什么？', questionEN: 'What is your greatest regret?', displayOrder: 33 },
    { questionCN: '你希望以怎样的方式死去？', questionEN: 'How would you like to die?', displayOrder: 34 },
    { questionCN: '你的座右铭是什么？', questionEN: 'What is your motto?', displayOrder: 35 }
  ];

  function openDB() {
    return new Promise((resolve, reject) => {
      if (dbInstance) {
        resolve(dbInstance);
        return;
      }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('diaries')) {
          const store = db.createObjectStore('diaries', { keyPath: 'id', autoIncrement: true });
          store.createIndex('dateIdx', 'date', { unique: false });
          store.createIndex('yearIdx', 'year', { unique: false });
          store.createIndex('yearMonthIdx', ['year', 'month'], { unique: false });
          store.createIndex('yearMonthDayIdx', ['year', 'month', 'day'], { unique: false });
        }
        if (!db.objectStoreNames.contains('attachments')) {
          const store = db.createObjectStore('attachments', { keyPath: 'id', autoIncrement: true });
          store.createIndex('diaryIdIdx', 'diaryId', { unique: false });
        }
        if (!db.objectStoreNames.contains('proust_questions')) {
          const store = db.createObjectStore('proust_questions', { keyPath: 'id', autoIncrement: true });
          store.createIndex('displayOrderIdx', 'displayOrder', { unique: true });
        }
        if (!db.objectStoreNames.contains('proust_answers')) {
          const store = db.createObjectStore('proust_answers', { keyPath: 'id', autoIncrement: true });
          store.createIndex('questionIdIdx', 'questionId', { unique: false });
          store.createIndex('yearIdx', 'year', { unique: false });
          store.createIndex('questionYearIdx', ['questionId', 'year'], { unique: true });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id', autoIncrement: true });
        }
      };
      request.onsuccess = (e) => {
        dbInstance = e.target.result;
        resolve(dbInstance);
      };
      request.onerror = (e) => {
        reject(e.target.error);
      };
      request.onblocked = () => {
        reject(new Error('Database blocked - close other tabs using this app'));
      };
    });
  }

  function getStore(storeName, mode) {
    const tx = dbInstance.transaction(storeName, mode);
    return tx.objectStore(storeName);
  }

  function promisify(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // ---- Initialization ----

  async function init() {
    await openDB();
    await initProustQuestions();
    await initDefaultSettings();
  }

  async function initProustQuestions() {
    const existing = await getAllFromStore('proust_questions');
    if (existing.length < PROUST_QUESTIONS.length) {
      const store = getStore('proust_questions', 'readwrite');
      const count = await promisify(store.count());
      if (count === 0) {
        for (const q of PROUST_QUESTIONS) {
          store.add(q);
        }
        await new Promise((resolve, reject) => {
          store.transaction.oncomplete = resolve;
          store.transaction.onerror = reject;
        });
      }
    }
  }

  async function initDefaultSettings() {
    const settings = await getAllFromStore('settings');
    if (settings.length === 0) {
      const store = getStore('settings', 'readwrite');
      store.add({
        theme: 'light',
        fontSize: 'medium',
        backupReminder: true
      });
      await new Promise((resolve, reject) => {
        store.transaction.oncomplete = resolve;
        store.transaction.onerror = reject;
      });
    }
  }

  // ---- Generic Helpers ----

  async function getAllFromStore(storeName) {
    const store = getStore(storeName, 'readonly');
    return promisify(store.getAll());
  }

  async function getFromStore(storeName, id) {
    const store = getStore(storeName, 'readonly');
    return promisify(store.get(id));
  }

  // ---- Diary Operations ----

  async function addDiary(diary) {
    const store = getStore('diaries', 'readwrite');
    const result = await promisify(store.add(diary));
    return result;
  }

  async function updateDiary(diary) {
    const store = getStore('diaries', 'readwrite');
    const result = await promisify(store.put(diary));
    return result;
  }

  async function deleteDiary(id) {
    const store = getStore('diaries', 'readwrite');
    await promisify(store.delete(id));
    const attachmentStore = getStore('attachments', 'readwrite');
    const attachments = await promisify(attachmentStore.index('diaryIdIdx').getAll(id));
    for (const att of attachments) {
      attachmentStore.delete(att.id);
    }
    await new Promise((resolve, reject) => {
      attachmentStore.transaction.oncomplete = resolve;
      attachmentStore.transaction.onerror = reject;
    });
  }

  async function getDiary(id) {
    return getFromStore('diaries', id);
  }

  async function getDiaryByDate(year, month, day) {
    const store = getStore('diaries', 'readonly');
    const index = store.index('yearMonthDayIdx');
    return promisify(index.get([year, month, day]));
  }

  async function getDiariesByYearMonth(year, month) {
    const store = getStore('diaries', 'readonly');
    const index = store.index('yearMonthIdx');
    return promisify(index.getAll([year, month]));
  }

  async function getDiariesByYear(year) {
    const store = getStore('diaries', 'readonly');
    const index = store.index('yearIdx');
    return promisify(index.getAll(year));
  }

  async function getAllDiaries() {
    return getAllFromStore('diaries');
  }

  async function searchDiaries(query) {
    const all = await getAllDiaries();
    if (!query || !query.trim()) return all;
    const lower = query.toLowerCase();
    return all.filter(d =>
      (d.title && d.title.toLowerCase().includes(lower)) ||
      (d.content && d.content.toLowerCase().includes(lower)) ||
      (d.date && d.date.includes(lower))
    );
  }

  // ---- Attachment Operations ----

  async function addAttachment(attachment) {
    const store = getStore('attachments', 'readwrite');
    return promisify(store.add(attachment));
  }

  async function getAttachments(diaryId) {
    const store = getStore('attachments', 'readonly');
    const index = store.index('diaryIdIdx');
    return promisify(index.getAll(diaryId));
  }

  async function deleteAttachment(id) {
    const store = getStore('attachments', 'readwrite');
    return promisify(store.delete(id));
  }

  async function getAttachment(id) {
    return getFromStore('attachments', id);
  }

  // ---- Proust Operations ----

  async function getProustQuestions() {
    const store = getStore('proust_questions', 'readonly');
    const index = store.index('displayOrderIdx');
    return promisify(index.getAll());
  }

  async function saveProustAnswer(answer) {
    const store = getStore('proust_answers', 'readwrite');
    const index = store.index('questionYearIdx');
    const existing = await promisify(index.get([answer.questionId, answer.year]));
    if (existing) {
      answer.id = existing.id;
      return promisify(store.put(answer));
    }
    return promisify(store.add(answer));
  }

  async function getProustAnswers(year) {
    const store = getStore('proust_answers', 'readonly');
    const index = store.index('yearIdx');
    return promisify(index.getAll(year));
  }

  async function getAllProustAnswers() {
    return getAllFromStore('proust_answers');
  }

  async function getAnswerByQuestionAndYear(questionId, year) {
    const store = getStore('proust_answers', 'readonly');
    const index = store.index('questionYearIdx');
    return promisify(index.get([questionId, year]));
  }

  // ---- Settings Operations ----

  async function getSettings() {
    const settings = await getAllFromStore('settings');
    return settings[0] || { theme: 'light', fontSize: 'medium', backupReminder: true };
  }

  async function saveSettings(newSettings) {
    const store = getStore('settings', 'readwrite');
    const existing = await getAllFromStore('settings');
    if (existing.length > 0) {
      newSettings.id = existing[0].id;
      return promisify(store.put(newSettings));
    }
    return promisify(store.add(newSettings));
  }

  // ---- Export / Import ----

  async function exportAllData() {
    const diaries = await getAllDiaries();
    const attachments = await getAllFromStore('attachments');
    const questions = await getProustQuestions();
    const answers = await getAllProustAnswers();
    const settings = await getSettings();

    const exportData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      diaries: diaries,
      attachments: attachments.map(a => ({
        id: a.id,
        diaryId: a.diaryId,
        fileName: a.fileName,
        fileType: a.fileType,
        fileSize: a.fileSize,
        blobData: a.blobData ? arrayBufferToBase64(a.blobData) : null,
        createdAt: a.createdAt
      })),
      proust_questions: questions,
      proust_answers: answers,
      settings: settings
    };

    return exportData;
  }

  async function importAllData(data) {
    const existingDiaries = await getAllDiaries();
    const existingAttachments = await getAllFromStore('attachments');
    const existingAnswers = await getAllProustAnswers();

    for (const diary of existingDiaries) {
      await deleteDiary(diary.id);
    }
    for (const att of existingAttachments) {
      await deleteAttachment(att.id);
    }
    for (const ans of existingAnswers) {
      const store = getStore('proust_answers', 'readwrite');
      await promisify(store.delete(ans.id));
    }

    for (const diary of data.diaries || []) {
      await addDiary(diary);
    }
    for (const att of data.attachments || []) {
      const blobData = att.blobData ? base64ToArrayBuffer(att.blobData) : null;
      await addAttachment({ ...att, blobData });
    }
    for (const ans of data.proust_answers || []) {
      await saveProustAnswer(ans);
    }
    if (data.settings) {
      await saveSettings(data.settings);
    }
  }

  async function clearAllData() {
    const allDiaries = await getAllDiaries();
    for (const d of allDiaries) {
      await deleteDiary(d.id);
    }
    const allAttachments = await getAllFromStore('attachments');
    for (const a of allAttachments) {
      await deleteAttachment(a.id);
    }
    const allAnswers = await getAllProustAnswers();
    for (const a of allAnswers) {
      const store = getStore('proust_answers', 'readwrite');
      await promisify(store.delete(a.id));
    }
  }

  function arrayBufferToBase64(buffer) {
    if (!buffer) return null;
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function base64ToArrayBuffer(base64) {
    if (!base64) return null;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  return {
    init,
    addDiary,
    updateDiary,
    deleteDiary,
    getDiary,
    getDiaryByDate,
    getDiariesByYearMonth,
    getDiariesByYear,
    getAllDiaries,
    searchDiaries,
    addAttachment,
    getAttachments,
    deleteAttachment,
    getAttachment,
    getProustQuestions,
    saveProustAnswer,
    getProustAnswers,
    getAllProustAnswers,
    getAnswerByQuestionAndYear,
    getSettings,
    saveSettings,
    exportAllData,
    importAllData,
    clearAllData
  };
})();
