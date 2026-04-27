/* ============================================================
   js/dashboard.js - Inteligência SaaS Premium EstudoTeca (v3.4)
   ============================================================ */

const App = {
    currentDate: new Date(), // Controle do calendário
    selectedDate: null,      // Data para novo evento
    events: [],              // Cache de eventos da API

    // 1. INICIALIZAÇÃO
    async init() {
        console.log("🚀 EstudoTeca SaaS Engine V3.4 Ativa...");
        
        // Bloqueio de Segurança (JWT Guard)
        if (!localStorage.getItem('token') || localStorage.getItem('isLogged') !== 'true') {
            window.location.href = 'login.html';
            return;
        }

        this.loadUserData();
        this.loadSubjects();
        
        // Carrega a aba salva ou inicia no Dashboard
        const lastTab = localStorage.getItem('lastTab') || 'inicio';
        this.showTab(lastTab);

        // Sincroniza Agenda e Notificações
        await this.fetchEvents();

        // Configura eventos de clique globais
        this.setupGlobalEvents();
    },

    // 2. CARREGAR DADOS DO USUÁRIO (SaaS Dynamic UI)
    loadUserData() {
        const name = localStorage.getItem('user_name') || 'Estudante';
        const firstName = name.split(' ')[0];

        // Atualiza elementos de texto
        document.getElementById('sidebar-user-name').innerText = name;
        document.getElementById('header-user-name').innerText = firstName;
        
        const welcomeMsg = document.getElementById('welcome-msg');
        if (welcomeMsg) welcomeMsg.innerText = `Bem-vindo de volta, ${firstName}! 🚀`;
        
        document.getElementById('edit-name').value = name;
        
        // Gera Avatar SaaS Nítido (UI-Avatars)
        const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=ffb703&color=023047&bold=true&size=128`;
        
        const sidebarImg = document.getElementById('sidebar-avatar-img');
        const headerImg = document.getElementById('header-avatar-img');
        
        if(sidebarImg) sidebarImg.src = avatarUrl;
        if(headerImg) headerImg.src = avatarUrl;
    },

    // 3. LOGICA DA AGENDA (FILTRAGEM E NOTIFICAÇÕES)
    async fetchEvents() {
        try {
            this.events = await apiService.getEvents();
            this.renderCalendar();
            this.renderAgendaPanels();
            this.renderNotifDropdown();
        } catch (error) {
            console.error("Erro na agenda:", error);
        }
    },

    renderAgendaPanels() {
        const today = new Date().toISOString().split('T')[0];
        const todayList = document.getElementById('side-today-list');
        const upcomingList = document.getElementById('side-upcoming-list');
        if (!todayList || !upcomingList) return;

        const eventsToday = this.events.filter(ev => ev.date === today);
        const eventsUpcoming = this.events.filter(ev => ev.date > today);

        const template = (ev) => `
            <div class="side-item">
                <div>
                    <strong>${ev.title}</strong>
                    <span>${ev.date.split('-').reverse().join('/')}</span>
                </div>
                <button class="btn-del-event" onclick="App.handleDeleteEvent('${ev._id}')">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        `;

        todayList.innerHTML = eventsToday.length ? eventsToday.map(template).join('') : '<p class="text-muted">Nada para hoje.</p>';
        upcomingList.innerHTML = eventsUpcoming.length ? eventsUpcoming.map(template).join('') : '<p class="text-muted">Sem compromissos.</p>';
        
        // Bolinha de notificação
        const dot = document.getElementById('notif-dot');
        if (eventsToday.length > 0) dot.classList.remove('hidden');
        else dot.classList.add('hidden');
    },

    renderNotifDropdown() {
        const list = document.getElementById('notif-list');
        if (!list) return;

        const today = new Date().toISOString().split('T')[0];
        const todayEvs = this.events.filter(ev => ev.date === today);
        const nextEvs = this.events.filter(ev => ev.date > today).slice(0, 3);

        let html = '';
        if (todayEvs.length) {
            html += `<p style="font-size:0.65rem; font-weight:800; color:var(--tiger); margin-bottom:8px">PARA HOJE</p>`;
            html += todayEvs.map(ev => `<div class="notif-item today"><strong>${ev.title}</strong></div>`).join('');
        }
        if (nextEvs.length) {
            html += `<p style="font-size:0.65rem; font-weight:800; color:var(--blue-green); margin:12px 0 8px">EM BREVE</p>`;
            html += nextEvs.map(ev => `<div class="notif-item"><strong>${ev.title}</strong><span>${ev.date.split('-').reverse().slice(0,2).join('/')}</span></div>`).join('');
        }

        list.innerHTML = html || '<p class="text-muted">Nenhum aviso pendente.</p>';
    },

    // 4. CALENDÁRIO VISUAL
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
        const todayStr = new Date().toISOString().split('T')[0];

        for (let i = 0; i < firstDay; i++) {
            grid.innerHTML += `<div class="day-cell not-current"></div>`;
        }

        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const isToday = dateStr === todayStr;
            const dayEvents = this.events.filter(ev => ev.date === dateStr);
            const eventHtml = dayEvents.map(ev => `<div class="event-tag">${ev.title}</div>`).join('');

            const cell = document.createElement('div');
            cell.className = `day-cell ${isToday ? 'today' : ''}`;
            cell.innerHTML = `<span class="day-number">${day}</span>${eventHtml}`;
            cell.onclick = () => this.openEventModal(dateStr);
            grid.appendChild(cell);
        }
    },

    changeMonth(offset) {
        this.currentDate.setMonth(this.currentDate.getMonth() + offset);
        this.renderCalendar();
    },

    // 5. NAVEGAÇÃO E ACORDIONS
    showTab(tabId) {
        document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));

        const target = document.getElementById(`tab-${tabId}`);
        if (target) target.classList.add('active');

        const link = document.querySelector(`.nav-link[onclick*="'${tabId}'"]`);
        if (link) link.classList.add('active');

        localStorage.setItem('lastTab', tabId);
        if (tabId === 'agenda') this.renderCalendar();
    },

    toggleAccordion(id) {
        const acc = document.getElementById(id);
        const isOpen = acc.classList.contains('active');
        document.querySelectorAll('.profile-accordion').forEach(a => a.classList.remove('active'));
        if (!isOpen) acc.classList.add('active');
    },

    toggleNotifDropdown() {
        document.getElementById('notifDropdown').classList.toggle('active');
    },

    setupGlobalEvents() {
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.profile-accordion')) {
                document.querySelectorAll('.profile-accordion').forEach(a => a.classList.remove('active'));
            }
            if (!e.target.closest('.notif-wrapper')) {
                const drop = document.getElementById('notifDropdown');
                if(drop) drop.classList.remove('active');
            }
        });
    },

    // 6. CRUD E MODAIS
    async handleCreateEvent() {
        const title = document.getElementById('event-title').value;
        if (!title) return notify("Defina um assunto para o estudo.", "error");
        try {
            await apiService.createEvent({ title, date: this.selectedDate });
            notify("Agenda atualizada!", "success");
            this.closeEventModal();
            await this.fetchEvents();
        } catch (error) { notify(error.message, "error"); }
    },

    async handleDeleteEvent(id) {
        if (!confirm("Excluir este compromisso?")) return;
        try {
            await apiService.deleteEvent(id);
            notify("Removido.");
            await this.fetchEvents();
        } catch (error) { notify(error.message, "error"); }
    },

    openEventModal(dateStr) {
        this.selectedDate = dateStr;
        document.getElementById('selected-date-label').innerText = dateStr.split('-').reverse().join('/');
        document.getElementById('eventQuickModal').classList.add('active');
    },

    closeEventModal() { document.getElementById('eventQuickModal').classList.remove('active'); },
    openConfigModal() { document.getElementById('configModal').classList.add('active'); },
    closeConfigModal() { document.getElementById('configModal').classList.remove('active'); },
    openProfileModal() { document.getElementById('profileModal').classList.add('active'); },
    closeProfileModal() { document.getElementById('profileModal').classList.remove('active'); },

    async handleProfileUpdate() {
        const newName = document.getElementById('edit-name').value;
        try {
            await apiService.updateProfile(localStorage.getItem('user_id'), newName);
            notify("Perfil atualizado!", "success");
            this.loadUserData();
            this.closeProfileModal();
        } catch (error) { notify(error.message, "error"); }
    },

    async handleAccountDelete() {
        if (!confirm("⚠️ Deletar sua conta removerá todos os seus dados. Confirmar?")) return;
        try {
            await apiService.deleteAccount(localStorage.getItem('user_id'));
            notify("Até a próxima!");
            setTimeout(() => apiService.logout(), 1500);
        } catch (error) { notify(error.message, "error"); }
    },

    // 7. CARREGAMENTO DE DISCIPLINAS SaaS
    loadSubjects() {
        const grid = document.getElementById('disciplinas-grid');
        if (!grid) return;
        const materias = [
            { n: 'Biologia', i: 'dna', c: 'bio', p: 65 },
            { n: 'Matemática', i: 'calculator', c: 'math', p: 30 },
            { n: 'Física', i: 'atom', c: 'math', p: 50 },
            { n: 'História', i: 'scroll', c: 'bio', p: 75 }
        ];
        grid.innerHTML = materias.map(m => `
            <div class="subject-card">
                <div class="subject-head">
                    <div class="subject-icon ${m.c}"><i class="fa-solid fa-${m.i}"></i></div>
                    <h3>${m.n}</h3>
                </div>
                <div class="progress-container"><div class="progress-bar" style="width: ${m.p}%"></div></div>
                <div class="subject-actions">
                    <button class="btn btn-primary" style="flex:1">Estudar</button>
                    <button class="btn btn-secondary" style="flex:1">Revisão</button>
                </div>
            </div>
        `).join('');
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());