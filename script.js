// ===== ИНИЦИАЛИЗАЦИЯ =====

// Данные в localStorage
let users = JSON.parse(localStorage.getItem('users')) || [
    { username: 'teacher1', password: '123', role: 'teacher' },
    { username: 'student1', password: '123', role: 'student' },
    { username: 'student2', password: '123', role: 'student' }
];

let assignments = JSON.parse(localStorage.getItem('assignments')) || [];
let submissions = JSON.parse(localStorage.getItem('submissions')) || [];
let grades = JSON.parse(localStorage.getItem('grades')) || [];

let currentUser = JSON.parse(sessionStorage.getItem('currentUser')) || null;
let currentAssignmentId = null;
let currentStudentSubmission = null;
let currentGradingStudent = null;

// Сохранение данных
function saveData() {
    localStorage.setItem('users', JSON.stringify(users));
    localStorage.setItem('assignments', JSON.stringify(assignments));
    localStorage.setItem('submissions', JSON.stringify(submissions));
    localStorage.setItem('grades', JSON.stringify(grades));
}

// ===== АУТЕНТИФИКАЦИЯ =====

function toggleRegister() {
    const loginForm = document.querySelector('.login-form');
    const registerForm = document.getElementById('registerForm');
    
    loginForm.style.display = loginForm.style.display === 'none' ? 'block' : 'none';
    registerForm.style.display = registerForm.style.display === 'none' ? 'block' : 'none';
}

function register() {
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value.trim();
    const role = document.getElementById('regRole').value;
    
    if (!username || !password) {
        alert('Пожалуйста, заполните все поля!');
        return;
    }
    
    if (users.some(u => u.username === username)) {
        alert('Пользователь с таким именем уже существует!');
        return;
    }
    
    users.push({ username, password, role });
    saveData();
    
    alert('Успешная регистрация! Теперь войдите в систему.');
    toggleRegister();
    
    document.getElementById('regUsername').value = '';
    document.getElementById('regPassword').value = '';
}

function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const role = document.getElementById('role').value;
    
    if (!username || !password) {
        alert('Пожалуйста, заполните все поля!');
        return;
    }
    
    const user = users.find(u => u.username === username && u.password === password && u.role === role);
    
    if (!user) {
        alert('Неверное имя пользователя, пароль или роль!');
        return;
    }
    
    currentUser = { username, role };
    sessionStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    
    showPage(role === 'teacher' ? 'teacherPage' : 'studentPage');
    
    if (role === 'teacher') {
        loadTeacherData();
    } else {
        loadStudentData();
    }
}

function logout() {
    currentUser = null;
    sessionStorage.removeItem('currentUser');
    showPage('loginPage');
}

function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
}

// ===== СТРАНИЦА УЧЕНИКА =====

function loadStudentData() {
    document.getElementById('studentName').textContent = currentUser.username;
    loadStudentAssignments();
}

function loadStudentAssignments() {
    const container = document.getElementById('studentAssignments');
    container.innerHTML = '';
    
    if (assignments.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>📭 Нет опубликованных заданий</p></div>';
        return;
    }
    
    assignments.forEach(assignment => {
        const submission = submissions.find(s => s.assignmentId === assignment.id && s.student === currentUser.username);
        const grade = grades.find(g => g.submissionId === submission?.id);
        
        let status = 'Не выполнено';
        let statusClass = 'status-pending';
        
        if (submission) {
            status = grade ? 'Оценено' : 'Отправлено';
            statusClass = grade ? 'status-graded' : 'status-submitted';
        }
        
        const card = document.createElement('div');
        card.className = 'assignment-card';
        card.onclick = () => openAssignmentModal(assignment.id);
        card.innerHTML = `
            <h3>${assignment.title}</h3>
            <p>${assignment.description.substring(0, 100)}...</p>
            <p><small>📅 ${new Date(assignment.createdAt).toLocaleDateString('ru-RU')}</small></p>
            <span class="assignment-status ${statusClass}">${status}</span>
            ${grade ? `<p style="margin-top: 10px; color: #28a745;"><strong>Оценка: ${grade.grade}/5</strong></p>` : ''}
        `;
        
        container.appendChild(card);
    });
}

