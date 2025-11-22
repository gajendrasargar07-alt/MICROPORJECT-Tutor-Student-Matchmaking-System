(function(){
    const STORAGE_KEY = 'sw_registrations_v2';
    const SESSIONS_KEY = 'sw_sessions_v2';
    const MESSAGES_KEY = 'sw_messages_v2';
    const ADMIN_KEY = 'sw_admin_auth';
    const DEFAULT_ADMIN_PASSWORD = 'admin123';

    async function sha256(str) {
        const buf = new TextEncoder().encode(str);
        const hash = await crypto.subtle.digest('SHA-256', buf);
        return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    (async () => {
        if (!localStorage.getItem('sw_admin_pass_hash')) {
            const h = await sha256(DEFAULT_ADMIN_PASSWORD);
            localStorage.setItem('sw_admin_pass_hash', h);
            console.info('Admin password hash initialized. Default password: admin123');
        }
    })();

    function readRegistrations() { 
        return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); 
    }
    
    function writeRegistrations(arr) { 
        localStorage.setItem(STORAGE_KEY, JSON.stringify(arr)); 
    }
    
    function readSessions() { 
        return JSON.parse(localStorage.getItem(SESSIONS_KEY) || '[]'); 
    }
    
    function writeSessions(arr) { 
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(arr)); 
    }
    
    function readMessages() { 
        return JSON.parse(localStorage.getItem(MESSAGES_KEY) || '[]'); 
    }
    
    function writeMessages(arr) { 
        localStorage.setItem(MESSAGES_KEY, JSON.stringify(arr)); 
    }

    function notifyAdmin(entry) {
        const regs = readRegistrations();
        entry.id = Date.now().toString();
        entry.timestamp = new Date().toISOString();
        regs.unshift(entry);
        writeRegistrations(regs);
        
        showToast('Registration sent to admin inbox ✔', 'success');
        
        const inboxEl = document.getElementById('admin-inbox-list');
        if (inboxEl) {
            inboxEl.insertAdjacentHTML('afterbegin', renderInboxItem(entry));
        }
        
        triggerConfetti();
    }

    function renderInboxItem(entry) {
        const t = new Date(entry.timestamp).toLocaleString();
        return `
            <div class="card" data-id="${entry.id}">
                <strong>${escapeHtml(entry.type)}:</strong> ${escapeHtml(entry.name)} 
                <small class="muted">— ${t}</small>
                <div>${escapeHtml(entry.email || '')}</div>
                <div>${escapeHtml(entry.extra || '')}</div>
                <button class="btn btn-small btn-secondary" onclick="removeItem('${entry.id}')">Remove</button>
            </div>
        `;
    }

    function bookSession(sessionData) {
        const sessions = readSessions();
        sessionData.id = Date.now().toString();
        sessionData.status = 'Pending';
        sessionData.created = new Date().toISOString();
        sessions.unshift(sessionData);
        writeSessions(sessions);
        
        showToast('Session booking request sent!', 'success');
        triggerConfetti();
        
        updateSessionsTable();
        
        return sessionData.id;
    }

    function updateSessionsTable() {
        const tableBody = document.querySelector('#sessions-table tbody');
        if (!tableBody) return;
        
        const sessions = readSessions();
        tableBody.innerHTML = sessions.map(session => `
            <tr>
                <td>${escapeHtml(session.subject)}</td>
                <td>${escapeHtml(session.student)}</td>
                <td>${escapeHtml(session.tutor)}</td>
                <td>${escapeHtml(session.date)}</td>
                <td>${escapeHtml(session.time)}</td>
                <td>
                    <span class="status-${session.status.toLowerCase()}">${escapeHtml(session.status)}</span>
                </td>
                <td>
                    <button class="btn btn-small" onclick="updateSessionStatus('${session.id}', 'Confirmed')">Confirm</button>
                    <button class="btn btn-small btn-secondary" onclick="updateSessionStatus('${session.id}', 'Cancelled')">Cancel</button>
                </td>
            </tr>
        `).join('');
    }

    function sendMessage(messageData) {
        const messages = readMessages();
        messageData.id = Date.now().toString();
        messageData.timestamp = new Date().toISOString();
        messageData.read = false;
        messages.unshift(messageData);
        writeMessages(messages);
        
        showToast('Message sent!', 'success');
        
        updateMessagesList();
        
        return messageData.id;
    }

    function updateMessagesList() {
        const messagesContainer = document.getElementById('messages-container');
        if (!messagesContainer) return;
        
        const messages = readMessages().slice(0, 10); // Show latest 10 messages
        messagesContainer.innerHTML = messages.map(msg => `
            <div class="message">
                <p><strong>${escapeHtml(msg.from)}:</strong> ${escapeHtml(msg.content)}</p>
                <p class="meta">${new Date(msg.timestamp).toLocaleString()}</p>
            </div>
        `).join('');
    }

    function escapeHtml(s) { 
        if (!s) return ''; 
        return String(s).replace(/[&<>"']/g, function(c) { 
            return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; 
        }); 
    }

    function showToast(msg, type = 'info', timeout = 4000) {
        let toast = document.getElementById('sw-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'sw-toast';
            document.body.appendChild(toast);
        }
        
        toast.textContent = msg;
        toast.className = `toast ${type} show`;
        
        setTimeout(() => {
            toast.className = 'toast';
        }, timeout);
    }

    function triggerConfetti() {
        // Simple confetti effect
        const confettiCount = 30;
        for (let i = 0; i < confettiCount; i++) {
            createConfettiParticle();
        }
    }

    function createConfettiParticle() {
        const confetti = document.createElement('div');
        confetti.innerHTML = '✦';
        confetti.style.position = 'fixed';
        confetti.style.color = ['#00f7ff', '#7b00ff', '#ff00c8'][Math.floor(Math.random() * 3)];
        confetti.style.fontSize = '20px';
        confetti.style.left = Math.random() * 100 + 'vw';
        confetti.style.top = '-30px';
        confetti.style.pointerEvents = 'none';
        confetti.style.zIndex = '9999';
        confetti.style.textShadow = '0 0 5px currentColor';
        confetti.style.animation = `confettiFall ${1 + Math.random() * 2}s linear forwards`;
        
        document.body.appendChild(confetti);
        
        setTimeout(() => {
            confetti.remove();
        }, 3000);
    }

    const style = document.createElement('style');
    style.textContent = `
        @keyframes confettiFall {
            0% {
                transform: translateY(0) rotate(0deg);
                opacity: 1;
            }
            100% {
                transform: translateY(100vh) rotate(360deg);
                opacity: 0;
            }
        }
        .status-confirmed { color: #00ff88; text-shadow: 0 0 5px #00ff88; }
        .status-pending { color: #ffaa00; text-shadow: 0 0 5px #ffaa00; }
        .status-cancelled { color: #ff4444; text-shadow: 0 0 5px #ff4444; }
    `;
    document.head.appendChild(style);

    function initForms() {
        const studentForm = document.querySelector('form#student-register');
        if (studentForm) {
            studentForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const formData = new FormData(studentForm);
                const data = {
                    type: 'Student',
                    name: formData.get('name')?.trim() || '',
                    email: formData.get('email')?.trim() || '',
                    extra: `Class: ${formData.get('student_level') || ''}; Subjects: ${formData.get('subjects') || ''}`,
                    timestamp: new Date().toISOString()
                };
                
                if (validateForm(studentForm)) {
                    notifyAdmin(data);
                    studentForm.reset();
                }
            });
        }

        const tutorForm = document.querySelector('form#tutor-register');
        if (tutorForm) {
            tutorForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const formData = new FormData(tutorForm);
                const data = {
                    type: 'Tutor',
                    name: formData.get('name')?.trim() || '',
                    email: formData.get('email')?.trim() || '',
                    extra: `Subjects: ${formData.get('subjects') || ''}; Experience: ${formData.get('experience') || ''} years`,
                    timestamp: new Date().toISOString()
                };
                
                if (validateForm(tutorForm)) {
                    notifyAdmin(data);
                    tutorForm.reset();
                }
            });
        }

        const sessionForm = document.querySelector('form#session-booking');
        if (sessionForm) {
            populateSessionDropdowns();
            
            sessionForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const formData = new FormData(sessionForm);
                const sessionData = {
                    subject: formData.get('subject')?.trim() || '',
                    student: formData.get('student') || '',
                    tutor: formData.get('tutor') || '',
                    date: formData.get('date') || '',
                    time: formData.get('time') || '',
                    notes: formData.get('notes') || ''
                };
                
                if (validateForm(sessionForm)) {
                    bookSession(sessionData);
                    sessionForm.reset();
                }
            });
        }

        const messageForm = document.querySelector('form#message-form');
        if (messageForm) {
            messageForm.addEventListener('submit', function(e) {
                e.preventDefault();
                const formData = new FormData(messageForm);
                const messageData = {
                    from: 'Current User', // This would come from auth in real app
                    to: formData.get('to') || '',
                    content: formData.get('body')?.trim() || '',
                    timestamp: new Date().toISOString()
                };
                
                if (validateForm(messageForm)) {
                    sendMessage(messageData);
                    messageForm.reset();
                }
            });
        }
    }

    function populateSessionDropdowns() {
        const studentSelect = document.getElementById('booking-student');
        const tutorSelect = document.getElementById('booking-tutor');
        
        if (studentSelect) {
            const registrations = readRegistrations();
            const students = registrations.filter(r => r.type === 'Student');
            
            studentSelect.innerHTML = '<option value="">-- select student --</option>' +
                students.map(s => `<option value="${escapeHtml(s.name)}">${escapeHtml(s.name)}</option>`).join('');
        }
        
        if (tutorSelect) {
            const registrations = readRegistrations();
            const tutors = registrations.filter(r => r.type === 'Tutor');
            
            tutorSelect.innerHTML = '<option value="">-- select tutor --</option>' +
                tutors.map(t => `<option value="${escapeHtml(t.name)}">${escapeHtml(t.name)}</option>`).join('');
        }
    }

    function validateForm(form) {
        let isValid = true;
        const requiredInputs = form.querySelectorAll('[required]');
        
        requiredInputs.forEach(input => {
            if (!input.value.trim()) {
                isValid = false;
                input.style.borderColor = 'var(--accent)';
                input.style.boxShadow = '0 0 10px rgba(255, 0, 200, 0.5)';
                
                setTimeout(() => {
                    input.style.borderColor = '';
                    input.style.boxShadow = '';
                }, 3000);
            }
        });
        
        return isValid;
    }

    async function checkAdminAuth(password) {
        const stored = localStorage.getItem('sw_admin_pass_hash') || '';
        const h = await sha256(password);
        return h === stored;
    }

    window.removeItem = function(id) {
        const regs = readRegistrations();
        const updatedRegs = regs.filter(reg => reg.id !== id);
        writeRegistrations(updatedRegs);
        
        const itemEl = document.querySelector(`[data-id="${id}"]`);
        if (itemEl) {
            itemEl.style.animation = 'fadeOut 0.5s ease forwards';
            setTimeout(() => itemEl.remove(), 500);
        }
        
        showToast('Item removed', 'info');
    };

    window.updateSessionStatus = function(sessionId, status) {
        const sessions = readSessions();
        const sessionIndex = sessions.findIndex(s => s.id === sessionId);
        
        if (sessionIndex !== -1) {
            sessions[sessionIndex].status = status;
            writeSessions(sessions);
            updateSessionsTable();
            showToast(`Session ${status.toLowerCase()}!`, 'success');
        }
    };

    window.swAdmin = {
        listRegistrations: readRegistrations,
        clearRegistrations: function() { 
            localStorage.removeItem(STORAGE_KEY); 
            showToast('All registrations cleared', 'info');
            return []; 
        },
        exportCSV: function() {
            const regs = readRegistrations();
            if (!regs.length) return null;
            
            const rows = [['Type', 'Name', 'Email', 'Details', 'Timestamp']];
            regs.forEach(r => rows.push([r.type, r.name, r.email, r.extra, new Date(r.timestamp).toLocaleString()]));
            
            const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
            return csv;
        },
        setAdminPassword: async function(oldPass, newPass) {
            const ok = await checkAdminAuth(oldPass);
            if (!ok) return false;
            
            const h = await sha256(newPass);
            localStorage.setItem('sw_admin_pass_hash', h);
            return true;
        },
        authenticate: checkAdminAuth,
        getStats: function() {
            const regs = readRegistrations();
            const sessions = readSessions();
            const messages = readMessages();
            
            return {
                totalRegistrations: regs.length,
                students: regs.filter(r => r.type === 'Student').length,
                tutors: regs.filter(r => r.type === 'Tutor').length,
                totalSessions: sessions.length,
                confirmedSessions: sessions.filter(s => s.status === 'Confirmed').length,
                pendingSessions: sessions.filter(s => s.status === 'Pending').length,
                totalMessages: messages.length
            };
        }
    };

    function initAdminPage() {
        const loginForm = document.getElementById('admin-login-form');
        if (loginForm) {
            loginForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                const password = loginForm.querySelector('[name="password"]').value || '';
                const ok = await checkAdminAuth(password);
                
                if (ok) {
                    localStorage.setItem(ADMIN_KEY, '1');
                    showToast('Admin login successful!', 'success');
                    setTimeout(() => {
                        window.location.href = 'admin.html';
                    }, 1000);
                } else {
                    showToast('Incorrect admin password', 'error');
                }
            });
        }

        const adminDashboard = document.getElementById('admin-dashboard');
        if (adminDashboard) {
            if (!localStorage.getItem(ADMIN_KEY)) {
                adminDashboard.innerHTML = `
                    <div class="card">
                        <p><strong>Admin Area:</strong> Please <a href="admin-login.html">log in</a> to access the dashboard.</p>
                    </div>
                `;
            } else {
                const stats = window.swAdmin.getStats();
                adminDashboard.innerHTML = `
                    <div class="admin-stats">
                        <div class="stat-card">
                            <div class="stat-number">${stats.totalRegistrations}</div>
                            <div class="stat-label">Total Registrations</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${stats.students}</div>
                            <div class="stat-label">Students</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${stats.tutors}</div>
                            <div class="stat-label">Tutors</div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-number">${stats.totalSessions}</div>
                            <div class="stat-label">Total Sessions</div>
                        </div>
                    </div>
                    
                    <div style="display: flex; gap: 1rem; margin-bottom: 2rem;">
                        <button id="export-csv" class="btn">Export CSV</button>
                        <button id="clear-data" class="btn btn-secondary">Clear All Data</button>
                        <a href="admin-logout.html" class="btn btn-secondary">Logout</a>
                    </div>
                    
                    <h3>Recent Registrations</h3>
                    <div id="admin-inbox-list">
                        ${readRegistrations().map(renderInboxItem).join('') || '<div class="card"><em>No submissions yet</em></div>'}
                    </div>
                `;

                document.getElementById('export-csv').addEventListener('click', function() {
                    const csv = window.swAdmin.exportCSV();
                    if (!csv) {
                        showToast('No data to export');
                        return;
                    }
                    
                    const blob = new Blob([csv], { type: 'text/csv' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'sakec_wallah_data.csv';
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                    URL.revokeObjectURL(url);
                    
                    showToast('Data exported successfully!', 'success');
                });

                document.getElementById('clear-data').addEventListener('click', function() {
                    if (confirm('Clear all application data? This cannot be undone.')) {
                        localStorage.clear();
                        showToast('All data cleared', 'info');
                        setTimeout(() => {
                            location.reload();
                        }, 1500);
                    }
                });
            }
        }

        const logoutPage = document.getElementById('admin-logout');
        if (logoutPage) {
            localStorage.removeItem(ADMIN_KEY);
            logoutPage.innerHTML = `
                <div class="card">
                    <p>Successfully logged out. <a href="admin-login.html">Log in again</a></p>
                </div>
            `;
        }

        const passwordForm = document.getElementById('change-password-form');
        if (passwordForm) {
            passwordForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                const oldPassword = passwordForm.querySelector('[name="old"]').value || '';
                const newPassword = passwordForm.querySelector('[name="new"]').value || '';
                
                const ok = await window.swAdmin.setAdminPassword(oldPassword, newPassword);
                if (ok) {
                    showToast('Admin password updated successfully!', 'success');
                    passwordForm.reset();
                } else {
                    showToast('Current password is incorrect', 'error');
                }
            });
        }
    }

    function initAnimations() {
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.style.animation = `fadeIn 0.8s ease-out forwards`;
                }
            });
        }, observerOptions);

        document.querySelectorAll('.card, section').forEach(el => {
            observer.observe(el);
        });

        const tableRows = document.querySelectorAll('tbody tr');
        tableRows.forEach(row => {
            row.addEventListener('mouseenter', function() {
                this.style.transform = 'translateX(5px)';
                this.style.transition = 'transform 0.3s ease';
            });
            
            row.addEventListener('mouseleave', function() {
                this.style.transform = 'translateX(0)';
            });
        });

        const inputs = document.querySelectorAll('input, select, textarea');
        inputs.forEach(input => {
            input.addEventListener('focus', function() {
                this.parentElement.style.transform = 'scale(1.02)';
            });
            
            input.addEventListener('blur', function() {
                this.parentElement.style.transform = 'scale(1)';
            });
        });
    }

    document.addEventListener('DOMContentLoaded', function() {
        initForms();
        initAdminPage();
        initAnimations();
        updateSessionsTable();
        updateMessagesList();
        const fadeStyle = document.createElement('style');
        fadeStyle.textContent = `
            @keyframes fadeOut {
                to { opacity: 0; transform: translateX(100px); }
            }
        `;
        document.head.appendChild(fadeStyle);
    });
})();