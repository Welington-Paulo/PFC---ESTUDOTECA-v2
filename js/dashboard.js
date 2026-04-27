/* ============================================================
   js/dashboard.js - Inteligência SaaS (V4.5)
   ============================================================ */

const App = {
    currentDate: new Date(),
    events: [],
    subjects: [
        { id: 'mat', name: 'Matemática', cat: 'exatas', icon: 'fa-calculator' },
        { id: 'por', name: 'Português', cat: 'linguagens', icon: 'fa-language' },
        { id: 'fis', name: 'Física', cat: 'exatas', icon: 'fa-atom' },
        { id: 'qui', name: 'Química', cat: 'exatas', icon: 'fa-flask-vial' },
        { id: 'bio', name: 'Biologia', cat: 'biologicas', icon: 'fa-dna' },
        { id: 'his', name: 'História', cat: 'humanas', icon: 'fa-scroll' },
        { id: 'geo', name: 'Geografia', cat: 'humanas', icon: 'fa-earth-americas' }
    ],

    async init() {
        console.log("🚀 EstudoTeca Engine V4.5 Ativa...");
        
        if (!localStorage.getItem('token')) {
            window.location.href = 'login.html';
            return;
        }

        this.loadUserData();
        this.loadSubjects();
        this.setupSidebarEvents();
        
        // Inicia na aba salva ou no início
        const lastTab = localStorage.getItem('lastTab') || 'inicio';
        this.showTab(lastTab);

        await this.fetchEvents();
    },

    // 1. TROCA DE SEÇÕES (ISOLAMENTO)
    showTab(tabId) {
        // Esconde todas as seções
        document.querySelectorAll('.tab-pane').forEach(tab => tab.classList.remove('active'));
        // Remove active de todos os links da sidebar
        document.querySelectorAll('.nav-item').forEach(link => link.classList.remove('active'));

        // Ativa a seção clicada
        const target = document.getElementById(`tab-${tabId}`);
        if (target) target.classList.add('active');

        // Ativa o link correspondente na sidebar
        const navLink = document.querySelector(`.nav-item[onclick*="'${tabId}'"]`);
        if (navLink) navLink.classList.add('active');

        localStorage.setItem('lastTab', tabId);
        if (tabId === 'cronograma') this.renderCalendar();
    },

    // 2. LÓGICA DE NOTIFICAÇÕES (CORES E STATUS)
    async fetchEvents() {
        try {
            this.events = await apiService.getEvents();
            this.renderNotifDropdown();
            this.renderUpcomingTasks();
        } catch (e) { console.error("Erro ao buscar agenda"); }
    },

    renderNotifDropdown() {
        const list = document.getElementById('notif-list');
        const dot = document.getElementById('notif-dot');
        if (!list) return;

        const today = new Date().toISOString().split('T')[0];
        const threeDaysAgo = new Date();
        threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

        // Filtra eventos (remove sucessos com mais de 3 dias)
        const filteredEvents = this.events.filter(ev => {
            if (ev.completed && new Date(ev.updatedAt) < threeDaysAgo) return false;
            return true;
        });

        if (filteredEvents.length === 0) {
            list.innerHTML = '<p class="text-muted" style="padding:20px">Nenhum aviso.</p>';
            dot.classList.add('hidden');
            return;
        }

        dot.classList.remove('hidden');

        list.innerHTML = filteredEvents.map(ev => {
            let statusClass = '';
            let statusText = '';

            if (ev.completed) {
                statusClass = 'status-success';
                statusText = '(Sucesso)';
            } else if (ev.date < today) {
                statusClass = 'status-pending';
                statusText = '(Pendente)';
            } else if (ev.date === today) {
                statusClass = 'status-today';
                statusText = '(Hoje)';
            } else {
                statusClass = 'status-upcoming';
                statusText = '(Agendado)';
            }

            return `
                <div class="notif-item ${statusClass}">
                    <strong>${ev.title} ${statusText}</strong>
                    <small>${ev.date.split('-').reverse().join('/')}</small>
                </div>
            `;
        }).join('');
    },

    // 3. CENTRALIZAÇÃO E MODAIS
    openProfileModal() {
        document.getElementById('profileModal').classList.remove('hidden');
        document.getElementById('edit-name').value = localStorage.getItem('user_name');
    },
    closeProfileModal() { document.getElementById('profileModal').classList.add('hidden'); },

    openEventModal(date) {
        this.selectedDate = date;
        document.getElementById('selected-date-label').innerText = date.split('-').reverse().join('/');
        document.getElementById('eventQuickModal').classList.remove('hidden');
    },
    closeEventModal() { document.getElementById('eventQuickModal').classList.add('hidden'); },

    // 4. DISCIPLINAS
    loadSubjects() {
        const grid = document.getElementById('subjects-container');
        if (!grid) return;

        grid.innerHTML = this.subjects.map(subject => `
            <div class="subject-card">
                <div class="subject-info">
                    <div class="subject-icon ${subject.cat}"><i class="fa-solid ${subject.icon}"></i></div>
                    <div class="subject-text">
                        <h3>${subject.name}</h3>
                        <span>Área: ${subject.cat.toUpperCase()}</span>
                    </div>
                </div>
                <div class="progress-box">
                    <small>Progresso do Módulo</small>
                    <div class="progress-bar-bg"><div class="progress-fill" style="width: 40%"></div></div>
                </div>
                <div class="year-selector">
                    <button class="btn-year-sm active">1º Ano</button>
                    <button class="btn-year-sm">2º Ano</button>
                    <button class="btn-year-sm">3º Ano</button>
                </div>
                <div class="subject-footer">
                    <button class="btn-study">Estudar</button>
                    <button class="btn-review">Revisão</button>
                </div>
            </div>
        `).join('');
    },

    // 5. CRONOGRAMA (CALENDÁRIO)
    renderCalendar() {
        const grid = document.getElementById('calendar-grid');
        const label = document.getElementById('calendar-month-year');
        if (!grid) return;

        grid.innerHTML = '';
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();
        const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        label.innerText = `${monthNames[month]} ${year}`;

        const firstDay = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        for (let i = 0; i < firstDay; i++) {
            grid.innerHTML += `<div class="day-cell empty"></div>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const hasEvent = this.events.some(ev => ev.date === dateStr);
            const cell = document.createElement('div');
            cell.className = `day-cell ${hasEvent ? 'has-event' : ''}`;
            cell.innerHTML = `<span>${day}</span>${hasEvent ? '<div class="ev-dot"></div>' : ''}`;
            cell.onclick = () => this.openEventModal(dateStr);
            grid.appendChild(cell);
        }
    },

    // UTILITÁRIOS
    loadUserData() {
        const name = localStorage.getItem('user_name') || 'Estudante';
        document.getElementById('sidebar-user-name').innerText = name;
        document.getElementById('welcome-msg').innerText = `Olá, ${name.split(' ')[0]}! 👋`;
        document.getElementById('sidebar-avatar-img').src = `https://ui-avatars.com/api/?name=${name}&background=fbbf24&color=0f172a&bold=true`;
    },

    toggleAccordion(id) {
        document.getElementById(id).classList.toggle('active');
    },

    toggleNotifDropdown() {
        document.getElementById('notifDropdown').classList.toggle('hidden');
    },

    setupSidebarEvents() {
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.user-profile-card')) {
                document.getElementById('sidebarProfileAccordion').classList.remove('active');
            }
        });
    },

    async handleCreateEvent() {
        const title = document.getElementById('event-title').value;
        if (!title) return notify("Dê um título ao estudo", "error");
        try {
            await apiService.createEvent({ title, date: this.selectedDate });
            notify("Agendado!");
            this.closeEventModal();
            this.fetchEvents();
        } catch (e) { notify("Erro ao agendar", "error"); }
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());