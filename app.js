const API_URL = 'http://localhost:3000/api';
let currentUser = null;
let authToken = null;
let isLoginMode = true;
let allProjects = [];
let currentFilter = 'all';

// Check if user is logged in on page load
document.addEventListener('DOMContentLoaded', () => {
    authToken = localStorage.getItem('token');
    if (authToken) {
        fetchUserData();
    }
    loadPublicData();
    setupEventListeners();
});

// Setup Event Listeners
function setupEventListeners() {
    // Modal
    const modal = document.getElementById('authModal');
    const loginBtn = document.getElementById('loginBtn');
    const closeBtn = document.querySelector('.close');
    
    loginBtn.onclick = () => modal.style.display = 'block';
    closeBtn.onclick = () => modal.style.display = 'none';
    window.onclick = (e) => {
        if (e.target === modal) modal.style.display = 'none';
    };

    // Auth form
    document.getElementById('authForm').addEventListener('submit', handleAuth);
    document.getElementById('authSwitchLink').addEventListener('click', toggleAuthMode);
    document.getElementById('logoutBtn').addEventListener('click', logout);

    // Dashboard tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => filterProjects(btn.dataset.filter));
    });

    // Forms
    document.getElementById('profileForm').addEventListener('submit', updateProfile);
    document.getElementById('projectForm').addEventListener('submit', addProject);
    document.getElementById('skillForm').addEventListener('submit', addSkill);
    document.getElementById('blogForm').addEventListener('submit', addBlog);
    document.getElementById('contactForm').addEventListener('submit', handleContact);
}

// Toggle between Login and Register
function toggleAuthMode(e) {
    e.preventDefault();
    isLoginMode = !isLoginMode;
    const title = document.getElementById('authTitle');
    const nameField = document.getElementById('authName');
    const switchText = document.getElementById('authSwitchText');
    const switchLink = document.getElementById('authSwitchLink');
    
    if (isLoginMode) {
        title.textContent = 'Login';
        nameField.style.display = 'none';
        switchText.textContent = "Don't have an account?";
        switchLink.textContent = 'Register';
    } else {
        title.textContent = 'Register';
        nameField.style.display = 'block';
        switchText.textContent = 'Already have an account?';
        switchLink.textContent = 'Login';
    }
}