function openAssignmentModal(assignmentId) {
    currentAssignmentId = assignmentId;
    const assignment = assignments.find(a => a.id === assignmentId);
    const submission = submissions.find(s => s.assignmentId === assignmentId && s.student === currentUser.username);
    const grade = grades.find(g => g.submissionId === submission?.id);
    
    document.getElementById('assignmentTitle').textContent = assignment.title;
    document.getElementById('assignmentDescription').textContent = assignment.description;
    document.getElementById('assignmentDate').textContent = new Date(assignment.createdAt).toLocaleDateString('ru-RU');
    
    const submissionSection = document.getElementById('submissionSection');
    const gradeSection = document.getElementById('gradeSection');
    
    if (submission) {
        submissionSection.style.display = 'none';
        gradeSection.style.display = 'block';
        document.getElementById('assignmentStatus').textContent = grade ? 'Оценено' : 'Отправлено';
        document.getElementById('studentGrade').textContent = grade ? `${grade.grade}/5` : 'В ожидании оценки';
        document.getElementById('studentComment').textContent = grade?.comment || '-';
    } else {
        submissionSection.style.display = 'block';
        gradeSection.style.display = 'none';
        document.getElementById('assignmentStatus').textContent = 'Не выполнено';
        document.getElementById('solutionText').value = '';
    }
    
    document.getElementById('assignmentModal').style.display = 'flex';
}

function closeModal() {
    document.getElementById('assignmentModal').style.display = 'none';
    currentAssignmentId = null;
}

function submitSolution() {
    const solutionText = document.getElementById('solutionText').value.trim();
    
    if (!solutionText) {
        alert('Пожалуйста, введите решение!');
        return;
    }
    
    const submissionId = Date.now().toString();
    submissions.push({
        id: submissionId,
        assignmentId: currentAssignmentId,
        student: currentUser.username,
        solution: solutionText,
        submittedAt: new Date().toISOString()
    });
    
    saveData();
    alert('✅ Решение отправлено!');
    closeModal();
    loadStudentAssignments();
}

// ===== СТРАНИЦА УЧИТЕЛЯ =====

function loadTeacherData() {
    document.getElementById('teacherName').textContent = currentUser.username;
    loadTeacherAssignments();
}

function loadTeacherAssignments() {
    const container = document.getElementById('teacherAssignments');
    container.innerHTML = '';
    
    const teacherAssignments = assignments.filter(a => a.teacher === currentUser.username);
    
    if (teacherAssignments.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>📭 Вы еще не создали ни одного задания</p></div>';
        return;
    }
    
    teacherAssignments.forEach(assignment => {
        const submissionCount = submissions.filter(s => s.assignmentId === assignment.id).length;
        const allStudents = users.filter(u => u.role === 'student').length;
        const gradeCount = submissions.filter(s => {
            const submission = submissions.find(sub => sub.id === s.id);
            return s.assignmentId === assignment.id && grades.some(g => g.submissionId === submission?.id);
        }).length;
        
        const item = document.createElement('div');
        item.className = 'assignment-item';
        item.innerHTML = `
            <h3>${assignment.title}</h3>
            <p>${assignment.description}</p>
            <p><small>📅 Создано: ${new Date(assignment.createdAt).toLocaleDateString('ru-RU')}</small></p>
            <div class="assignment-stats">
                <div class="stat">👥 Учеников: <span class="stat-count">${allStudents}</span></div>
                <div class="stat">📥 Отправлено: <span class="stat-count">${submissionCount}</span></div>
                <div class="stat">⭐ Оценено: <span class="stat-count">${gradeCount}</span></div>
            </div>
            <button class="btn-view-solutions" onclick="openSolutionsModal(${assignment.id})">Просмотреть решения</button>
        `;
        
        container.appendChild(item);
    });
}

function createAssignment() {
    const title = document.getElementById('newAssignmentTitle').value.trim();
    const description = document.getElementById('newAssignmentDesc').value.trim();
    
    if (!title || !description) {
        alert('Пожалуйста, заполните все поля!');
        return;
    }
    
    const assignment = {
        id: Date.now().toString(),
        title,
        description,
        teacher: currentUser.username,
        createdAt: new Date().toISOString()
    };
    
    assignments.push(assignment);
    saveData();
    
    document.getElementById('newAssignmentTitle').value = '';
    document.getElementById('newAssignmentDesc').value = '';
    
    alert('✅ Задание опубликовано для всех учеников!');
    loadTeacherAssignments();
}

