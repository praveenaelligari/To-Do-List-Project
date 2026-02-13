class TodoApp {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('pro_tasks')) || [
            { id: 1, title: 'Research content ideas', completed: false, list: 'Work', date: new Date().toISOString().split('T')[0], tags: ['Research'], subtasks: [{ text: 'Competitor analysis', completed: false, description: 'Analyze top 5 competitors' }], description: '' },
            { id: 2, title: 'Print business card', completed: true, list: 'Work', date: new Date().toISOString().split('T')[0], tags: ['Finished'], subtasks: [], description: '' }
        ];
        this.lists = JSON.parse(localStorage.getItem('pro_lists')) || ['Personal', 'Work', 'List 1'];
        this.tags = JSON.parse(localStorage.getItem('pro_tags')) || ['Work', 'Urgent', 'Personal'];
        this.selectedTaskId = null;
        this.currentView = 'today';
        this.init();
    }

    init() {
        this.renderTasks();
        this.renderSidebarLists();
        this.renderSidebarTags();
        this.setupEventListeners();
        this.updateStats();
        this.initVoice();
        this.initTheme();
    }

    initTheme() {
        const theme = localStorage.getItem('pro_theme') || 'light';
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            this.updateThemeIcons(true);
        }
    }

    toggleTheme() {
        const isDark = document.body.classList.toggle('dark-theme');
        localStorage.setItem('pro_theme', isDark ? 'dark' : 'light');
        this.updateThemeIcons(isDark);
    }

    updateThemeIcons(isDark) {
        const footerToggle = document.getElementById('theme-toggle');
        const headerToggle = document.getElementById('theme-toggle-btn');
        const mobileToggle = document.getElementById('theme-toggle-btn-mobile');
        const icon = isDark ? 'fa-sun' : 'fa-moon';
        const text = isDark ? 'Light Mode' : 'Dark Mode';

        if (footerToggle) footerToggle.innerHTML = `<i class="fas ${icon}"></i> ${text}`;
        if (headerToggle) {
            headerToggle.className = `fas ${icon} theme-btn-icon`;
            headerToggle.style.color = isDark ? '#facc15' : 'var(--text-muted)';
        }
        if (mobileToggle) {
            mobileToggle.className = `fas ${icon} theme-btn-icon`;
            mobileToggle.style.color = isDark ? '#facc15' : 'var(--text-muted)';
        }
    }

    exportTasks() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.tasks, null, 2));
        const downloadAnchorNode = document.createElement('a');
        downloadAnchorNode.setAttribute("href", dataStr);
        downloadAnchorNode.setAttribute("download", "praveena_tasks.json");
        document.body.appendChild(downloadAnchorNode);
        downloadAnchorNode.click();
        downloadAnchorNode.remove();
        alert('Tasks exported as praveena_tasks.json! 📁');
    }

    save() {
        localStorage.setItem('pro_tasks', JSON.stringify(this.tasks));
        localStorage.setItem('pro_lists', JSON.stringify(this.lists));
        localStorage.setItem('pro_tags', JSON.stringify(this.tags));
        this.updateStats();
    }

    updateStats() {
        const todayStr = new Date().toISOString().split('T')[0];
        const counts = {
            today: this.tasks.filter(t => t.date === todayStr && !t.completed).length,
            upcoming: this.tasks.filter(t => t.date > todayStr && !t.completed).length,
            completed: this.tasks.filter(t => t.completed).length
        };

        if (document.getElementById('today-count-badge')) document.getElementById('today-count-badge').innerText = counts.today;
        if (document.getElementById('today-count-large')) document.getElementById('today-count-large').innerText = counts.today;
        if (document.getElementById('upcoming-count')) document.getElementById('upcoming-count').innerText = counts.upcoming;
        if (document.getElementById('completed-count')) document.getElementById('completed-count').innerText = counts.completed;

        this.lists.forEach(l => {
            const el = document.getElementById(`${l.toLowerCase().replace(/\s/g, '')}-count`);
            if (el) el.innerText = this.tasks.filter(t => t.list === l && !t.completed).length;
        });
    }

    renderTasks() {
        const listContainer = document.getElementById('task-list');
        listContainer.innerHTML = '';
        const todayStr = new Date().toISOString().split('T')[0];

        let filtered = [];
        if (this.currentView === 'today') {
            filtered = this.tasks.filter(t => t.date === todayStr && !t.completed);
            document.getElementById('view-title').innerHTML = `Today <span class="large-badge">${filtered.length}</span>`;
        } else if (this.currentView === 'upcoming') {
            filtered = this.tasks.filter(t => t.date > todayStr && !t.completed);
            document.getElementById('view-title').innerHTML = `Upcoming <span class="large-badge">${filtered.length}</span>`;
        } else if (this.currentView === 'completed') {
            filtered = this.tasks.filter(t => t.completed);
            document.getElementById('view-title').innerHTML = `Completed <span class="large-badge">${filtered.length}</span>`;
        } else if (this.currentView === 'calendar') {
            filtered = this.tasks.filter(t => !t.completed);
            document.getElementById('view-title').innerHTML = `Calendar View`;
        } else if (this.currentView === 'sticky') {
            filtered = this.tasks.filter(t => t.description.length > 0 && !t.completed);
            document.getElementById('view-title').innerHTML = `Sticky Wall`;
        } else {
            filtered = this.tasks.filter(t => t.list === this.currentView && !t.completed);
            document.getElementById('view-title').innerHTML = `${this.currentView} <span class="large-badge">${filtered.length}</span>`;
        }

        filtered.forEach(task => {
            const item = document.createElement('div');
            item.className = 'task-item';
            if (this.selectedTaskId === task.id) item.classList.add('active-task');
            item.onclick = () => this.showDetails(task.id);

            item.innerHTML = `
                <div class="task-checkbox" onclick="event.stopPropagation(); app.toggleComplete(${task.id})">
                    ${task.completed ? '<i class="fas fa-check" style="color: #2563eb;"></i>' : ''}
                </div>
                <div class="task-info">
                    <div class="task-title" style="${task.completed ? 'text-decoration: line-through; opacity: 0.6' : ''}">${task.title}</div>
                    <div class="task-meta">
                        <div class="meta-item"><i class="far fa-calendar"></i> ${task.date}</div>
                        <div class="meta-item"><span class="badge">${task.subtasks.length} Subtasks</span></div>
                    </div>
                </div>
                <i class="fas fa-chevron-right"></i>
            `;
            listContainer.appendChild(item);
        });
    }

    renderSidebarLists() {
        const container = document.getElementById('category-list');
        const addBtn = document.getElementById('add-list-btn');
        container.innerHTML = '';

        this.lists.forEach(l => {
            const li = document.createElement('li');
            li.dataset.list = l;
            if (this.currentView === l) li.className = 'active';
            const safeId = l.toLowerCase().replace(/\s/g, '');
            li.innerHTML = `<span class="color-dot ${safeId}"></span> ${l} <span class="badge" id="${safeId}-count">0</span>`;
            li.onclick = () => {
                this.currentView = l;
                this.updateActiveNav(li);
                this.renderTasks();
            };
            container.appendChild(li);
        });
        container.appendChild(addBtn);
        this.updateStats();
    }

    renderSidebarTags() {
        const container = document.getElementById('tags-container');
        const addBtn = document.getElementById('add-tag-btn');
        container.innerHTML = '';
        this.tags.forEach(t => {
            const span = document.createElement('span');
            span.className = 'tag';
            span.innerText = t;
            container.appendChild(span);
        });
        container.appendChild(addBtn);
    }

    updateActiveNav(el) {
        document.querySelectorAll('.nav-list li').forEach(li => li.classList.remove('active'));
        el.classList.add('active');
    }

    showDetails(id) {
        this.selectedTaskId = id;
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;

        this.renderTasks();

        document.getElementById('detail-title').value = task.title;
        document.getElementById('detail-desc').value = task.description || '';

        const listSelect = document.getElementById('detail-list');
        listSelect.innerHTML = this.lists.map(l => `<option value="${l}">${l}</option>`).join('');
        listSelect.value = task.list;

        const details = document.getElementById('details-panel');
        if (details) details.classList.add('active');

        document.getElementById('detail-date').value = task.date;
        this.renderTaskTags(task);
        this.renderSubtasks(task.subtasks);
    }

    renderTaskTags(task) {
        const tagContainer = document.getElementById('detail-tags-list');
        tagContainer.innerHTML = (task.tags || []).map(t => `
            <span class="tag">${t} <i class="fas fa-times" style="font-size: 8px; margin-left: 5px; cursor: pointer;" onclick="app.removeTaskTag('${t}')"></i></span>
        `).join('');
    }

    renderSubtasks(subtasks) {
        const list = document.getElementById('subtask-list');
        list.innerHTML = '';
        subtasks.forEach((st, idx) => {
            const item = document.createElement('div');
            item.className = 'subtask-item';

            item.innerHTML = `
                <div class="subtask-main">
                    <input type="checkbox" ${st.completed ? 'checked' : ''} onchange="app.toggleSubtask(${idx})">
                    <input type="text" value="${st.text}" onchange="app.updateSubtask(${idx}, this.value)">
                </div>
                <div class="subtask-desc-area">
                    <textarea id="sub-desc-${idx}" class="subtask-description" placeholder="Subtask details..." onchange="app.updateSubtaskDesc(${idx}, this.value)">${st.description || ''}</textarea>
                    <i class="fas fa-microphone sub-voice-btn" onclick="app.startSubtaskVoice(${idx})"></i>
                </div>
            `;
            list.appendChild(item);
        });
    }

    toggleComplete(id) {
        const task = this.tasks.find(t => t.id === id);
        if (task) {
            task.completed = !task.completed;
            this.save();
            this.renderTasks();
            if (task.completed && this.selectedTaskId === id && this.currentView !== 'completed') {
                this.selectedTaskId = null;
                this.clearDetails();
            }
        }
    }

    updateTask() {
        if (!this.selectedTaskId) return;
        const task = this.tasks.find(t => t.id === this.selectedTaskId);
        if (task) {
            task.title = document.getElementById('detail-title').value;
            task.description = document.getElementById('detail-desc').value;
            task.list = document.getElementById('detail-list').value;
            task.date = document.getElementById('detail-date').value;
            this.save();
            this.renderTasks();
            alert('Saved! ✅');
        }
    }

    deleteTask() {
        if (!this.selectedTaskId) return;
        if (confirm('Delete this task?')) {
            this.tasks = this.tasks.filter(t => t.id !== this.selectedTaskId);
            this.selectedTaskId = null;
            this.save();
            this.renderTasks();
            this.clearDetails();
        }
    }

    clearDetails() {
        if (document.getElementById('detail-title')) document.getElementById('detail-title').value = '';
        if (document.getElementById('detail-desc')) document.getElementById('detail-desc').value = '';
        if (document.getElementById('subtask-list')) document.getElementById('subtask-list').innerHTML = '';
        if (document.getElementById('detail-tags-list')) document.getElementById('detail-tags-list').innerHTML = '';
    }

    addNewTask() {
        const newTask = {
            id: Date.now(),
            title: 'New Task',
            completed: false,
            list: 'Personal',
            date: new Date().toISOString().split('T')[0],
            subtasks: [],
            tags: [],
            description: ''
        };
        this.tasks.push(newTask);
        this.save();
        this.renderTasks();
        this.showDetails(newTask.id);
    }

    addNewList() {
        const name = prompt('Enter List Name:');
        if (name && !this.lists.includes(name)) {
            this.lists.push(name);
            this.save();
            this.renderSidebarLists();
        }
    }

    addNewTag() {
        const name = prompt('Enter global Tag Name:');
        if (name && !this.tags.includes(name)) {
            this.tags.push(name);
            this.save();
            this.renderSidebarTags();
        }
    }

    addTaskTag() {
        if (!this.selectedTaskId) return;
        const name = prompt('Enter Tag for this task:');
        if (name) {
            const task = this.tasks.find(t => t.id === this.selectedTaskId);
            if (task) {
                if (!task.tags) task.tags = [];
                if (!task.tags.includes(name)) {
                    task.tags.push(name);
                    this.save();
                    this.renderTaskTags(task);
                }
            }
        }
    }

    removeTaskTag(tagName) {
        if (!this.selectedTaskId) return;
        const task = this.tasks.find(t => t.id === this.selectedTaskId);
        if (task) {
            task.tags = task.tags.filter(t => t !== tagName);
            this.save();
            this.renderTaskTags(task);
        }
    }

    toggleSubtask(idx) {
        const task = this.tasks.find(t => t.id === this.selectedTaskId);
        if (task) {
            task.subtasks[idx].completed = !task.subtasks[idx].completed;
            this.save();
        }
    }

    updateSubtask(idx, val) {
        const task = this.tasks.find(t => t.id === this.selectedTaskId);
        if (task) {
            task.subtasks[idx].text = val;
            this.save();
        }
    }

    updateSubtaskDesc(idx, val) {
        const task = this.tasks.find(t => t.id === this.selectedTaskId);
        if (task) {
            task.subtasks[idx].description = val;
            this.save();
        }
    }

    setupEventListeners() {
        document.getElementById('save-task').onclick = () => this.updateTask();
        document.getElementById('delete-task').onclick = () => this.deleteTask();
        document.getElementById('open-add-task').onclick = () => this.addNewTask();
        document.getElementById('add-subtask').onclick = () => {
            const task = this.tasks.find(t => t.id === this.selectedTaskId);
            if (task) {
                task.subtasks.push({ text: 'New subtask', completed: false, description: '' });
                this.renderSubtasks(task.subtasks);
            }
        };

        document.getElementById('add-list-btn').onclick = () => this.addNewList();
        document.getElementById('add-tag-btn').onclick = () => this.addNewTag();

        // Theme and Export buttons
        document.getElementById('theme-toggle').onclick = () => this.toggleTheme();
        document.getElementById('theme-toggle-btn').onclick = () => this.toggleTheme();
        if (document.getElementById('theme-toggle-btn-mobile')) {
            document.getElementById('theme-toggle-btn-mobile').onclick = () => this.toggleTheme();
        }
        document.getElementById('export-tasks').onclick = () => this.exportTasks();

        // Responsive Toggles
        const sidebar = document.getElementById('sidebar');
        const details = document.getElementById('details-panel');

        document.getElementById('menu-toggle').onclick = () => sidebar.classList.add('active');
        document.getElementById('sidebar-close').onclick = () => sidebar.classList.remove('active');
        document.getElementById('close-details').onclick = () => details.classList.remove('active');

        document.querySelectorAll('.nav-list li[data-view]').forEach(li => {
            li.onclick = () => {
                this.currentView = li.dataset.view;
                this.updateActiveNav(li);
                this.renderTasks();
                const sidebar = document.getElementById('sidebar');
                if (window.innerWidth <= 768) sidebar.classList.remove('active');
            };
        });

        document.getElementById('search-input').oninput = (e) => {
            const val = e.target.value.toLowerCase();
            const filtered = this.tasks.filter(t => t.title.toLowerCase().includes(val));
            this.renderFilteredTasks(filtered);
        };
    }

    renderFilteredTasks(filtered) {
        const container = document.getElementById('task-list');
        container.innerHTML = filtered.length ? '' : '<p style="padding: 20px; color: #666; text-align: center;">No tasks found.</p>';
        filtered.forEach(task => {
            const item = document.createElement('div');
            item.className = 'task-item';
            item.onclick = () => this.showDetails(task.id);
            item.innerHTML = `
                <div class="task-checkbox" onclick="event.stopPropagation(); app.toggleComplete(${task.id})">
                    ${task.completed ? '<i class="fas fa-check" style="color: #2563eb;"></i>' : ''}
                </div>
                <div class="task-info">
                    <div class="task-title" style="${task.completed ? 'text-decoration: line-through; opacity: 0.6' : ''}">${task.title}</div>
                    <div class="task-meta"><div class="meta-item"><i class="far fa-calendar"></i> ${task.date}</div></div>
                </div>
                <i class="fas fa-chevron-right"></i>
            `;
            container.appendChild(item);
        });
    }

    initVoice() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) return;

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.lang = 'en-US';
        this.recognition.interimResults = false;

        const voiceTitleBtn = document.getElementById('voice-title');
        const voiceDescBtn = document.getElementById('voice-desc');

        voiceTitleBtn.onclick = () => this.startVoice('detail-title', voiceTitleBtn);
        voiceDescBtn.onclick = () => this.startVoice('detail-desc', voiceDescBtn);
    }

    startVoice(targetId, btnEl) {
        const target = document.getElementById(targetId);
        btnEl.classList.add('listening');
        this.recognition.start();

        this.recognition.onresult = (event) => {
            const text = event.results[0][0].transcript;
            if (target.tagName === 'TEXTAREA') {
                target.value += (target.value ? ' ' : '') + text;
            } else {
                target.value = text;
            }
            btnEl.classList.remove('listening');
        };

        this.recognition.onspeechend = () => {
            this.recognition.stop();
            btnEl.classList.remove('listening');
        };

        this.recognition.onerror = () => {
            btnEl.classList.remove('listening');
        };
    }

    startSubtaskVoice(idx) {
        const target = document.getElementById(`sub-desc-${idx}`);
        const btn = target.nextElementSibling; // The microphone icon
        this.startVoice(`sub-desc-${idx}`, btn);
    }
}

const app = new TodoApp();
window.app = app;