// Handle Auth
async function handleAuth(e) {
    e.preventDefault();
    const email = document.getElementById('authEmail').value;
    const password = document.getElementById('authPassword').value;
    const name = document.getElementById('authName').value;
    
    const endpoint = isLoginMode ? '/login' : '/register';
    const body = isLoginMode ? { email, password } : { email, password, name };
    
    try {
        const res = await fetch(API_URL + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        const data = await res.json();
        
        if (res.ok) {
            if (isLoginMode) {
                authToken = data.token;
                localStorage.setItem('token', authToken);
                currentUser = data.user;
                showLoggedInState();
                document.getElementById('authModal').style.display = 'none';
                fetchUserData();
            } else {
                alert('Registration successful! Please login.');
                toggleAuthMode({ preventDefault: () => {} });
            }
        } else {
            alert(data.error);
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// Logout
function logout() {
    localStorage.removeItem('token');
    authToken = null;
    currentUser = null;
    showLoggedOutState();
}

// Show/Hide UI based on auth state
function showLoggedInState() {
    document.getElementById('loginBtn').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'block';
    document.getElementById('dashboard').style.display = 'block';
}

function showLoggedOutState() {
    document.getElementById('loginBtn').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'none';
    document.getElementById('dashboard').style.display = 'none';
}

// Fetch User Data
async function fetchUserData() {
    try {
        const res = await fetch(API_URL + '/user', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        
        if (res.ok) {
            currentUser = await res.json();
            populateProfileForm();
            updateHeroSection();
            showLoggedInState();
            loadMyProjects();
            loadMySkills();
            loadMyBlogs();
        }
    } catch (err) {
        console.error(err);
    }
}

// Populate Profile Form
function populateProfileForm() {
    document.getElementById('profileName').value = currentUser.name || '';
    document.getElementById('profileTitle').value = currentUser.title || '';
    document.getElementById('profileImage').value = currentUser.profileImage || '';
    document.getElementById('profileBio').value = currentUser.bio || '';
    document.getElementById('profileAbout').value = currentUser.about || '';
    document.getElementById('profileExperience').value = currentUser.experience || '';
    document.getElementById('profileEmail').value = currentUser.contactEmail || '';
    document.getElementById('profileGithub').value = currentUser.github || '';
    document.getElementById('profileLinkedin').value = currentUser.linkedin || '';
    document.getElementById('profileTwitter').value = currentUser.twitter || '';
    document.getElementById('profileWebsite').value = currentUser.website || '';
}

// Update Hero Section
function updateHeroSection() {
    if (currentUser.name) document.getElementById('userName').textContent = currentUser.name;
    if (currentUser.title) document.getElementById('userTitle').textContent = currentUser.title;
    if (currentUser.bio) document.getElementById('userBio').textContent = currentUser.bio;
    if (currentUser.profileImage) {
        document.getElementById('heroProfilePic').src = currentUser.profileImage;
        document.getElementById('aboutImage').src = currentUser.profileImage;
    }
    if (currentUser.about) document.getElementById('aboutDescription').textContent = currentUser.about;
    if (currentUser.experience) document.getElementById('experienceYears').textContent = currentUser.experience + '+';
    if (currentUser.contactEmail) document.getElementById('contactEmail').textContent = currentUser.contactEmail;
    
    // Update social links
    const socialLinks = document.getElementById('socialLinks');
    socialLinks.innerHTML = '';
    if (currentUser.github) socialLinks.innerHTML += `<a href="${currentUser.github}" target="_blank"><i class="fab fa-github"></i></a>`;
    if (currentUser.linkedin) socialLinks.innerHTML += `<a href="${currentUser.linkedin}" target="_blank"><i class="fab fa-linkedin"></i></a>`;
    if (currentUser.twitter) socialLinks.innerHTML += `<a href="${currentUser.twitter}" target="_blank"><i class="fab fa-twitter"></i></a>`;
    if (currentUser.contactEmail) socialLinks.innerHTML += `<a href="mailto:${currentUser.contactEmail}"><i class="fas fa-envelope"></i></a>`;
}

// Update Profile
async function updateProfile(e) {
    e.preventDefault();
    const profile = {
        name: document.getElementById('profileName').value,
        title: document.getElementById('profileTitle').value,
        profileImage: document.getElementById('profileImage').value,
        bio: document.getElementById('profileBio').value,
        about: document.getElementById('profileAbout').value,
        experience: document.getElementById('profileExperience').value,
        contactEmail: document.getElementById('profileEmail').value,
        github: document.getElementById('profileGithub').value,
        linkedin: document.getElementById('profileLinkedin').value,
        twitter: document.getElementById('profileTwitter').value,
        website: document.getElementById('profileWebsite').value
    };
    
    try {
        const res = await fetch(API_URL + '/user', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(profile)
        });
        
        if (res.ok) {
            alert('Profile updated successfully!');
            fetchUserData();
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// Switch Dashboard Tabs
function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');
}

// Load Public Data
async function loadPublicData() {
    loadProjects();
    loadBlogs();
}

// Filter Projects
function filterProjects(filter) {
    currentFilter = filter;
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
    
    const filtered = filter === 'all' ? allProjects : allProjects.filter(p => p.category === filter);
    displayProjects(filtered);
}

// PROJECTS
async function loadProjects() {
    try {
        const res = await fetch(API_URL + '/projects');
        allProjects = await res.json();
        displayProjects(allProjects);
        updateStats();
    } catch (err) {
        console.error(err);
    }
}

function displayProjects(projects) {
    const grid = document.getElementById('projectsGrid');
    grid.innerHTML = projects.map(p => `
        <div class="project-card" data-category="${p.category || ''}">
            <div class="project-image-container">
                <img src="${p.imageUrl || 'https://via.placeholder.com/400x250'}" alt="${p.title}">
                ${p.featured ? '<span class="project-badge">Featured</span>' : ''}
            </div>
            <div class="project-content">
                <h3>${p.title}</h3>
                <p>${p.description || ''}</p>
                ${p.detailedDescription ? `<p style="color: #64748b; font-size: 0.95rem; margin-top: 0.5rem;">${p.detailedDescription.substring(0, 100)}...</p>` : ''}
                <div class="project-tech">
                    ${(p.technologies || []).map(t => `<span class="tech-tag">${t}</span>`).join('')}
                </div>
                <div class="project-links">
                    ${p.liveUrl ? `<a href="${p.liveUrl}" target="_blank"><i class="fas fa-external-link-alt"></i> Live Demo</a>` : ''}
                    ${p.githubUrl ? `<a href="${p.githubUrl}" target="_blank"><i class="fab fa-github"></i> GitHub</a>` : ''}
                </div>
            </div>
        </div>
    `).join('');
}

async function loadMyProjects() {
    try {
        const res = await fetch(API_URL + '/projects/my', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const projects = await res.json();
        displayMyProjects(projects);
    } catch (err) {
        console.error(err);
    }
}

function displayMyProjects(projects) {
    const list = document.getElementById('myProjectsList');
    list.innerHTML = projects.map(p => `
        <div class="item-card">
            <div>
                <strong>${p.title}</strong>
                ${p.category ? `<span style="color: #6366f1; margin-left: 0.5rem;">• ${p.category}</span>` : ''}
                <p style="color: #64748b; margin-top: 0.5rem;">${p.description || ''}</p>
                ${p.featured ? '<span style="background: #10b981; color: white; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; margin-top: 0.5rem; display: inline-block;">⭐ Featured</span>' : ''}
            </div>
            <div class="item-actions">
                <button class="btn-danger" onclick="deleteProject('${p._id}')"><i class="fas fa-trash"></i> Delete</button>
            </div>
        </div>
    `).join('');
}

async function addProject(e) {
    e.preventDefault();
    const project = {
        title: document.getElementById('projectTitle').value,
        description: document.getElementById('projectDesc').value,
        detailedDescription: document.getElementById('projectDetailedDesc').value,
        technologies: document.getElementById('projectTech').value.split(',').map(t => t.trim()).filter(t => t),
        imageUrl: document.getElementById('projectImage').value,
        gallery: document.getElementById('projectGallery').value.split(',').map(t => t.trim()).filter(t => t),
        liveUrl: document.getElementById('projectLive').value,
        githubUrl: document.getElementById('projectGithub').value,
        category: document.getElementById('projectCategory').value,
        featured: document.getElementById('projectFeatured').checked
    };
    
    try {
        const res = await fetch(API_URL + '/projects', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(project)
        });
        
        if (res.ok) {
            alert('Project added successfully!');
            e.target.reset();
            loadMyProjects();
            loadProjects();
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteProject(id) {
    if (!confirm('Are you sure you want to delete this project?')) return;
    
    try {
        await fetch(API_URL + '/projects/' + id, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        loadMyProjects();
        loadProjects();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// SKILLS
async function loadMySkills() {
    try {
        const res = await fetch(API_URL + '/skills/my', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const skills = await res.json();
        displayMySkills(skills);
        displaySkills(skills);
        updateStats();
    } catch (err) {
        console.error(err);
    }
}

function displayMySkills(skills) {
    const list = document.getElementById('mySkillsList');
    list.innerHTML = skills.map(s => `
        <div class="item-card">
            <div>
                <strong>${s.name}</strong>
                <span style="color: #6366f1; margin-left: 0.5rem;">• Level ${s.level}/5</span>
                ${s.category ? `<span style="color: #64748b; margin-left: 0.5rem;">• ${s.category}</span>` : ''}
                ${s.description ? `<p style="color: #64748b; margin-top: 0.5rem;">${s.description}</p>` : ''}
            </div>
            <div class="item-actions">
                <button class="btn-danger" onclick="deleteSkill('${s._id}')"><i class="fas fa-trash"></i> Delete</button>
            </div>
        </div>
    `).join('');
}

function displaySkills(skills) {
    const container = document.getElementById('skillsContainer');
    
    // Group skills by category
    const grouped = skills.reduce((acc, skill) => {
        const cat = skill.category || 'Other';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(skill);
        return acc;
    }, {});
    
    container.innerHTML = Object.entries(grouped).map(([category, categorySkills]) => `
        <div class="skill-category">
            <h3><i class="fas fa-layer-group"></i> ${category}</h3>
            <div class="skills-grid">
                ${categorySkills.map(s => `
                    <div class="skill-card">
                        <div class="skill-header">
                            ${s.icon ? `<div class="skill-icon"><img src="${s.icon}" alt="${s.name}"></div>` : `<div class="skill-icon" style="background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white;">${s.name.charAt(0)}</div>`}
                            <div>
                                <h3>${s.name}</h3>
                                <div class="skill-level">
                                    ${Array(5).fill(0).map((_, i) => 
                                        `<div class="level-dot ${i < s.level ? 'filled' : ''}"></div>`
                                    ).join('')}
                                </div>
                            </div>
                        </div>
                        ${s.description ? `<p>${s.description}</p>` : ''}
                    </div>
                `).join('')}
            </div>
        </div>
    `).join('');
}

async function addSkill(e) {
    e.preventDefault();
    const skill = {
        name: document.getElementById('skillName').value,
        level: parseInt(document.getElementById('skillLevel').value),
        category: document.getElementById('skillCategory').value,
        icon: document.getElementById('skillIcon').value,
        description: document.getElementById('skillDescription').value
    };
    
    try {
        const res = await fetch(API_URL + '/skills', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(skill)
        });
        
        if (res.ok) {
            alert('Skill added successfully!');
            e.target.reset();
            loadMySkills();
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteSkill(id) {
    if (!confirm('Are you sure you want to delete this skill?')) return;
    
    try {
        await fetch(API_URL + '/skills/' + id, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        loadMySkills();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// BLOGS
async function loadBlogs() {
    try {
        const res = await fetch(API_URL + '/blogs');
        const blogs = await res.json();
        displayBlogs(blogs);
        updateStats();
    } catch (err) {
        console.error(err);
    }
}

function displayBlogs(blogs) {
    const grid = document.getElementById('blogGrid');
    grid.innerHTML = blogs.map(b => `
        <div class="blog-card">
            ${b.image ? `
                <div class="blog-image">
                    <img src="${b.image}" alt="${b.title}">
                </div>
            ` : ''}
            <div class="blog-content">
                <div class="blog-meta">
                    <span><i class="fas fa-user"></i> ${b.userId.name}</span>
                    <span><i class="fas fa-calendar"></i> ${new Date(b.createdAt).toLocaleDateString()}</span>
                    ${b.readTime ? `<span><i class="fas fa-clock"></i> ${b.readTime} min read</span>` : ''}
                </div>
                <h3>${b.title}</h3>
                <p>${b.excerpt || b.content.substring(0, 150) + '...'}</p>
                <div class="blog-tags">
                    ${(b.tags || []).map(t => `<span class="tag"><i class="fas fa-tag"></i> ${t}</span>`).join('')}
                </div>
                <a href="#" class="read-more">Read More <i class="fas fa-arrow-right"></i></a>
            </div>
        </div>
    `).join('');
}

async function loadMyBlogs() {
    try {
        const res = await fetch(API_URL + '/blogs/my', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        const blogs = await res.json();
        displayMyBlogs(blogs);
    } catch (err) {
        console.error(err);
    }
}

function displayMyBlogs(blogs) {
    const list = document.getElementById('myBlogsList');
    list.innerHTML = blogs.map(b => `
        <div class="item-card">
            <div>
                <strong>${b.title}</strong>
                ${b.category ? `<span style="color: #6366f1; margin-left: 0.5rem;">• ${b.category}</span>` : ''}
                <p style="color: #64748b; margin-top: 0.5rem;">${b.excerpt || ''}</p>
                <span style="background: ${b.published ? '#10b981' : '#f59e0b'}; color: white; padding: 0.25rem 0.75rem; border-radius: 20px; font-size: 0.85rem; margin-top: 0.5rem; display: inline-block;">
                    ${b.published ? '✅ Published' : '📝 Draft'}
                </span>
            </div>
            <div class="item-actions">
                <button class="btn-danger" onclick="deleteBlog('${b._id}')"><i class="fas fa-trash"></i> Delete</button>
            </div>
        </div>
    `).join('');
}

async function addBlog(e) {
    e.preventDefault();
    const blog = {
        title: document.getElementById('blogTitle').value,
        image: document.getElementById('blogImage').value,
        excerpt: document.getElementById('blogExcerpt').value,
        content: document.getElementById('blogContent').value,
        tags: document.getElementById('blogTags').value.split(',').map(t => t.trim()).filter(t => t),
        category: document.getElementById('blogCategory').value,
        readTime: document.getElementById('blogReadTime').value,
        published: document.getElementById('blogPublished').checked
    };
    
    try {
        const res = await fetch(API_URL + '/blogs', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(blog)
        });
        
        if (res.ok) {
            alert('Blog post saved successfully!');
            e.target.reset();
            loadMyBlogs();
            loadBlogs();
        }
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

async function deleteBlog(id) {
    if (!confirm('Are you sure you want to delete this blog post?')) return;
    
    try {
        await fetch(API_URL + '/blogs/' + id, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        loadMyBlogs();
        loadBlogs();
    } catch (err) {
        alert('Error: ' + err.message);
    }
}

// Update Stats
function updateStats() {
    const projectCount = allProjects.length;
    document.getElementById('projectCount').textContent = projectCount;
    
    fetch(API_URL + '/skills/my', {
        headers: { 'Authorization': `Bearer ${authToken}` }
    }).then(res => res.json()).then(skills => {
        document.getElementById('skillCount').textContent = skills.length;
    }).catch(() => {});
    
    fetch(API_URL + '/blogs', {
        headers: { 'Authorization': `Bearer ${authToken}` }
    }).then(res => res.json()).then(blogs => {
        document.getElementById('blogCount').textContent = blogs.length;
    }).catch(() => {});
}

// Handle Contact Form
function handleContact(e) {
    e.preventDefault();
    alert('Thanks for reaching out! This is a demo - in production, this would send an email.');
    e.target.reset();
}