function openSolutionsModal(assignmentId) {
    const assignment = assignments.find(a => a.id === assignmentId);
    const assignmentSubmissions = submissions.filter(s => s.assignmentId === assignmentId);
    
    document.getElementById('solutionAssignmentTitle').textContent = `Решения для: ${assignment.title}`;
    
    const solutionsList = document.getElementById('solutionsList');
    solutionsList.innerHTML = '';
    
    if (assignmentSubmissions.length === 0) {
        solutionsList.innerHTML = '<p style="text-align: center; color: #999;">Еще нет решений</p>';
    } else {
        assignmentSubmissions.forEach(submission => {
            const grade = grades.find(g => g.submissionId === submission.id);
            
            const item = document.createElement('div');
            item.className = 'solution-item';
            item.innerHTML = `
                <div class="solution-info">
                    <h4>👤 ${submission.student}</h4>
                    <p>📅 Отправлено: ${new Date(submission.submittedAt).toLocaleDateString('ru-RU')} ${new Date(submission.submittedAt).toLocaleTimeString('ru-RU')}</p>
                    ${grade ? `<p>⭐ Оценка: ${grade.grade}/5</p>` : ''}
                </div>
                <div class="solution-buttons">
                    <button class="btn-view" onclick="viewSubmission(${submission.id})">Просмотр</button>
                    <button class="btn-grade" onclick="openGradeModal(${submission.id}, '${submission.student}')">
                        ${grade ? 'Изменить оценку' : 'Оценить'}
                    </button>
                </div>
            `;
            
            solutionsList.appendChild(item);
        });
    }
    
    document.getElementById('solutionsModal').style.display = 'flex';
}

function closeSolutionsModal() {
    document.getElementById('solutionsModal').style.display = 'none';
}

function viewSubmission(submissionId) {
    const submission = submissions.find(s => s.id === submissionId);
    alert(`Решение от ${submission.student}:\n\n${submission.solution}`);
}

function openGradeModal(submissionId, studentName) {
    currentStudentSubmission = submissionId;
    currentGradingStudent = studentName;
    
    const submission = submissions.find(s => s.id === submissionId);
    const grade = grades.find(g => g.submissionId === submissionId);
    
    document.getElementById('gradingStudentName').textContent = studentName;
    document.getElementById('gradingSolution').textContent = submission.solution;
    document.getElementById('gradeInput').value = grade?.grade || '';
    document.getElementById('commentInput').value = grade?.comment || '';
    
    document.getElementById('gradeModal').style.display = 'flex';
}

function closeGradeModal() {
    document.getElementById('gradeModal').style.display = 'none';
    currentStudentSubmission = null;
    currentGradingStudent = null;
}

function saveGrade() {
    const gradeValue = parseInt(document.getElementById('gradeInput').value);
    const comment = document.getElementById('commentInput').value.trim();
    
    if (!gradeValue || gradeValue < 1 || gradeValue > 5) {
        alert('Пожалуйста, введите оценку от 1 до 5!');
        return;
    }
    
    const existingGrade = grades.find(g => g.submissionId === currentStudentSubmission);
    
    if (existingGrade) {
        existingGrade.grade = gradeValue;
        existingGrade.comment = comment;
        existingGrade.gradedAt = new Date().toISOString();
    } else {
        grades.push({
            id: Date.now().toString(),
            submissionId: currentStudentSubmission,
            grade: gradeValue,
            comment: comment,
            gradedAt: new Date().toISOString()
        });
    }
    
    saveData();
    alert('✅ Оценка сохранена!');
    closeGradeModal();
    
    // Обновляем список решений
    const assignmentId = submissions.find(s => s.id === currentStudentSubmission).assignmentId;
    closeSolutionsModal();
    loadTeacherAssignments();
}

// ===== ИНИЦИАЛИЗАЦИЯ ПРИ ЗАГРУЗКЕ =====

window.onload = function() {
    if (currentUser) {
        showPage(currentUser.role === 'teacher' ? 'teacherPage' : 'studentPage');
        if (currentUser.role === 'teacher') {
            loadTeacherData();
        } else {
            loadStudentData();
        }
    } else {
        showPage('loginPage');
    }
};

// Закрытие модали при клике снаружи
window.onclick = function(event) {
    const assignmentModal = document.getElementById('assignmentModal');
    const solutionsModal = document.getElementById('solutionsModal');
    const gradeModal = document.getElementById('gradeModal');
    
    if (event.target === assignmentModal) {
        assignmentModal.style.display = 'none';
    }
    if (event.target === solutionsModal) {
        solutionsModal.style.display = 'none';
    }
    if (event.target === gradeModal) {
        gradeModal.style.display = 'none';
    }
};
