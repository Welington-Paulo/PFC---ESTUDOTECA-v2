/* ============================================================
   js/dashboard.js - Inteligência SaaS Premium (V4.0)
   ============================================================ */

const App = {
    currentDate: new Date(),
    selectedDate: null,
    events: [],
    
    // Lista completa de matérias do Ensino Médio
    subjects: [
        { id: 'mat', name: 'Matemática', cat: 'exatas', icon: 'fa-calculator' },
        { id: 'por', name: 'Português', cat: 'linguagens', icon: 'fa-language' },
        { id: 'fis', name: 'Física', cat: 'exatas', icon: 'fa-atom' },
        { id: 'qui', name: 'Química', cat: 'exatas', icon: 'fa-flask-vial' },
        { id: 'bio', name: 'Biologia', cat: 'biologicas', icon: 'fa-dna' },
        { id: 'his', name: 'História', cat: 'humanas', icon: 'fa-scroll' },
        { id: 'geo', name: 'Geografia', cat: 'humanas', icon: 'fa-earth-americas' },
        { id: 'fil', name: 'Filosofia', cat: 'humanas', icon: 'fa-brain' },
        { id: 'soc', name: 'Sociologia', cat: 'humanas', icon: 'fa-users-rectangle' },
        { id: 'ing', name: 'Inglês', cat: 'linguagens', icon: 'fa-comment-dots' },
        { id: 'art', name: 'Artes', cat: 'linguagens', icon: 'fa-palette' }
    ],

    // 1. INICIALIZAÇÃO
    async init() {
        console.log("🚀 EstudoTeca Engine V4.0 Iniciada...");
        
        // Proteção de Login
        if (!localStorage.getItem('token')) {
            window.location.href = 'login.html';
            return;
        }

        this.loadUserData();
        this.renderAllSubjects();
        this.setupEventListeners();
        
        // Inicia na aba padrão
        const lastTab = localStorage.getItem('lastTab') || 'inicio';
        this.showTab(lastTab);

        // Carrega Agenda
        await this.fetchEvents();
    },

    // 2. CARREGAR DADOS DO USUÁRIO
    loadUserData() {
        const name = localStorage.getItem('user_name') || 'Estudante';
        document.getElementById('sidebar-user-name').innerText = name;
        document.getElementById('edit-name').value = name;
        
        const firstName = name.split(' ')[0];
        const welcomeMsg = document.getElementById('welcome-msg');
        if (welcomeMsg) welcomeMsg.innerText = `Olá, ${firstName}! 👋`;

        // Avatar Dinâmico
        const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=fbbf24&color=0f172a&bold=true`;
        document.getElementById('sidebar-avatar-img').src = avatarUrl;
    },

    // 3. RENDERIZAR DISCIPLINAS (O GRANDE DIFERENCIAL)
    renderAllSubjects() {
        const container = document.getElementById('subjects-container');
        if (!container) return;

        container.innerHTML = this.subjects.map(subject => `
            <div class="subject-card" data-category="${subject.cat}">
                <div class="subject-info">
                    <div class="subject-icon ${subject.cat}">
                        <i class="fa-solid ${subject.icon}"></i>
                    </div>
                    <div class="subject-text">
                        <h3>${subject.name}</h3>
                        <span>Área: ${subject.cat.toUpperCase()}</span>
                    </div>
                </div>

                <div class="progress-box">
                    <div class="progress-bar-bg">
                        <div class="progress-fill" style="width: ${Math.floor(Math.random() * 100)}%"></div>
                    </div>
                    <span class="progress-label">Progresso do Módulo</span>
                </div>

                <!-- Seletor de Ano dentro da Matéria -->
                <div class="year-selector" id="year-for-${subject.id}">
                    <button class="btn-year-sm active" onclick="App.setSubjectYear('${subject.id}', 1)">1º Ano</button>
                    <button class="btn-year-sm" onclick="App.setSubjectYear('${subject.id}', 2)">2º Ano</button>
                    <button class="btn-year-sm" onclick="App.setSubjectYear('${subject.id}', 3)">3º Ano</button>
                </div>

                <div class="subject-footer">
                    <button class="btn-study" onclick="App.openActivities('${subject.name}')">
                        Estudar <i class="fa-solid fa-laptop-code"></i>
                    </button>
                    <button class="btn-review" onclick="App.openReview('${subject.name}')">
                        Revisão
                    </button>
                </div>
            </div>
        `).join('');
    },

    // Trocar o ano de uma matéria específica
    setSubjectYear(subjectId, year) {
        const container = document.getElementById(`year-for-${subjectId}`);
        const buttons = container.querySelectorAll('.btn-year-sm');
        
        buttons.forEach((btn, index) => {
            if (index === year - 1) btn.classList.add('active');
            else btn.classList.remove('active');
        });

        notify(`${year}º Ano selecionado para esta matéria.`);
    },

    // 4. SISTEMA DE MODAIS E AÇÕES
    openActivities(subjectName) {
        notify(`Abrindo Atividades de ${subjectName}...`, 'info');
        // Aqui você pode redirecionar para uma página de exercícios ou abrir um modal
        this.showTab('atividades'); 
    },

    openReview(subjectName) {
        const modal = document.getElementById('studyModal');
        document.getElementById('study-subject-tag').innerText = "Módulo de Revisão";
        document.getElementById('study-title').innerText = `Revisando Conteúdo: ${subjectName}`;
        
        modal.classList.remove('hidden');
    },

    closeStudyModal() {
        document.getElementById('studyModal').classList.add('hidden');
    },

    // 5. NAVEGAÇÃO DE ABAS
    showTab(tabId) {
        document.querySelectorAll('.tab-pane').forEach(tab => tab.classList.remove('active'));
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));

        const targetTab = document.getElementById(`tab-${tabId}`);
        if (targetTab) targetTab.classList.add('active');

        // Marca o item da sidebar como ativo
        const navItems = document.querySelectorAll('.nav-item');
        navItems.forEach(item => {
            if (item.getAttribute('onclick').includes(tabId)) {
                item.classList.add('active');
            }
        });

        localStorage.setItem('lastTab', tabId);
        if (tabId === 'agenda') this.renderCalendar();
    },

    // 6. AGENDA E CALENDÁRIO
    async fetchEvents() {
        try {
            this.events = await apiService.getEvents();
            this.renderCalendar();
            this.renderUpcomingTasks();
        } catch (e) { console.error("Erro ao carregar agenda"); }
    },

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
            
            const dayEl = document.createElement('div');
            dayEl.className = `day-cell ${hasEvent ? 'has-event' : ''}`;
            dayEl.innerHTML = `<span>${day}</span>${hasEvent ? '<div class="ev-dot"></div>' : ''}`;
            dayEl.onclick = () => this.openEventModal(dateStr);
            grid.appendChild(dayEl);
        }
    },

    renderUpcomingTasks() {
        const list = document.getElementById('side-upcoming-list');
        if (!list) return;

        if (this.events.length === 0) {
            list.innerHTML = '<p class="text-muted">Nenhum estudo agendado.</p>';
            return;
        }

        list.innerHTML = this.events.slice(0, 5).map(ev => `
            <div class="task-item">
                <div class="task-info">
                    <strong>${ev.title}</strong>
                    <small>${ev.date.split('-').reverse().join('/')}</small>
                </div>
                <button onclick="App.handleDeleteEvent('${ev._id}')"><i class="fa-solid fa-trash"></i></button>
            </div>
        `).join('');
    },

    // 7. EVENTOS E CONFIGURAÇÕES
    setupEventListeners() {
        // Toggle Sidebar Profile
        const profileCard = document.getElementById('sidebarProfileAccordion');
        if (profileCard) {
            profileCard.addEventListener('click', (e) => {
                e.stopPropagation();
                profileCard.classList.toggle('active');
            });
        }

        // Fechar menus ao clicar fora
        document.addEventListener('click', () => {
            if (profileCard) profileCard.classList.remove('active');
        });
    },

    toggleNotifDropdown() {
        document.getElementById('notifDropdown').classList.toggle('active');
    },

    openEventModal(date) {
        this.selectedDate = date;
        document.getElementById('selected-date-label').innerText = date.split('-').reverse().join('/');
        document.getElementById('eventQuickModal').classList.remove('hidden');
    },

    closeEventModal() {
        document.getElementById('eventQuickModal').classList.add('hidden');
    },

    async handleCreateEvent() {
        const title = document.getElementById('event-title').value;
        if (!title) return notify("Diga o que vai estudar!", "error");

        try {
            await apiService.createEvent({ title, date: this.selectedDate });
            notify("Estudo agendado com sucesso!");
            this.closeEventModal();
            this.fetchEvents();
        } catch (e) { notify("Erro ao agendar", "error"); }
    },

    async handleDeleteEvent(id) {
        if (!confirm("Remover este compromisso?")) return;
        try {
            await apiService.deleteEvent(id);
            notify("Compromisso removido.");
            this.fetchEvents();
        } catch (e) { notify("Erro ao excluir", "error"); }
    },

    openProfileModal() { document.getElementById('profileModal').classList.remove('hidden'); },
    closeProfileModal() { document.getElementById('profileModal').classList.add('hidden'); },

    async handleProfileUpdate() {
        const name = document.getElementById('edit-name').value;
        const id = localStorage.getItem('user_id');
        try {
            await apiService.updateProfile(id, name);
            notify("Perfil atualizado!");
            this.loadUserData();
            this.closeProfileModal();
        } catch (e) { notify("Erro ao atualizar", "error"); }
    },

    async handleAccountDelete() {
        if (!confirm("⚠️ ATENÇÃO: Isso apagará TUDO. Deseja continuar?")) return;
        const id = localStorage.getItem('user_id');
        try {
            await apiService.deleteAccount(id);
            apiService.logout();
        } catch (e) { notify("Erro ao excluir", "error"); }
    }
};

// Inicializa o App quando o DOM carregar
document.addEventListener('DOMContentLoaded', () => App.init());