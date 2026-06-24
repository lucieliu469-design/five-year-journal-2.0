/**
 * Five Years Journal - UI Components
 * Renders all views and handles user interactions.
 */
const UI = (() => {
  const YEARS = [2026, 2027, 2028, 2029, 2030];
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTH_NAMES_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const WEATHER_OPTIONS = ['☀️ Sunny', '⛅ Partly Cloudy', '☁️ Cloudy', '🌧️ Rainy', '⛈️ Stormy', '❄️ Snowy', '🌫️ Foggy', '🌈 Rainbow'];
  const MOOD_OPTIONS = ['😊 Happy', '😌 Calm', '😢 Sad', '😤 Angry', '🤔 Thoughtful', '😴 Tired', '🥳 Excited', '😐 Neutral', '😰 Anxious', '🥰 Loved'];
  const TEXT_COLORS = [
    { name: 'Black', value: '#4A3728' },
    { name: 'Brown', value: '#8E6E53' },
    { name: 'Caramel', value: '#D6A77A' },
    { name: 'Blue', value: '#5B7FA5' },
    { name: 'Purple', value: '#7E5B9E' },
    { name: 'Teal', value: '#5B8C85' }
  ];

  let quillEditor = null;
  let currentView = 'dashboard';
  let editingDiaryId = null;
  let currentAttachments = [];
  let isDirty = false;
  let pendingCloseAction = null;

  function getWeatherValue() {
    const checked = document.querySelector('input[name="diary-weather"]:checked');
    return checked ? checked.value : '';
  }

  function setWeatherValue(val) {
    const radio = document.querySelector(`input[name="diary-weather"][value="${val.replace(/"/g, '\\"')}"]`);
    if (radio) radio.checked = true;
    else {
      const all = document.querySelectorAll('input[name="diary-weather"]');
      all.forEach(r => r.checked = false);
    }
  }

  function getMoodValue() {
    const checked = document.querySelector('input[name="diary-mood"]:checked');
    return checked ? checked.value : '';
  }

  function setMoodValue(val) {
    const radio = document.querySelector(`input[name="diary-mood"][value="${val.replace(/"/g, '\\"')}"]`);
    if (radio) radio.checked = true;
    else {
      const all = document.querySelectorAll('input[name="diary-mood"]');
      all.forEach(r => r.checked = false);
    }
  }

  function markDirty() { isDirty = true; }

  function clearDirty() { isDirty = false; }

  // ---- Navigation ----

  function showView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    const view = document.getElementById(viewName + '-view');
    if (view) view.classList.add('active');

    document.querySelectorAll('.nav-link').forEach(n => n.classList.remove('active'));
    const navLink = document.querySelector(`.nav-link[data-view="${viewName}"]`);
    if (navLink) navLink.classList.add('active');

    if (viewName === 'dashboard') renderDashboard();
    else if (viewName === 'year') renderYearCalendar();
    else if (viewName === 'proust') renderProustQuestionnaire();
    else if (viewName === 'search') renderSearchView();
    else if (viewName === 'settings') renderSettingsView();
  }

  function showToast(message, type) {
    type = type || 'info';
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  // ---- Dashboard ----

  async function renderDashboard() {
    const container = document.getElementById('dashboard-view');
    const today = dayjs();
    const year = today.year();
    const month = today.month() + 1;
    const day = today.date();

    const entry = await DB.getDiaryByDate(year, month, day);
    const diariesThisMonth = await DB.getDiariesByYearMonth(year, month);
    const allDiaries = await DB.getAllDiaries();
    const settings = await DB.getSettings();
    const proustAnswers = await DB.getProustAnswers(year);
    const proustQuestions = await DB.getProustQuestions();

    const todayDates = new Set(diariesThisMonth.map(d => d.day));
    const totalEntries = allDiaries.length;

    let todayHTML = '';
    if (entry) {
      todayHTML = `
        <div class="today-entry-card">
          <div class="card-header">
            <span class="card-icon">📝</span>
            <span>Today's Entry</span>
            <button class="btn-icon" onclick="UI.editDiary(${entry.id})" title="Edit">✏️</button>
          </div>
          <h4>${escapeHtml(entry.title || 'Untitled')}</h4>
          <div class="entry-meta">
            <span>${entry.weather || '—'}</span>
            <span>${entry.mood || '—'}</span>
          </div>
          <div class="entry-preview">${truncateText(stripHtml(entry.content), 150)}</div>
        </div>`;
    } else {
      todayHTML = `
        <div class="today-entry-card empty-state-card">
          <div class="card-header">
            <span class="card-icon">📝</span>
            <span>Today's Entry</span>
          </div>
          <p>No entry yet for today.</p>
          <button class="btn btn-primary" onclick="UI.openDiaryEditor('${today.format('YYYY-MM-DD')}')">
            ✍️ Write Today's Entry
          </button>
        </div>`;
    }

    const totalAnswered = proustAnswers.length;
    const totalQuestions = proustQuestions.length;
    const proustProgress = totalQuestions > 0 ? Math.round((totalAnswered / totalQuestions) * 100) : 0;

    container.innerHTML = `
      <div class="dashboard-grid">
        <div class="dash-welcome">
          <h2>📔 Five Years Journal</h2>
          <p class="dash-date">${today.format('dddd, MMMM D, YYYY')}</p>
        </div>

        <div class="dash-stats">
          <div class="stat-card" onclick="UI.showView('year')">
            <span class="stat-number">${totalEntries}</span>
            <span class="stat-label">Total Entries</span>
          </div>
          <div class="stat-card" onclick="UI.showView('proust')">
            <span class="stat-number">${proustProgress}%</span>
            <span class="stat-label">Proust ${year}</span>
          </div>
          <div class="stat-card" onclick="UI.openDiaryEditor('${today.format('YYYY-MM-DD')}')">
            <span class="stat-number">${todayDates.size}</span>
            <span class="stat-label">Days This Month</span>
          </div>
        </div>

        <div class="dash-main">
          <div class="dash-left">
            ${todayHTML}
            <div class="mini-calendar-card">
              <div class="card-header">
                <span class="card-icon">📅</span>
                <span>${MONTH_NAMES_FULL[month - 1]} ${year}</span>
              </div>
              <div class="mini-calendar">
                ${renderMiniMonthGrid(year, month, todayDates, today.date())}
              </div>
            </div>
          </div>
          <div class="dash-right">
            <div class="quick-actions-card">
              <div class="card-header">
                <span class="card-icon">⚡</span>
                <span>Quick Actions</span>
              </div>
              <div class="quick-actions">
                <button class="action-btn" onclick="UI.openDiaryEditor('${today.format('YYYY-MM-DD')}')">
                  <span class="action-icon">✍️</span>
                  <span>New Entry</span>
                </button>
                <button class="action-btn" onclick="UI.openFiveYearComparison(${month}, ${day})">
                  <span class="action-icon">🔍</span>
                  <span>Compare Today</span>
                </button>
                <button class="action-btn" onclick="UI.showView('proust')">
                  <span class="action-icon">📋</span>
                  <span>Proust Q&A</span>
                </button>
                <button class="action-btn" onclick="UI.showView('search')">
                  <span class="action-icon">🔎</span>
                  <span>Search</span>
                </button>
              </div>
            </div>
            <div class="recent-entries-card">
              <div class="card-header">
                <span class="card-icon">📚</span>
                <span>Recent Entries</span>
              </div>
              <div class="recent-list">
                ${renderRecentEntries(allDiaries)}
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderMiniMonthGrid(year, month, entryDates, today) {
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDay = new Date(year, month - 1, 1).getDay();
    let html = '<div class="mini-month-grid">';
    for (const d of DAY_NAMES) {
      html += `<span class="mini-day-header">${d}</span>`;
    }
    for (let i = 0; i < firstDay; i++) {
      html += '<span class="mini-day empty"></span>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const hasEntry = entryDates.has(d);
      const isToday = d === today;
      let cls = 'mini-day';
      if (hasEntry) cls += ' has-entry';
      if (isToday) cls += ' today';
      html += `<span class="${cls}" onclick="UI.handleMiniDateClick(${year}, ${month}, ${d})" title="${month}/${d}/${year}">${d}</span>`;
    }
    html += '</div>';
    return html;
  }

  async function handleMiniDateClick(year, month, day) {
    const entry = await DB.getDiaryByDate(year, month, day);
    if (entry) {
      openFiveYearComparison(month, day);
    } else {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      openDiaryEditor(dateStr);
    }
  }

  function renderRecentEntries(allDiaries) {
    if (allDiaries.length === 0) {
      return '<p class="empty-text">No entries yet. Start writing!</p>';
    }
    const sorted = [...allDiaries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
    return sorted.map(e => `
      <div class="recent-item" onclick="UI.editDiary(${e.id})">
        <span class="recent-date">${e.date}</span>
        <span class="recent-title">${escapeHtml(e.title || 'Untitled')}</span>
        <span class="recent-mood">${e.mood || ''}</span>
      </div>
    `).join('');
  }

  // ---- Year Calendar View ----

  async function renderYearCalendar() {
    const container = document.getElementById('year-view');
    const allDiaries = await DB.getAllDiaries();
    const entrySet = new Set(allDiaries.map(d => `${d.year}-${d.month}-${d.day}`));

    let html = '<h2 class="view-title">📅 Year Calendar</h2>';

    for (const year of YEARS) {
      html += `<div class="year-block">`;
      html += `<h3 class="year-heading" onclick="UI.showMonthCalendar(${year})">${year}</h3>`;
      html += `<div class="year-months">`;
      for (let m = 1; m <= 12; m++) {
        html += renderYearMonthMini(year, m, entrySet);
      }
      html += `</div></div>`;
    }
    container.innerHTML = html;
  }

  function renderYearMonthMini(year, month, entrySet) {
    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDay = new Date(year, month - 1, 1).getDay();
    let dots = '';
    for (let d = 1; d <= daysInMonth; d++) {
      const hasEntry = entrySet.has(`${year}-${month}-${d}`);
      dots += `<span class="year-dot ${hasEntry ? 'has-entry' : ''}" onclick="event.stopPropagation(); UI.openFiveYearComparison(${month}, ${d})" title="${month}/${d}/${year}${hasEntry ? '' : ' - No Entry'}"></span>`;
    }
    return `
      <div class="year-month-mini" onclick="UI.showMonthCalendar(${year}, ${month})">
        <span class="month-label">${MONTH_NAMES[month - 1]}</span>
        <div class="month-dots">${dots}</div>
      </div>`;
  }

  // ---- Month Calendar View ----

  async function showMonthCalendar(year, month) {
    if (month < 1) { year--; month = 12; }
    if (month > 12) { year++; month = 1; }

    const container = document.getElementById('month-view');
    const diaries = await DB.getDiariesByYearMonth(year, month);
    const entryMap = {};
    for (const d of diaries) {
      entryMap[d.day] = d;
    }

    const daysInMonth = new Date(year, month, 0).getDate();
    const firstDay = new Date(year, month - 1, 1).getDay();

    let html = `
      <div class="month-nav">
        <button class="btn-icon" onclick="UI.showMonthCalendar(${year}, ${month - 1})">◀</button>
        <h2 class="view-title">${MONTH_NAMES_FULL[month - 1]} ${year}</h2>
        <button class="btn-icon" onclick="UI.showMonthCalendar(${year}, ${month + 1})">▶</button>
      </div>
      <div class="month-calendar">`;

    for (const d of DAY_NAMES) {
      html += `<span class="cal-day-header">${d}</span>`;
    }

    for (let i = 0; i < firstDay; i++) {
      html += `<div class="cal-day empty"></div>`;
    }

    const today = dayjs();
    for (let d = 1; d <= daysInMonth; d++) {
      const entry = entryMap[d];
      const hasEntry = !!entry;
      const isToday = year === today.year() && month === today.month() + 1 && d === today.date();
      let cls = 'cal-day';
      if (hasEntry) cls += ' has-entry';
      if (isToday) cls += ' today';
      const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      html += `
        <div class="${cls}" onclick="UI.handleMonthDateClick(${year}, ${month}, ${d}, ${hasEntry ? entry.id : 'null'})">
          <span class="cal-day-num">${d}</span>
          ${hasEntry ? '<span class="cal-entry-dot"></span>' : ''}
          ${hasEntry ? `<span class="cal-entry-title">${escapeHtml(entry.title || '')}</span>` : ''}
        </div>`;
    }

    html += '</div>';

    container.innerHTML = html;
    showViewInContent('month-view');
  }

  async function handleMonthDateClick(year, month, day, entryId) {
    if (entryId) {
      editDiary(entryId);
    } else {
      const dateStr = `${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
      openDiaryEditor(dateStr);
    }
  }

  function showViewInContent(viewId) {
    document.querySelectorAll('.view.active').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.content-view').forEach(v => v.classList.remove('active'));
    const el = document.getElementById(viewId);
    if (el) el.classList.add('active');
  }

  // ---- Diary Editor ----

  async function openDiaryEditor(dateStr) {
    editingDiaryId = null;
    document.getElementById('diary-date').value = dateStr;
    document.getElementById('diary-meta-id').textContent = '';
    document.getElementById('diary-title').value = '';
    setWeatherValue('');
    setMoodValue('');
    document.getElementById('attachment-list').innerHTML = '<p class="empty-text">No attachments</p>';
    currentAttachments = [];

    initQuill();
    if (quillEditor) {
      quillEditor.setText('');
    }

    const modal = document.getElementById('diary-modal');
    modal.classList.add('active');
    updateDiaryMetadata(dateStr);
    isDirty = false;

    const [y, m, d] = dateStr.split('-').map(Number);
    const existing = await DB.getDiaryByDate(y, m, d);
    if (existing) {
      editingDiaryId = existing.id;
      document.getElementById('diary-meta-id').textContent = `#${existing.id}`;
      document.getElementById('diary-title').value = existing.title || '';
      setWeatherValue(existing.weather || '');
      setMoodValue(existing.mood || '');
      if (quillEditor && existing.content) {
        try { quillEditor.root.innerHTML = existing.content; }
        catch (e) { quillEditor.setText(existing.content || ''); }
      }
      await loadAttachments(existing.id);
    }
  }

  async function editDiary(id) {
    const diary = await DB.getDiary(id);
    if (!diary) {
      showToast('Entry not found', 'error');
      return;
    }
    editingDiaryId = id;
    document.getElementById('diary-meta-id').textContent = `#${id}`;
    document.getElementById('diary-date').value = diary.date;
    document.getElementById('diary-title').value = diary.title || '';
    setWeatherValue(diary.weather || '');
    setMoodValue(diary.mood || '');

    initQuill();
    if (quillEditor && diary.content) {
      try {
        quillEditor.root.innerHTML = diary.content;
      } catch (e) {
        quillEditor.setText(diary.content || '');
      }
    } else {
      const fallback = document.getElementById('quill-fallback');
      if (fallback && diary.content) {
        fallback.value = stripHtml(diary.content);
      }
    }

    await loadAttachments(id);

    const modal = document.getElementById('diary-modal');
    modal.classList.add('active');
    isDirty = false;
    updateDiaryMetadata(diary.date);
  }

  function initQuill() {
    const editorEl = document.getElementById('quill-editor');
    if (!editorEl) return;
    if (quillEditor) return;

    try {
      quillEditor = new Quill('#quill-editor', {
        theme: 'snow',
        modules: {
          toolbar: [
            [{ header: [1, 2, false] }],
            ['bold', 'italic', 'underline'],
            [{ color: TEXT_COLORS.map(c => c.value) }],
            [{ align: [] }],
            [{ list: 'ordered' }, { list: 'bullet' }],
            ['clean']
          ]
        },
        placeholder: 'Write your thoughts...'
      });
      quillEditor.on('text-change', () => { isDirty = true; });
    } catch (e) {
      console.warn('Quill not available, using fallback textarea');
      editorEl.innerHTML = '<textarea id="quill-fallback" class="pq-answer" style="min-height:240px;width:100%" placeholder="Write your thoughts..." oninput="UI.markDirty()"></textarea>';
    }
  }

  async function onEditorDateChange() {
    const date = document.getElementById('diary-date').value;
    if (!date) return;
    const [y, m, d] = date.split('-').map(Number);
    const existing = await DB.getDiaryByDate(y, m, d);
    if (existing) {
      editingDiaryId = existing.id;
      document.getElementById('diary-meta-id').textContent = `#${existing.id}`;
      document.getElementById('diary-title').value = existing.title || '';
      setWeatherValue(existing.weather || '');
      setMoodValue(existing.mood || '');
      if (quillEditor && existing.content) {
        try { quillEditor.root.innerHTML = existing.content; }
        catch (e) { quillEditor.setText(existing.content || ''); }
      }
      await loadAttachments(existing.id);
    } else {
      editingDiaryId = null;
      document.getElementById('diary-meta-id').textContent = '';
      document.getElementById('diary-title').value = '';
      setWeatherValue('');
      setMoodValue('');
      if (quillEditor) quillEditor.setText('');
      document.getElementById('attachment-list').innerHTML = '<p class="empty-text">No attachments</p>';
      currentAttachments = [];
    }
    clearDirty();
    updateDiaryMetadata(date);
  }

  async function saveDiary() {
    const date = document.getElementById('diary-date').value;
    if (!date) {
      showToast('Please select a date', 'error');
      return;
    }

    const [y, m, d] = date.split('-').map(Number);
    const content = quillEditor ? quillEditor.root.innerHTML : (document.getElementById('quill-fallback') ? document.getElementById('quill-fallback').value : '');

    const diary = {
      date: date,
      year: y,
      month: m,
      day: d,
      title: document.getElementById('diary-title').value.trim(),
      weather: getWeatherValue(),
      mood: getMoodValue(),
      content: content,
      updatedAt: new Date().toISOString()
    };

    try {
      if (editingDiaryId) {
        diary.id = editingDiaryId;
        await DB.updateDiary(diary);
        showToast('Entry updated ✓', 'success');
      } else {
        const existing = await DB.getDiaryByDate(y, m, d);
        if (existing) {
          diary.id = existing.id;
          diary.createdAt = existing.createdAt;
          await DB.updateDiary(diary);
          showToast('Entry updated ✓', 'success');
        } else {
          diary.createdAt = new Date().toISOString();
          const newId = await DB.addDiary(diary);
          editingDiaryId = newId;
          showToast('Entry saved ✓', 'success');
        }
      }
      isDirty = false;
      closeDiaryModal();
      if (currentView === 'dashboard') renderDashboard();
      else if (currentView === 'year') renderYearCalendar();
    } catch (err) {
      showToast('Error saving: ' + err.message, 'error');
    }
  }

  async function deleteCurrentDiary() {
    if (!editingDiaryId) return;
    if (!confirm('Delete this diary entry? This cannot be undone.')) return;
    try {
      await DB.deleteDiary(editingDiaryId);
      showToast('Entry deleted', 'info');
      isDirty = false;
      forceCloseDiaryModal('delete');
      if (currentView === 'dashboard') renderDashboard();
      else if (currentView === 'year') renderYearCalendar();
    } catch (err) {
      showToast('Error deleting: ' + err.message, 'error');
    }
  }

  function requestCloseDiaryModal(action) {
    if (isDirty) {
      pendingCloseAction = action || 'close';
      document.getElementById('unsaved-dialog').classList.add('active');
    } else {
      forceCloseDiaryModal(action);
    }
  }

  function forceCloseDiaryModal(action) {
    document.getElementById('diary-modal').classList.remove('active');
    document.getElementById('unsaved-dialog').classList.remove('active');
    editingDiaryId = null;
    currentAttachments = [];
    isDirty = false;
    pendingCloseAction = null;
    if (quillEditor) {
      quillEditor.setText('');
    }
    const fallback = document.getElementById('quill-fallback');
    if (fallback) fallback.value = '';

    if (action === 'save') {
      // save was done before force-close, just refresh
      if (currentView === 'dashboard') renderDashboard();
      else if (currentView === 'year') renderYearCalendar();
    }
  }

  async function handleUnsavedChoice(choice) {
    document.getElementById('unsaved-dialog').classList.remove('active');
    if (choice === 'save') {
      await saveDiary();
      forceCloseDiaryModal('save');
    } else if (choice === 'discard') {
      forceCloseDiaryModal('discard');
    }
    // 'cancel' does nothing
  }

  function closeDiaryModal() {
    requestCloseDiaryModal('close');
  }

  function updateDiaryMetadata(dateStr) {
    const [y, m, d] = (dateStr || '').split('-').map(Number);
    document.getElementById('diary-meta-info').innerHTML = `
      Year ${y || '—'} · Day ${d || '—'} of 365 &nbsp;|&nbsp;
      <span onclick="UI.openFiveYearComparison(${m || 1}, ${d || 1})" class="link-text">🔍 Compare This Day</span>
    `;
  }

  // ---- Attachments ----

  async function loadAttachments(diaryId) {
    const attachments = await DB.getAttachments(diaryId);
    currentAttachments = attachments;
    renderAttachmentList();
  }

  function renderAttachmentList() {
    const container = document.getElementById('attachment-list');
    if (currentAttachments.length === 0) {
      container.innerHTML = '<p class="empty-text">No attachments</p>';
      return;
    }
    container.innerHTML = currentAttachments.map(a => {
      let preview = '';
      if (a.fileType && a.fileType.startsWith('image/')) {
        const url = URL.createObjectURL(new Blob([a.blobData], { type: a.fileType }));
        preview = `<img src="${url}" alt="${a.fileName}" class="att-preview-img" onclick="UI.showFullPreview('${url}')">`;
      } else if (a.fileType && a.fileType.startsWith('video/')) {
        const url = URL.createObjectURL(new Blob([a.blobData], { type: a.fileType }));
        preview = `<video src="${url}" class="att-preview-video" controls></video>`;
      } else if (a.fileType && a.fileType.startsWith('audio/')) {
        const url = URL.createObjectURL(new Blob([a.blobData], { type: a.fileType }));
        preview = `<audio src="${url}" class="att-preview-audio" controls></audio>`;
      } else if (a.fileType === 'application/pdf') {
        preview = `<span class="att-file-icon">📄</span>`;
      } else {
        preview = `<span class="att-file-icon">📎</span>`;
      }
      return `
        <div class="attachment-item">
          ${preview}
          <div class="att-info">
            <span class="att-name">${escapeHtml(a.fileName)}</span>
            <span class="att-size">${formatFileSize(a.fileSize)}</span>
          </div>
          <button class="btn-icon btn-danger" onclick="UI.removeAttachment(${a.id})" title="Remove">✕</button>
        </div>`;
    }).join('');
  }

  function showFullPreview(url) {
    const overlay = document.createElement('div');
    overlay.className = 'preview-overlay';
    overlay.innerHTML = `<img src="${url}" class="preview-full"><button class="preview-close" onclick="this.parentElement.remove()">✕</button>`;
    overlay.onclick = function(e) { if (e.target === overlay) overlay.remove(); };
    document.body.appendChild(overlay);
  }

  async function addFileAttachment() {
    if (!editingDiaryId) {
      const date = document.getElementById('diary-date').value;
      if (!date) {
        showToast('Save the diary first before adding attachments', 'error');
        return;
      }
      const [y, m, d] = date.split('-').map(Number);
    const content = quillEditor ? quillEditor.root.innerHTML : (document.getElementById('quill-fallback') ? document.getElementById('quill-fallback').value : '');
      const diary = {
        date, year: y, month: m, day: d,
        title: document.getElementById('diary-title').value.trim(),
        weather: getWeatherValue(),
        mood: getMoodValue(),
        content, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
      };
      editingDiaryId = await DB.addDiary(diary);
    }

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/gif,image/webp,video/mp4,video/mov,audio/mp3,audio/wav,audio/m4a,application/pdf';
    input.multiple = true;
    input.onchange = async function() {
      for (const file of input.files) {
        const buffer = await file.arrayBuffer();
        const attachment = {
          diaryId: editingDiaryId,
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
          blobData: buffer,
          createdAt: new Date().toISOString()
        };
        const maxSize = 50 * 1024 * 1024;
        if (file.size > maxSize) {
          showToast(`${file.name} exceeds 50MB limit`, 'error');
          continue;
        }
        await DB.addAttachment(attachment);
      }
      await loadAttachments(editingDiaryId);
      showToast('Attachments added ✓', 'success');
    };
    input.click();
  }

  async function removeAttachment(id) {
    if (!confirm('Remove this attachment?')) return;
    await DB.deleteAttachment(id);
    if (editingDiaryId) {
      await loadAttachments(editingDiaryId);
    }
    showToast('Attachment removed', 'info');
  }

  // ---- Five Year Comparison View ----

  async function openFiveYearComparison(month, day) {
    const container = document.getElementById('comparison-view');
    container.innerHTML = `
      <div class="comparison-header">
        <button class="btn-icon" onclick="UI.showView('dashboard')">← Back</button>
        <h2 class="view-title">📊 ${MONTH_NAMES_FULL[month - 1]} ${day}</h2>
        <span></span>
      </div>
      <div class="comparison-entries" id="comparison-entries">Loading...</div>`;

    showViewInContent('comparison-view');

    let html = '';
    for (const year of YEARS) {
      const entry = await DB.getDiaryByDate(year, month, day);
      html += '<div class="comparison-entry">';
      html += `<h3 class="comp-year">${year}</h3>`;
      if (entry) {
        const contentPreview = stripHtml(entry.content || '');
        const isLong = contentPreview.length > 120;
        html += `
          <div class="comp-card" id="comp-card-${year}" onclick="UI.toggleCompareExpand(${year}, ${entry.id})">
            <div class="comp-header">
              <span class="comp-title">${escapeHtml(entry.title || 'Untitled')}</span>
              <span class="comp-weather">${entry.weather || ''}</span>
              <span class="comp-mood">${entry.mood || ''}</span>
              ${entry.createdAt ? `<span class="comp-time">${dayjs(entry.createdAt).format('HH:mm')}</span>` : ''}
              <span class="comp-expand-icon">▸</span>
            </div>
            <div class="comp-content comp-collapsed">${isLong ? contentPreview.substring(0, 120) : contentPreview}</div>
            ${isLong ? `<div class="comp-content comp-full" style="display:none">${entry.content || ''}</div>` : ''}
            <div class="comp-attachments" id="comp-att-${entry.id}" style="display:none"></div>
            <div class="comp-actions" style="display:none">
              <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); UI.editDiary(${entry.id})">✏️ Edit</button>
            </div>
          </div>`;
      } else {
        html += `<div class="comp-card empty-comp"><p>No Entry Yet</p><button class="btn btn-sm btn-outline" onclick="UI.openDiaryEditor('${year}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}')">✍️ Write Entry</button></div>`;
      }
      html += '</div>';
    }
    document.getElementById('comparison-entries').innerHTML = html;
  }

  async function toggleCompareExpand(year, entryId) {
    const card = document.getElementById('comp-card-' + year);
    if (!card) return;

    const icon = card.querySelector('.comp-expand-icon');
    const collapsed = card.querySelector('.comp-collapsed');
    const full = card.querySelector('.comp-full');
    const attachments = document.getElementById('comp-att-' + entryId);
    const actions = card.querySelector('.comp-actions');

    const isExpanded = card.classList.contains('expanded');

    if (isExpanded) {
      card.classList.remove('expanded');
      if (full) full.style.display = 'none';
      if (collapsed) collapsed.style.display = '';
      if (attachments) attachments.style.display = 'none';
      if (actions) actions.style.display = 'none';
      if (icon) { icon.textContent = '▸'; icon.style.transform = ''; }
    } else {
      card.classList.add('expanded');
      if (full) full.style.display = '';
      if (collapsed) collapsed.style.display = 'none';
      if (attachments) {
        attachments.style.display = '';
        if (attachments.children.length === 0 && entryId) {
          attachments.innerHTML = '<p class="empty-text" style="font-size:12px">Loading attachments...</p>';
          const atts = await DB.getAttachments(entryId);
          attachments.innerHTML = renderCompAttachments(atts);
        }
      }
      if (actions) actions.style.display = '';
      if (icon) { icon.textContent = '▾'; icon.style.transform = 'rotate(0deg)'; }
    }
  }

  function renderCompAttachments(atts) {
    if (!atts || atts.length === 0) return '<p class="empty-text" style="font-size:12px">No attachments</p>';
    return atts.map(a => {
      let preview = '';
      if (a.fileType && a.fileType.startsWith('image/')) {
        const url = URL.createObjectURL(new Blob([a.blobData], { type: a.fileType }));
        preview = `<img src="${url}" alt="${a.fileName}" class="att-preview-img" onclick="event.stopPropagation(); UI.showFullPreview('${url}')">`;
      } else if (a.fileType && a.fileType.startsWith('video/')) {
        const url = URL.createObjectURL(new Blob([a.blobData], { type: a.fileType }));
        preview = `<video src="${url}" class="att-preview-video" controls onclick="event.stopPropagation()"></video>`;
      } else if (a.fileType && a.fileType.startsWith('audio/')) {
        const url = URL.createObjectURL(new Blob([a.blobData], { type: a.fileType }));
        preview = `<audio src="${url}" class="att-preview-audio" controls onclick="event.stopPropagation()"></audio>`;
      } else {
        preview = `<span class="att-file-icon">${a.fileType === 'application/pdf' ? '📄' : '📎'}</span>`;
      }
      return `<div class="attachment-item" onclick="event.stopPropagation()">${preview}<div class="att-info"><span class="att-name">${escapeHtml(a.fileName)}</span><span class="att-size">${formatFileSize(a.fileSize)}</span></div></div>`;
    }).join('');
  }

  // ---- Proust Questionnaire ----

  let proustMode = 'edit';
  let proustYear = dayjs().year();

  async function renderProustQuestionnaire() {
    if (proustYear < 2026) proustYear = 2026;
    if (proustYear > 2030) proustYear = 2030;

    const questions = await DB.getProustQuestions();
    const answers = await DB.getProustAnswers(proustYear);
    const answerMap = {};
    for (const a of answers) {
      answerMap[a.questionId] = a;
    }

    let allYearAnswers = {};
    if (proustMode === 'compare') {
      for (const yr of [2026, 2027, 2028, 2029, 2030]) {
        const yrAnswers = await DB.getProustAnswers(yr);
        for (const a of yrAnswers) {
          if (!allYearAnswers[a.questionId]) allYearAnswers[a.questionId] = {};
          allYearAnswers[a.questionId][a.year] = a;
        }
      }
    }

    const container = document.getElementById('proust-view');
    container.innerHTML = `
      <div class="proust-header">
        <h2 class="view-title">📋 Proust Questionnaire</h2>
        <div class="proust-toolbar">
          <div class="proust-year-selector">
            <button class="btn-icon" onclick="UI.changeProustYear(-1)">◀</button>
            <span class="proust-year-display">${proustYear}</span>
            <button class="btn-icon" onclick="UI.changeProustYear(1)">▶</button>
          </div>
          <div class="proust-mode-toggle">
            <button class="btn btn-sm ${proustMode === 'edit' ? 'btn-primary' : 'btn-outline'}" onclick="UI.setProustMode('edit')">✏️ Edit</button>
            <button class="btn btn-sm ${proustMode === 'compare' ? 'btn-primary' : 'btn-outline'}" onclick="UI.setProustMode('compare')">🔍 Compare</button>
          </div>
        </div>
        <div class="proust-progress">
          <div class="progress-bar">
            <div class="progress-fill" style="width: ${answerMap.size > 0 ? Math.round((Object.keys(answerMap).length / questions.length) * 100) : 0}%"></div>
          </div>
          <span class="progress-text">${Object.keys(answerMap).length} / ${questions.length} answered</span>
        </div>
      </div>
      <div class="proust-questions" id="proust-questions">
        ${renderProustContent(questions, answerMap, allYearAnswers)}
      </div>`;
  }

  function renderProustContent(questions, answerMap, allYearAnswers) {
    if (proustMode === 'edit') {
      return questions.map(q => {
        const answer = answerMap[q.id];
        return `
          <div class="proust-question-card" data-qid="${q.id}">
            <div class="pq-header">
              <span class="pq-number">Q${q.displayOrder}</span>
              <span class="pq-cn">${escapeHtml(q.questionCN)}</span>
            </div>
            <div class="pq-en">${escapeHtml(q.questionEN)}</div>
            <textarea class="pq-answer" data-qid="${q.id}" placeholder="Write your answer..." oninput="UI.handleProustInput(${q.id}, this.value)">${escapeHtml(answer ? answer.answer : '')}</textarea>
          </div>`;
      }).join('');
    } else {
      let html = '';
      for (const q of questions) {
        const yrMap = allYearAnswers[q.id] || {};
        html += `<div class="proust-compare-card">`;
        html += `<div class="pq-header"><span class="pq-number">Q${q.displayOrder}</span><span>${escapeHtml(q.questionCN)}</span></div>`;
        html += `<div class="pq-en">${escapeHtml(q.questionEN)}</div>`;
        html += '<div class="pq-compare-grid">';
        for (const year of [2026, 2027, 2028, 2029, 2030]) {
          const ans = yrMap[year];
          html += `<div class="pq-compare-year"><span class="pq-year-label">${year}</span><p>${ans ? escapeHtml(ans.answer) : '—'}</p></div>`;
        }
        html += '</div></div>';
      }
      return html;
    }
  }

  function changeProustYear(delta) {
    proustYear += delta;
    renderProustQuestionnaire();
  }

  function setProustMode(mode) {
    proustMode = mode;
    renderProustQuestionnaire();
  }

  async function saveProustAnswer(questionId, answer, year) {
    await DB.saveProustAnswer({
      questionId: questionId,
      year: year || proustYear,
      answer: answer,
      updatedAt: new Date().toISOString()
    });
  }

  function handleProustInput(questionId, answer) {
    document.dispatchEvent(new CustomEvent('proustAnswerChanged', {
      detail: { questionId, answer, year: proustYear }
    }));
  }

  // ---- Search View ----

  async function renderSearchView() {
    const container = document.getElementById('search-view');
    container.innerHTML = `
      <h2 class="view-title">🔎 Search Diaries</h2>
      <div class="search-bar">
        <input type="text" id="search-input" class="search-input" placeholder="Search by title, content, or date..." oninput="UI.performSearch()">
      </div>
      <div id="search-results" class="search-results">
        <p class="empty-text">Type to search...</p>
      </div>`;
  }

  async function performSearch() {
    const query = document.getElementById('search-input').value;
    const results = await DB.searchDiaries(query);
    const container = document.getElementById('search-results');

    if (!query.trim()) {
      container.innerHTML = '<p class="empty-text">Type to search...</p>';
      return;
    }

    if (results.length === 0) {
      container.innerHTML = '<p class="empty-text">No results found</p>';
      return;
    }

    container.innerHTML = results.map(r => `
      <div class="search-result-card" onclick="UI.editDiary(${r.id})">
        <div class="sr-header">
          <span class="sr-date">${r.date}</span>
          <span class="sr-weather">${r.weather || ''}</span>
          <span class="sr-mood">${r.mood || ''}</span>
        </div>
        <h4>${escapeHtml(r.title || 'Untitled')}</h4>
        <div class="sr-content">${truncateText(stripHtml(r.content), 200)}</div>
      </div>
    `).join('');
  }

  // ---- Settings View ----

  async function renderSettingsView() {
    const settings = await DB.getSettings();
    const container = document.getElementById('settings-view');
    container.innerHTML = `
      <h2 class="view-title">⚙️ Settings</h2>
      <div class="settings-section">
        <h3>Appearance</h3>
        <div class="setting-row">
          <span>Theme</span>
          <select id="setting-theme" onchange="UI.updateTheme()">
            <option value="light" ${settings.theme === 'light' ? 'selected' : ''}>☀️ Light</option>
            <option value="dark" ${settings.theme === 'dark' ? 'selected' : ''}>🌙 Dark</option>
          </select>
        </div>
        <div class="setting-row">
          <span>Font Size</span>
          <select id="setting-fontsize" onchange="UI.updateFontSize()">
            <option value="small" ${settings.fontSize === 'small' ? 'selected' : ''}>Small</option>
            <option value="medium" ${settings.fontSize === 'medium' ? 'selected' : ''}>Medium</option>
            <option value="large" ${settings.fontSize === 'large' ? 'selected' : ''}>Large</option>
          </select>
        </div>
      </div>
      <div class="settings-section">
        <h3>Data</h3>
        <div class="setting-row">
          <span>Export Backup</span>
          <button class="btn btn-primary" onclick="UI.exportBackup()">📥 Export JSON</button>
        </div>
        <div class="setting-row">
          <span>Import Backup</span>
          <button class="btn btn-outline" onclick="UI.importBackup()">📤 Import JSON</button>
        </div>
        <div class="setting-row">
          <span>Delete All Data</span>
          <button class="btn btn-danger" onclick="UI.deleteAllData()">🗑️ Delete Everything</button>
        </div>
      </div>
      <div class="settings-section">
        <h3>Keyboard Shortcuts</h3>
        <div class="shortcuts-list">
          <div class="shortcut-item"><kbd>N</kbd> New Entry</div>
          <div class="shortcut-item"><kbd>D</kbd> Dashboard</div>
          <div class="shortcut-item"><kbd>C</kbd> Year Calendar</div>
          <div class="shortcut-item"><kbd>P</kbd> Proust Q&A</div>
          <div class="shortcut-item"><kbd>F</kbd> Search</div>
          <div class="shortcut-item"><kbd>S</kbd> Settings</div>
          <div class="shortcut-item"><kbd>Esc</kbd> Close Modal</div>
        </div>
      </div>
      <p class="settings-version">Five Years Journal v1.0 · All data stored locally</p>`;
  }

  async function updateTheme() {
    const theme = document.getElementById('setting-theme').value;
    const settings = await DB.getSettings();
    settings.theme = theme;
    await DB.saveSettings(settings);
    applyTheme(theme);
  }

  async function updateFontSize() {
    const size = document.getElementById('setting-fontsize').value;
    const settings = await DB.getSettings();
    settings.fontSize = size;
    await DB.saveSettings(settings);
    document.documentElement.setAttribute('data-font', size);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
  }

  async function exportBackup() {
    try {
      const data = await DB.exportAllData();
      const json = JSON.stringify(data);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `five-years-journal-backup-${dayjs().format('YYYY-MM-DD')}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('Backup exported ✓', 'success');
    } catch (err) {
      showToast('Export failed: ' + err.message, 'error');
    }
  }

  function importBackup() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async function() {
      try {
        const file = input.files[0];
        const text = await file.text();
        const data = JSON.parse(text);
        if (data.version !== '1.0') {
          if (!confirm('Unknown backup format. Import anyway?')) return;
        }
        if (!confirm('Importing will replace all existing data. Continue?')) return;
        await DB.importAllData(data);
        showToast('Data imported successfully ✓', 'success');
        if (currentView === 'dashboard') renderDashboard();
        else showView('dashboard');
      } catch (err) {
        showToast('Import failed: ' + err.message, 'error');
      }
    };
    input.click();
  }

  async function deleteAllData() {
    if (!confirm('Delete ALL data? This cannot be undone.\n\nType "DELETE" to confirm.')) return;
    const confirmation = prompt('Type DELETE to confirm:');
    if (confirmation !== 'DELETE') return;

    try {
      await DB.clearAllData();
      showToast('All data deleted', 'info');
      showView('dashboard');
    } catch (err) {
      showToast('Error: ' + err.message, 'error');
    }
  }

  // ---- Utility Functions ----

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function stripHtml(html) {
    if (!html) return '';
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || '';
  }

  function truncateText(text, maxLen) {
    if (!text) return '';
    if (text.length <= maxLen) return text;
    return text.substring(0, maxLen) + '...';
  }

  function formatFileSize(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let size = bytes;
    while (size >= 1024 && i < units.length - 1) {
      size /= 1024;
      i++;
    }
    return size.toFixed(1) + ' ' + units[i];
  }

  return {
    showView,
    showToast,
    renderDashboard,
    renderYearCalendar,
    showMonthCalendar,
    handleMonthDateClick,
    handleMiniDateClick,
    openDiaryEditor,
    editDiary,
    onEditorDateChange,
    saveDiary,
    deleteCurrentDiary,
    closeDiaryModal,
    markDirty,
    handleUnsavedChoice,
    addFileAttachment,
    removeAttachment,
    showFullPreview,
    openFiveYearComparison,
    toggleCompareExpand,
    renderProustQuestionnaire,
    changeProustYear,
    setProustMode,
    saveProustAnswer,
    handleProustInput,
    performSearch,
    renderSearchView,
    renderSettingsView,
    updateTheme,
    updateFontSize,
    applyTheme,
    exportBackup,
    importBackup,
    deleteAllData,
    showViewInContent
  };
})();
