(() => {
  "use strict";

  const STORE = { users: "carely_users", providers: "carely_providers", appointments: "carely_appointments", session: "carely_session" };
  const TIMES = ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM", "04:00 PM"];
  const specializations = ["Cardiology", "Dermatology", "Pediatrics", "Psychology", "Dentistry", "Orthopedics", "Ophthalmology", "Nutrition", "Neurology", "Family Medicine"];
  const photoIds = ["1559839734-2b71ea197ec2", "1612349317150-e413f6a5b16d", "1594824476967-48c8b964273f", "1582750433449-648ed127bb54", "1622253692010-333f2da6031d", "1614608682850-e0d6ed316d47", "1612349317150-e413f6a5b16d", "1594824476967-48c8b964273f", "1559839734-2b71ea197ec2", "1582750433449-648ed127bb54"];
  const providerNames = ["Olivia Rhye", "Liam Chen", "Sofia Patel", "Noah Williams", "Amara Johnson", "Ethan Brooks", "Mia Thompson", "Lucas Martin", "Isabella Garcia", "James Wilson"];
  const providerTitles = ["MD, FACC", "MD, FAAD", "MD, FAAP", "PsyD", "DDS", "MD, FAAOS", "MD", "RD, CNSC", "MD, PhD", "MD"];
  let providers = [];
  let users = [];
  let appointments = [];
  let currentUser = null;
  let activePage = "dashboard";
  let authMode = "login";
  let providerSearch = "";
  let providerCategory = "All specialties";
  let appointmentStatusFilter = "all";
  let adminStatusFilter = "all";
  let chartInstances = [];
  let adminTrendChart = null;
  let bookingSelection = { providerId: null, date: "", slot: "" };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const dateISO = (date) => {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };
  const shiftDate = (days) => { const date = new Date(); date.setDate(date.getDate() + days); return dateISO(date); };
  const formatDate = (value, options = { weekday: "short", month: "short", day: "numeric" }) => {
    if (!value) return "—";
    return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", options);
  };
  const photo = (index, size = 160) => `https://images.unsplash.com/photo-${photoIds[index % photoIds.length]}?auto=format&fit=crop&w=${size}&h=${size}&q=80`;
  const uid = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 6).toUpperCase()}${Date.now().toString(36).slice(-4).toUpperCase()}`;
  const readStore = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
    catch (error) { console.warn(`Could not read ${key} from LocalStorage`, error); return fallback; }
  };
  const persist = () => {
    localStorage.setItem(STORE.users, JSON.stringify(users));
    localStorage.setItem(STORE.providers, JSON.stringify(providers));
    localStorage.setItem(STORE.appointments, JSON.stringify(appointments));
  };
  const seedProviders = () => providerNames.map((name, index) => ({
    id: `provider-${index + 1}`, name, title: providerTitles[index], specialty: specializations[index],
    experience: [12, 9, 14, 8, 11, 16, 10, 7, 13, 15][index],
    rating: [4.9, 4.8, 4.9, 4.7, 4.9, 4.8, 4.8, 4.9, 4.7, 4.9][index],
    reviews: [284, 196, 342, 128, 231, 176, 204, 119, 158, 267][index],
    photo: photo(index, 240), fee: [120, 95, 110, 140, 90, 125, 100, 85, 150, 100][index],
    bio: `Providing thoughtful, personalized ${specializations[index].toLowerCase()} care with a focus on listening, prevention, and helping every patient feel at ease.`,
    weekdays: [1, 2, 3, 4, 5], slots: TIMES.slice(0, 10), active: true
  }));
  const seedUsers = () => [
    { id: "user-alex", name: "Alex Morgan", email: "alex@demo.com", password: "demo123", role: "user", joined: shiftDate(-120) },
    { id: "user-admin", name: "Morgan Lee", email: "admin@demo.com", password: "admin123", role: "admin", joined: shiftDate(-210) },
    { id: "user-jamie", name: "Jamie Rivera", email: "jamie@demo.com", password: "demo123", role: "user", joined: shiftDate(-45) },
    { id: "user-taylor", name: "Taylor Kim", email: "taylor@demo.com", password: "demo123", role: "user", joined: shiftDate(-24) }
  ];
  const seedAppointments = () => [
    { id: "CR-48291", userId: "user-alex", providerId: "provider-1", date: shiftDate(2), time: "10:00 AM", reason: "Annual heart health check-up", status: "confirmed", createdAt: shiftDate(-3) },
    { id: "CR-47106", userId: "user-alex", providerId: "provider-2", date: shiftDate(-5), time: "02:00 PM", reason: "Skin consultation", status: "completed", createdAt: shiftDate(-15) },
    { id: "CR-46734", userId: "user-alex", providerId: "provider-4", date: shiftDate(5), time: "11:00 AM", reason: "Follow-up consultation", status: "pending", createdAt: shiftDate(-1) },
    { id: "CR-45112", userId: "user-alex", providerId: "provider-5", date: shiftDate(-20), time: "09:30 AM", reason: "Regular dental cleaning", status: "cancelled", createdAt: shiftDate(-28) },
    { id: "CR-49302", userId: "user-jamie", providerId: "provider-3", date: shiftDate(1), time: "10:30 AM", reason: "Child wellness visit", status: "confirmed", createdAt: shiftDate(-2) },
    { id: "CR-48817", userId: "user-taylor", providerId: "provider-1", date: shiftDate(3), time: "01:00 PM", reason: "Heart health follow-up", status: "pending", createdAt: shiftDate(-1) },
    { id: "CR-43990", userId: "user-jamie", providerId: "provider-8", date: shiftDate(-8), time: "11:30 AM", reason: "Nutrition planning", status: "completed", createdAt: shiftDate(-18) },
    { id: "CR-43023", userId: "user-taylor", providerId: "provider-6", date: shiftDate(-12), time: "03:00 PM", reason: "Knee assessment", status: "completed", createdAt: shiftDate(-22) },
    { id: "CR-42014", userId: "user-jamie", providerId: "provider-4", date: shiftDate(-30), time: "02:30 PM", reason: "Initial consultation", status: "cancelled", createdAt: shiftDate(-38) }
  ];
  function initializeData() {
    const storedProviders = readStore(STORE.providers, null);
    const storedUsers = readStore(STORE.users, null);
    const storedAppointments = readStore(STORE.appointments, null);
    providers = Array.isArray(storedProviders) ? storedProviders : seedProviders();
    users = Array.isArray(storedUsers) ? storedUsers : seedUsers();
    appointments = Array.isArray(storedAppointments) ? storedAppointments : seedAppointments();
    persist();
  }
  function showToast(message, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`; toast.textContent = message;
    $("#toastRegion").append(toast);
    window.setTimeout(() => toast.remove(), 3400);
  }
  function showModal(title, subtitle, content, wide = false) {
    $("#modalRoot").innerHTML = `<div class="modal-backdrop" data-dismiss="true"><div class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}" ${wide ? 'style="width:min(650px,100%)"' : ""}><div class="modal-header"><div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><button class="modal-close" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">${content}</div></div></div>`;
  }
  function closeModal() { $("#modalRoot").innerHTML = ""; }
  function appointmentProvider(appointment) { return providers.find((provider) => provider.id === appointment.providerId); }
  function userAppointments(userId = currentUser?.id) { return appointments.filter((appointment) => appointment.userId === userId); }
  function statusClass(status) { return `status-${String(status).toLowerCase()}`; }
  function statusBadge(status) { return `<span class="status-pill ${statusClass(status)}">${escapeHtml(status[0].toUpperCase() + status.slice(1))}</span>`; }
  function appShell() {
    $("#authView").classList.add("hidden"); $("#appView").classList.remove("hidden");
    const isAdmin = currentUser.role === "admin";
    $("#adminNav").classList.toggle("hidden", !isAdmin);
    $("#sidebarName").textContent = currentUser.name; $("#sidebarRole").textContent = isAdmin ? "Administrator" : "Patient account";
    $("#sidebarAvatar").textContent = currentUser.name.charAt(0).toUpperCase(); $("#topAvatar").textContent = currentUser.name.charAt(0).toUpperCase();
    $("#todayLabel").textContent = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    updateCount(); renderPage(activePage);
  }
  function updateCount() {
    const count = userAppointments().filter((appointment) => ["pending", "confirmed", "approved"].includes(appointment.status)).length;
    $("#appointmentNavCount").textContent = count;
  }
  function navigate(page) {
    if (page.startsWith("admin") && currentUser?.role !== "admin") { showToast("Admin access is required for that page.", "error"); return; }
    activePage = page;
    $$(".page-section").forEach((section) => section.classList.toggle("hidden", section.id !== `page-${page}`));
    $$(".nav-link").forEach((link) => link.classList.toggle("active", link.dataset.page === page));
    const titles = { dashboard: "Overview", providers: "Find a provider", appointments: "My appointments", admin: "Admin overview", "admin-providers": "Providers", "admin-bookings": "All bookings", "admin-users": "Users" };
    $("#breadcrumbCurrent").textContent = titles[page] || "Overview";
    $("#sidebar").classList.remove("open");
    renderPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function renderPage(page) {
    const renderer = {
      dashboard: renderDashboard, providers: renderProviders, appointments: renderAppointments,
      admin: renderAdminDashboard, "admin-providers": renderAdminProviders,
      "admin-bookings": renderAdminBookings, "admin-users": renderAdminUsers
    }[page];
    if (renderer) renderer();
  }
  function renderDashboard() {
    const list = userAppointments().slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const today = dateISO(new Date());
    const upcoming = list.filter((item) => item.date >= today && ["confirmed", "approved", "pending"].includes(item.status)).sort((a, b) => a.date.localeCompare(b.date))[0];
    const completed = list.filter((item) => item.status === "completed").length;
    const cancelled = list.filter((item) => item.status === "cancelled" || item.status === "rejected").length;
    const nextProvider = upcoming && appointmentProvider(upcoming);
    $("#page-dashboard").innerHTML = `
      <div class="page-heading"><div><span class="eyebrow">YOUR CARE, AT A GLANCE</span><h1>Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${escapeHtml(currentUser.name.split(" ")[0])} <span>✦</span></h1><p>Here’s what’s happening with your care today.</p></div><button class="button button-primary" data-page="providers">＋ Book an appointment</button></div>
      <div class="welcome-banner"><div class="welcome-copy"><span class="eyebrow">A LITTLE TIME FOR YOU</span><h2>Your health deserves a great plan.</h2><p>Find the right specialist and make time for what matters.</p></div><span class="banner-art">✳</span><button class="button banner-cta" data-page="providers">Find a provider <span>→</span></button></div>
      <div class="stats-grid">
        ${statCard("Total appointments", list.length, "Across your care journey", "▣", "teal")}
        ${statCard("Upcoming", list.filter((item) => item.date >= today && ["confirmed", "approved", "pending"].includes(item.status)).length, "Ready when you are", "◷", "blue")}
        ${statCard("Completed", completed, "Care moments completed", "✓", "yellow")}
        ${statCard("Cancelled", cancelled, "Past cancellations", "↗", "coral")}
      </div>
      <div class="dashboard-grid">
        <div class="panel"><div class="panel-heading"><div><h3>Appointment activity</h3><p>Your booking activity over the last 7 months</p></div><select class="chart-period" aria-label="Chart period"><option value="7">Last 7 months</option><option value="12">Last 12 months</option></select></div><div class="chart-wrap"><canvas id="activityChart" aria-label="Monthly appointment activity chart"></canvas></div></div>
        <div class="panel"><div class="panel-heading"><div><h3>Your next appointment</h3><p>A little care goes a long way</p></div><button class="text-link" data-page="appointments">View all →</button></div>
          ${upcoming && nextProvider ? `<div class="next-appointment"><div class="next-provider"><img class="provider-photo" src="${escapeHtml(nextProvider.photo)}" alt="${escapeHtml(nextProvider.name)}"><div><b>${escapeHtml(nextProvider.name)}</b><small>${escapeHtml(nextProvider.specialty)} · ${escapeHtml(nextProvider.title)}</small></div></div><div class="appointment-time-block"><div class="date-tile"><small>${formatDate(upcoming.date, { month: "short" }).toUpperCase()}</small><b>${new Date(`${upcoming.date}T12:00:00`).getDate()}</b></div><div><strong>${formatDate(upcoming.date, { weekday: "long", month: "short", day: "numeric" })}</strong><span>${escapeHtml(upcoming.time)} · 30 minutes</span></div></div><div style="display:flex;justify-content:space-between;align-items:center">${statusBadge(upcoming.status)}<button class="text-link" data-view-booking="${escapeHtml(upcoming.id)}">Details →</button></div></div>` : `<div class="empty-state"><div class="empty-icon">◷</div><h3>Nothing on your calendar</h3><p>Ready to make time for your health?</p><button class="button button-primary button-small" data-page="providers">Book a visit</button></div>`}
        </div>
      </div>
      <div class="panel"><div class="panel-heading"><div><h3>Recent activity</h3><p>Your latest booking updates</p></div><button class="text-link" data-page="appointments">All appointments →</button></div>
        ${list.length ? `<div class="activity-list">${list.slice(0, 4).map(activityRow).join("")}</div>` : `<div class="empty-state"><div class="empty-icon">✦</div><h3>Your care journey starts here</h3><p>Book with one of our trusted providers.</p><button class="button button-primary button-small" data-page="providers">Find a provider</button></div>`}
      </div>`;
    drawActivityChart();
    $(".chart-period")?.addEventListener("change", drawActivityChart);
  }
  function statCard(label, value, note, icon, color) {
    return `<article class="stat-card"><div class="stat-top"><span>${label}</span><span class="stat-icon ${color}">${icon}</span></div><div class="stat-value"><strong>${value}</strong><span>${note}</span></div></article>`;
  }
  function activityRow(appointment) {
    const provider = appointmentProvider(appointment);
    const who = provider ? provider.name : "Provider unavailable";
    const relative = appointment.createdAt === shiftDate(0) ? "Today" : formatDate(appointment.createdAt, { month: "short", day: "numeric" });
    return `<div class="activity-row"><img class="activity-avatar" src="${provider ? escapeHtml(provider.photo) : ""}" alt=""><div class="activity-copy"><b>${escapeHtml(appointment.status === "cancelled" ? "Appointment cancelled" : appointment.status === "completed" ? "Appointment completed" : `Appointment with ${who}`)}</b><small>${escapeHtml(provider?.specialty || "Provider")} · ${formatDate(appointment.date, { month: "short", day: "numeric" })} at ${escapeHtml(appointment.time)}</small></div>${statusBadge(appointment.status)}<span class="activity-date">${relative}</span></div>`;
  }
  function drawActivityChart() {
    const canvas = $("#activityChart");
    if (!canvas || !window.Chart) return;
    chartInstances.forEach((chart) => chart.destroy()); chartInstances = [];
    const count = Number($(".chart-period")?.value || 7);
    const labels = Array.from({ length: count }, (_, index) => {
      const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (count - 1 - index));
      return date.toLocaleDateString("en-US", { month: "short" });
    });
    const values = labels.map((label, index) => {
      const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (count - 1 - index));
      const month = date.getMonth(), year = date.getFullYear();
      return userAppointments().filter((item) => {
        const bookingDate = new Date(`${item.createdAt}T12:00:00`);
        return bookingDate.getMonth() === month && bookingDate.getFullYear() === year;
      }).length;
    });
    chartInstances.push(new Chart(canvas, { type: "line", data: { labels, datasets: [{ label: "Bookings", data: values, borderColor: "#16877d", backgroundColor: "rgba(22,135,125,.09)", borderWidth: 2, fill: true, tension: .38, pointRadius: 3, pointBackgroundColor: "#16877d" }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { backgroundColor: "#183541", padding: 10, displayColors: false } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#9aa5aa", font: { size: 9 } } }, y: { beginAtZero: true, ticks: { precision: 0, stepSize: 1, color: "#9aa5aa", font: { size: 9 } }, grid: { color: "#f0f3f4" }, border: { display: false } } } } }));
  }
  function renderProviders() {
    const available = providers.filter((provider) => provider.active !== false);
    const categories = ["All specialties", ...new Set(available.map((provider) => provider.specialty))];
    const matches = available.filter((provider) => {
      const query = providerSearch.toLowerCase();
      return (!query || `${provider.name} ${provider.specialty}`.toLowerCase().includes(query)) && (providerCategory === "All specialties" || provider.specialty === providerCategory);
    });
    $("#page-providers").innerHTML = `<div class="page-heading"><div><span class="eyebrow">CARE THAT FITS YOUR LIFE</span><h1>Find your provider</h1><p>Meet trusted specialists who are here to help you feel your best.</p></div><span class="status-pill status-confirmed">${available.length} providers available</span></div>
      <div class="toolbar"><label class="search-box"><span>⌕</span><input id="providerSearch" type="search" placeholder="Search by name or specialty" value="${escapeHtml(providerSearch)}"></label><select id="providerCategory" aria-label="Filter by specialty">${categories.map((category) => `<option ${category === providerCategory ? "selected" : ""}>${escapeHtml(category)}</option>`).join("")}</select><select id="providerSort" aria-label="Sort providers"><option value="rating">Top rated</option><option value="experience">Most experienced</option><option value="name">Name A–Z</option></select></div>
      <div class="provider-grid" id="providerGrid">${matches.length ? matches.map(providerCard).join("") : `<div class="empty-state" style="grid-column:1/-1"><div class="empty-icon">⌕</div><h3>No specialists found</h3><p>Try a different name or specialty.</p><button class="button button-secondary button-small" data-action="clear-provider-filters">Clear filters</button></div>`}</div>`;
    $("#providerSearch").addEventListener("input", (event) => { providerSearch = event.target.value; renderProviders(); const input = $("#providerSearch"); input.focus(); input.setSelectionRange(providerSearch.length, providerSearch.length); });
    $("#providerCategory").addEventListener("change", (event) => { providerCategory = event.target.value; renderProviders(); });
    $("#providerSort").addEventListener("change", (event) => {
      const sorted = [...matches].sort((a, b) => event.target.value === "experience" ? b.experience - a.experience : event.target.value === "name" ? a.name.localeCompare(b.name) : b.rating - a.rating);
      $("#providerGrid").innerHTML = sorted.length ? sorted.map(providerCard).join("") : `<div class="empty-state" style="grid-column:1/-1"><h3>No specialists found</h3></div>`;
    });
  }
  function providerCard(provider) {
    const index = Number(provider.id.split("-").pop()) - 1;
    return `<article class="provider-card"><div class="provider-card-top"><img src="${escapeHtml(provider.photo || photo(Math.max(0, index)))}" alt="${escapeHtml(provider.name)}"><span class="availability-tag">● Taking appointments</span></div><div class="provider-card-body"><h3>${escapeHtml(provider.name)}</h3><span class="provider-specialty">${escapeHtml(provider.specialty)} · ${escapeHtml(provider.title || "Specialist")}</span><div class="provider-meta"><span><span class="provider-rating">★</span><strong>${Number(provider.rating || 4.8).toFixed(1)}</strong> (${Number(provider.reviews || 0)})</span><span><strong>${escapeHtml(provider.experience || 0)} yrs</strong> experience</span></div><div class="provider-card-actions"><small>From <b>$${Number(provider.fee || 100)}</b> / visit</small><button class="button button-primary button-small" data-book-provider="${escapeHtml(provider.id)}">Book a visit <span>→</span></button></div></div></article>`;
  }
  function renderAppointments() {
    let list = userAppointments().slice().sort((a, b) => b.date.localeCompare(a.date));
    if (appointmentStatusFilter !== "all") list = list.filter((item) => item.status === appointmentStatusFilter);
    const statuses = ["all", "confirmed", "pending", "completed", "cancelled"];
    $("#page-appointments").innerHTML = `<div class="page-heading"><div><span class="eyebrow">YOUR CARE, YOUR WAY</span><h1>My appointments</h1><p>Keep track of your visits and manage your upcoming care.</p></div><button class="button button-primary" data-page="providers">＋ Book appointment</button></div>
      <div class="toolbar" style="justify-content:space-between"><div class="filter-tabs">${statuses.map((status) => `<button class="filter-tab ${appointmentStatusFilter === status ? "active" : ""}" data-user-filter="${status}">${status === "all" ? "All visits" : status[0].toUpperCase() + status.slice(1)}</button>`).join("")}</div><input id="appointmentDateFilter" type="date" aria-label="Filter appointments by date" style="height:34px;border:1px solid #e6ebed;border-radius:7px;padding:0 9px;color:#66757d;font-size:10px"></div>
      <div id="appointmentsList" class="appointments-list">${list.length ? list.map(appointmentCard).join("") : `<div class="empty-state"><div class="empty-icon">▣</div><h3>${appointmentStatusFilter === "all" ? "No appointments yet" : "No matching appointments"}</h3><p>When you book a visit, it’ll show up here.</p><button class="button button-primary button-small" data-page="providers">Find a provider</button></div>`}</div>`;
    $$("[data-user-filter]").forEach((button) => button.addEventListener("click", () => { appointmentStatusFilter = button.dataset.userFilter; renderAppointments(); }));
    $("#appointmentDateFilter").addEventListener("change", (event) => {
      const value = event.target.value;
      const filtered = userAppointments().filter((item) => (!value || item.date === value) && (appointmentStatusFilter === "all" || item.status === appointmentStatusFilter)).sort((a, b) => b.date.localeCompare(a.date));
      $("#appointmentsList").innerHTML = filtered.length ? filtered.map(appointmentCard).join("") : `<div class="empty-state"><div class="empty-icon">⌕</div><h3>No visits on this date</h3><p>Choose another date or clear the date filter.</p><button class="button button-secondary button-small" data-action="clear-date-filter">Clear date</button></div>`;
    });
  }
  function appointmentCard(appointment) {
    const provider = appointmentProvider(appointment);
    const canEdit = appointment.date >= dateISO(new Date()) && ["confirmed", "approved", "pending"].includes(appointment.status);
    return `<article class="appointment-card"><div class="appointment-provider"><img src="${provider ? escapeHtml(provider.photo) : ""}" alt=""><div><b>${escapeHtml(provider?.name || "Provider unavailable")}</b><small>${escapeHtml(provider?.specialty || "Specialist")} · ${escapeHtml(appointment.id)}</small></div></div><div class="appointment-detail"><small>DATE & TIME</small>${formatDate(appointment.date, { month: "short", day: "numeric", year: "numeric" })}<br>${escapeHtml(appointment.time)}</div><div class="appointment-detail"><small>STATUS</small>${statusBadge(appointment.status)}</div><div class="appointment-actions"><button class="button button-secondary button-small" data-view-booking="${escapeHtml(appointment.id)}">Details</button>${canEdit ? `<button class="button button-secondary button-small" data-reschedule="${escapeHtml(appointment.id)}">Reschedule</button><button class="button button-danger button-small" data-cancel="${escapeHtml(appointment.id)}">Cancel</button>` : ""}</div></article>`;
  }
  function renderAdminDashboard() {
    const pending = appointments.filter((item) => item.status === "pending").length;
    const confirmed = appointments.filter((item) => ["confirmed", "approved"].includes(item.status)).length;
    const completed = appointments.filter((item) => item.status === "completed").length;
    $("#page-admin").innerHTML = `<div class="page-heading"><div><span class="eyebrow">CARELY OPERATIONS</span><h1>Admin overview</h1><p>Monitor your platform and keep every appointment on track.</p></div><button class="button button-primary" data-page="admin-providers">＋ Add provider</button></div>
      <div class="admin-kpis"><div class="admin-kpi"><span>Total appointments</span><b>${appointments.length}</b><small>Across all users</small></div><div class="admin-kpi"><span>Awaiting review</span><b>${pending}</b><small>Need your attention</small></div><div class="admin-kpi"><span>Confirmed visits</span><b>${confirmed}</b><small>On the calendar</small></div><div class="admin-kpi"><span>Active providers</span><b>${providers.filter((provider) => provider.active !== false).length}</b><small>Taking appointments</small></div></div>
      <div class="dashboard-grid"><div class="panel"><div class="panel-heading"><div><h3>Booking status</h3><p>Appointment distribution by status</p></div></div><div class="chart-wrap"><canvas id="adminStatusChart" aria-label="Booking status distribution chart"></canvas></div></div><div class="panel"><div class="panel-heading"><div><h3>Provider distribution</h3><p>Appointments by specialist</p></div></div><div class="chart-wrap"><canvas id="providerChart" aria-label="Appointments per provider chart"></canvas></div></div></div>
      <div class="panel" style="margin-bottom:19px"><div class="panel-heading"><div><h3>Appointment trends</h3><p class="admin-trend-description">Daily appointments for the next 7 days</p></div><select class="admin-chart-period" aria-label="Appointment trend period"><option value="daily">Daily · next 7 days</option><option value="weekly">Weekly · last 8 weeks</option><option value="monthly">Monthly · last 6 months</option></select></div><div class="chart-wrap"><canvas id="adminTrendChart" aria-label="Appointment trends by time period"></canvas></div></div>
      <div class="panel"><div class="panel-heading"><div><h3>Recent bookings</h3><p>Latest platform activity</p></div><button class="text-link" data-page="admin-bookings">Manage bookings →</button></div><div class="activity-list">${appointments.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((appointment) => {
        const provider = appointmentProvider(appointment), user = users.find((item) => item.id === appointment.userId);
        return `<div class="activity-row"><img class="activity-avatar" src="${provider ? escapeHtml(provider.photo) : ""}" alt=""><div class="activity-copy"><b>${escapeHtml(user?.name || "Demo patient")} · ${escapeHtml(provider?.name || "Provider")}</b><small>${formatDate(appointment.date, { month: "short", day: "numeric" })} at ${escapeHtml(appointment.time)}</small></div>${statusBadge(appointment.status)}</div>`;
      }).join("")}</div></div>`;
    if (window.Chart) {
      chartInstances.forEach((chart) => chart.destroy()); chartInstances = [];
      const palette = ["#16877d", "#e7b54f", "#7799cf", "#e37d68", "#a8b2b8"];
      const statuses = ["confirmed", "pending", "completed", "cancelled", "rejected"];
      chartInstances.push(new Chart($("#adminStatusChart"), { type: "doughnut", data: { labels: statuses.map((item) => item[0].toUpperCase() + item.slice(1)), datasets: [{ data: statuses.map((status) => appointments.filter((item) => item.status === status).length), backgroundColor: palette, borderWidth: 0, hoverOffset: 4 }] }, options: { maintainAspectRatio: false, cutout: "68%", plugins: { legend: { position: "right", labels: { usePointStyle: true, pointStyle: "circle", boxWidth: 7, padding: 14, color: "#71808a", font: { size: 9 } } } } } }));
      const topProviders = providers.slice(0, 6);
      chartInstances.push(new Chart($("#providerChart"), { type: "bar", data: { labels: topProviders.map((provider) => provider.name.split(" ")[0]), datasets: [{ data: topProviders.map((provider) => appointments.filter((item) => item.providerId === provider.id).length), backgroundColor: "#81bcb2", borderRadius: 4, maxBarThickness: 25 }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#96a1a8", font: { size: 9 } } }, y: { beginAtZero: true, ticks: { precision: 0, stepSize: 1, color: "#96a1a8", font: { size: 9 } }, grid: { color: "#f0f3f4" }, border: { display: false } } } } }));
    }
    if (adminTrendChart) adminTrendChart.destroy();
    adminTrendChart = null;
    $(".admin-chart-period")?.addEventListener("change", drawAdminTrendChart);
    drawAdminTrendChart();
  }
  function drawAdminTrendChart() {
    const canvas = $("#adminTrendChart");
    if (!canvas || !window.Chart) return;
    if (adminTrendChart) adminTrendChart.destroy();
    const period = $(".admin-chart-period")?.value || "daily";
    let labels = [], values = [];
    if (period === "daily") {
      labels = Array.from({ length: 7 }, (_, index) => {
        const date = new Date(); date.setHours(12, 0, 0, 0); date.setDate(date.getDate() + index);
        return { label: date.toLocaleDateString("en-US", { weekday: "short", day: "numeric" }), date: dateISO(date) };
      });
      $(".admin-trend-description").textContent = "Appointments scheduled for the next 7 days";
      values = labels.map((item) => appointments.filter((appointment) => appointment.date === item.date).length);
    } else if (period === "weekly") {
      labels = Array.from({ length: 8 }, (_, index) => {
        const start = new Date(); start.setHours(12, 0, 0, 0); start.setDate(start.getDate() - start.getDay() - (7 * (7 - index)));
        const end = new Date(start); end.setDate(end.getDate() + 7);
        return { label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }), start: dateISO(start), end: dateISO(end) };
      });
      $(".admin-trend-description").textContent = "Booking volume by week over the last 8 weeks";
      values = labels.map((item) => appointments.filter((appointment) => appointment.date >= item.start && appointment.date < item.end).length);
    } else {
      labels = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - (5 - index));
        return { label: date.toLocaleDateString("en-US", { month: "short" }), month: date.getMonth(), year: date.getFullYear() };
      });
      $(".admin-trend-description").textContent = "Appointment reports by month over the last 6 months";
      values = labels.map((item) => appointments.filter((appointment) => {
        const date = new Date(`${appointment.date}T12:00:00`);
        return date.getMonth() === item.month && date.getFullYear() === item.year;
      }).length);
    }
    adminTrendChart = new Chart(canvas, { type: "line", data: { labels: labels.map((item) => item.label), datasets: [{ label: "Appointments", data: values, borderColor: "#16877d", backgroundColor: "rgba(22,135,125,.09)", borderWidth: 2, fill: true, tension: .35, pointRadius: 3, pointBackgroundColor: "#16877d" }] }, options: { maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { backgroundColor: "#183541", padding: 10, displayColors: false } }, scales: { x: { grid: { display: false }, border: { display: false }, ticks: { color: "#9aa5aa", font: { size: 9 } } }, y: { beginAtZero: true, ticks: { precision: 0, stepSize: 1, color: "#9aa5aa", font: { size: 9 } }, grid: { color: "#f0f3f4" }, border: { display: false } } } } });
  }
  function renderAdminProviders() {
    $("#page-admin-providers").innerHTML = `<div class="page-heading"><div><span class="eyebrow">PRACTICE DIRECTORY</span><h1>Manage providers</h1><p>Add specialists and manage their bookable schedule.</p></div><button class="button button-primary" data-action="add-provider">＋ Add provider</button></div><div class="toolbar"><label class="search-box"><span>⌕</span><input id="adminProviderSearch" type="search" placeholder="Search providers"></label><span class="status-pill status-confirmed">${providers.length} total</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>PROVIDER</th><th>SPECIALTY</th><th>EXPERIENCE</th><th>SCHEDULE</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody id="adminProviderRows">${providers.map(adminProviderRow).join("")}</tbody></table></div>`;
    $("#adminProviderSearch").addEventListener("input", (event) => {
      const query = event.target.value.toLowerCase();
      const visible = providers.filter((provider) => `${provider.name} ${provider.specialty}`.toLowerCase().includes(query));
      $("#adminProviderRows").innerHTML = visible.map(adminProviderRow).join("") || `<tr><td colspan="6">No providers match your search.</td></tr>`;
    });
  }
  function adminProviderRow(provider) {
    return `<tr><td><div class="table-person"><img src="${escapeHtml(provider.photo)}" alt=""><span><strong>${escapeHtml(provider.name)}</strong><small>${escapeHtml(provider.title || "Specialist")}</small></span></div></td><td>${escapeHtml(provider.specialty)}</td><td>${escapeHtml(provider.experience)} years</td><td>${(provider.weekdays || []).length} days · ${(provider.slots || []).length} slots</td><td>${provider.active === false ? `<span class="status-pill status-cancelled">Inactive</span>` : `<span class="status-pill status-confirmed">Active</span>`}</td><td><div class="table-actions"><button class="button button-secondary button-small" data-edit-provider="${escapeHtml(provider.id)}">Edit</button><button class="button button-danger button-small" data-remove-provider="${escapeHtml(provider.id)}">Remove</button></div></td></tr>`;
  }
  function renderAdminBookings() {
    const filtered = appointments.slice().sort((a, b) => b.date.localeCompare(a.date)).filter((item) => adminStatusFilter === "all" || item.status === adminStatusFilter);
    $("#page-admin-bookings").innerHTML = `<div class="page-heading"><div><span class="eyebrow">PLATFORM ACTIVITY</span><h1>All bookings</h1><p>Review appointment requests and manage visit status.</p></div><span class="status-pill status-confirmed">${appointments.length} bookings</span></div><div class="toolbar"><div class="filter-tabs">${["all", "pending", "confirmed", "completed", "cancelled"].map((status) => `<button class="filter-tab ${adminStatusFilter === status ? "active" : ""}" data-admin-filter="${status}">${status === "all" ? "All bookings" : status[0].toUpperCase() + status.slice(1)}</button>`).join("")}</div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>BOOKING</th><th>PATIENT</th><th>PROVIDER</th><th>DATE & TIME</th><th>STATUS</th><th>ACTIONS</th></tr></thead><tbody>${filtered.length ? filtered.map(adminBookingRow).join("") : `<tr><td colspan="6">No bookings in this category.</td></tr>`}</tbody></table></div>`;
    $$("[data-admin-filter]").forEach((button) => button.addEventListener("click", () => { adminStatusFilter = button.dataset.adminFilter; renderAdminBookings(); }));
  }
  function adminBookingRow(appointment) {
    const provider = appointmentProvider(appointment), user = users.find((item) => item.id === appointment.userId);
    return `<tr><td><strong>${escapeHtml(appointment.id)}</strong><small style="display:block;color:#9aa4aa;margin-top:3px">${escapeHtml(appointment.reason || "Visit")}</small></td><td><div class="table-person"><span class="mini-avatar" style="display:grid;place-items:center;background:#eaf3f1;color:#16877d;font-weight:700">${escapeHtml((user?.name || "D").charAt(0))}</span><span><strong>${escapeHtml(user?.name || "Demo patient")}</strong><small>${escapeHtml(user?.email || "")}</small></span></div></td><td>${escapeHtml(provider?.name || "Unavailable")}<small style="display:block;color:#9aa4aa;margin-top:3px">${escapeHtml(provider?.specialty || "")}</small></td><td>${formatDate(appointment.date, { month: "short", day: "numeric" })}<small style="display:block;color:#9aa4aa;margin-top:3px">${escapeHtml(appointment.time)}</small></td><td>${statusBadge(appointment.status)}</td><td><div class="table-actions">${appointment.status === "pending" ? `<button class="button button-primary button-small" data-approve="${escapeHtml(appointment.id)}">Approve</button><button class="button button-danger button-small" data-reject="${escapeHtml(appointment.id)}">Reject</button>` : `<button class="button button-secondary button-small" data-view-booking="${escapeHtml(appointment.id)}">Details</button>`}</div></td></tr>`;
  }
  function renderAdminUsers() {
    $("#page-admin-users").innerHTML = `<div class="page-heading"><div><span class="eyebrow">YOUR COMMUNITY</span><h1>Registered users</h1><p>Browse demo accounts and their appointment activity.</p></div><span class="status-pill status-confirmed">${users.length} accounts</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>USER</th><th>ROLE</th><th>JOINED</th><th>APPOINTMENTS</th><th>ACCOUNT</th></tr></thead><tbody>${users.map((user) => `<tr><td><div class="table-person"><span class="mini-avatar" style="display:grid;place-items:center;background:${user.role === "admin" ? "#f3edf8" : "#eaf3f1"};color:${user.role === "admin" ? "#9070ac" : "#16877d"};font-weight:700">${escapeHtml(user.name.charAt(0))}</span><span><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.email)}</small></span></div></td><td>${user.role === "admin" ? "Administrator" : "Patient"}</td><td>${formatDate(user.joined, { month: "short", day: "numeric", year: "numeric" })}</td><td>${appointments.filter((item) => item.userId === user.id).length}</td><td><span class="status-pill status-confirmed">Active</span></td></tr>`).join("")}</tbody></table></div>`;
  }
  function availableSlots(provider, date, currentId = null) {
    const day = new Date(`${date}T12:00:00`).getDay();
    if (!date || date < dateISO(new Date()) || !(provider.weekdays || []).includes(day)) return [];
    const occupied = appointments.filter((item) => item.providerId === provider.id && item.date === date && item.id !== currentId && !["cancelled", "rejected"].includes(item.status)).map((item) => item.time);
    return (provider.slots || TIMES).filter((slot) => !occupied.includes(slot));
  }
  function openBooking(providerId, appointmentId = null) {
    const provider = providers.find((item) => item.id === providerId);
    if (!provider) { showToast("This provider is no longer available.", "error"); return; }
    const existing = appointmentId ? appointments.find((item) => item.id === appointmentId) : null;
    bookingSelection = { providerId, date: existing?.date || "", slot: existing?.time || "" };
    const minDate = dateISO(new Date());
    showModal(existing ? "Reschedule your visit" : "Book an appointment", existing ? `Choose a new time with ${provider.name}.` : `Choose a convenient time with ${provider.name}.`, `
      <div class="booking-summary"><img src="${escapeHtml(provider.photo)}" alt=""><div><b>${escapeHtml(provider.name)}</b><small>${escapeHtml(provider.specialty)} · $${Number(provider.fee || 100)} per visit</small></div></div>
      <form id="bookingForm"><label class="field">Choose a date<input id="bookingDate" type="date" min="${minDate}" value="${escapeHtml(bookingSelection.date)}" required></label><div class="date-quick-picks" id="dateQuickPicks" aria-label="Next available dates"></div><div class="field"><label for="bookingReason">Reason for visit</label><input id="bookingReason" name="reason" type="text" maxlength="180" placeholder="e.g. Annual check-up or follow-up" value="${escapeHtml(existing?.reason || "")}" autocomplete="off" required></div><div class="field"><span>Available times</span><div class="slot-grid" id="slotGrid"><span style="font-size:10px;color:#96a1a8">Choose a date to see available times.</span></div></div><div id="bookingError" class="form-error"></div><div class="modal-footer"><button type="button" class="button button-secondary" data-action="close-modal">Not now</button><button type="submit" class="button button-primary">${existing ? "Save new time" : "Confirm appointment"} <span>→</span></button></div></form>`);
    $("#bookingDate").addEventListener("change", () => {
      bookingSelection.date = $("#bookingDate").value;
      bookingSelection.slot = "";
      renderDateOptions(provider, existing?.id || null);
      renderSlots(provider, existing?.id || null);
    });
    renderDateOptions(provider, existing?.id || null);
    $("#bookingForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const date = $("#bookingDate").value, reason = $("#bookingReason").value.trim();
      if (!date || date < minDate) { $("#bookingError").textContent = "Please choose today or a future date."; return; }
      if (!bookingSelection.slot) { $("#bookingError").textContent = "Please choose an available time slot."; return; }
      if (!reason) { $("#bookingError").textContent = "Please add a short reason for your visit."; return; }
      const duplicate = appointments.some((item) => item.providerId === providerId && item.date === date && item.time === bookingSelection.slot && item.id !== existing?.id && !["cancelled", "rejected"].includes(item.status));
      if (duplicate) { $("#bookingError").textContent = "That time was just booked. Please choose another slot."; renderSlots(provider, existing?.id || null); return; }
      if (existing) { existing.date = date; existing.time = bookingSelection.slot; existing.reason = reason; }
      else appointments.unshift({ id: uid("CR"), userId: currentUser.id, providerId, date, time: bookingSelection.slot, reason, status: "confirmed", createdAt: dateISO(new Date()) });
      persist(); updateCount(); closeModal();
      showBookingConfirmation(existing ? null : appointments[0], provider, existing ? "Your appointment has been rescheduled." : "Your appointment is confirmed.");
      renderPage(activePage);
    });
    if (bookingSelection.date) renderSlots(provider, existing?.id || null);
  }
  function renderDateOptions(provider, currentId) {
    const container = $("#dateQuickPicks");
    if (!container) return;
    const options = [];
    for (let offset = 0; offset < 90 && options.length < 5; offset += 1) {
      const date = shiftDate(offset);
      if (availableSlots(provider, date, currentId).length) options.push(date);
    }
    container.innerHTML = `<span class="date-quick-label">Next available</span>${options.length ? options.map((date) => {
      const weekday = formatDate(date, { weekday: "short" });
      const monthDay = formatDate(date, { month: "short", day: "numeric" });
      return `<button type="button" class="date-quick-button ${bookingSelection.date === date ? "selected" : ""}" data-quick-date="${date}" aria-pressed="${bookingSelection.date === date}"><b>${escapeHtml(weekday)}</b><span>${escapeHtml(monthDay)}</span></button>`;
    }).join("") : `<span class="date-quick-empty">No available days in the next 90 days.</span>`}`;
    $$("[data-quick-date]", container).forEach((button) => button.addEventListener("click", () => {
      bookingSelection.date = button.dataset.quickDate;
      bookingSelection.slot = "";
      $("#bookingDate").value = bookingSelection.date;
      $("#bookingError").textContent = "";
      renderDateOptions(provider, currentId);
      renderSlots(provider, currentId);
    }));
  }
  function renderSlots(provider, currentId) {
    const grid = $("#slotGrid");
    if (!grid) return;
    const date = bookingSelection.date;
    if (!date) { grid.innerHTML = `<span style="font-size:10px;color:#96a1a8">Choose a date to see available times.</span>`; return; }
    const slots = availableSlots(provider, date, currentId);
    if (!slots.length) {
      const weekday = new Date(`${date}T12:00:00`).getDay();
      grid.innerHTML = `<span style="grid-column:1/-1;font-size:10px;color:#ad7770">${date < dateISO(new Date()) ? "Past dates are not available." : !(provider.weekdays || []).includes(weekday) ? "This provider is not available on that day. Try a weekday." : "All times are booked for this date. Please choose another day."}</span>`;
      return;
    }
    grid.innerHTML = slots.map((slot) => `<button class="slot-button ${bookingSelection.slot === slot ? "selected" : ""}" type="button" data-slot="${escapeHtml(slot)}">${escapeHtml(slot)}</button>`).join("");
    $$("[data-slot]", grid).forEach((button) => button.addEventListener("click", () => { bookingSelection.slot = button.dataset.slot; renderSlots(provider, currentId); }));
  }
  function showBookingConfirmation(appointment, provider, message) {
    showModal(appointment ? "You’re all booked!" : "Visit rescheduled", "A little time for your health is time well spent.", `<div class="confirm-box"><div class="confirm-icon">✓</div><p>${escapeHtml(message)} ${appointment ? `${escapeHtml(provider.name)} is looking forward to seeing you.` : ""}</p>${appointment ? `<div class="confirm-id">${escapeHtml(appointment.id)}</div><p>${formatDate(appointment.date, { weekday: "long", month: "long", day: "numeric" })} at ${escapeHtml(appointment.time)}</p>` : ""}<div class="modal-footer" style="justify-content:center"><button class="button button-primary" data-action="close-modal">Done</button><button class="button button-secondary" data-page="appointments">View appointments</button></div></div>`);
  }
  function showBookingDetails(id) {
    const appointment = appointments.find((item) => item.id === id);
    if (!appointment) return;
    const provider = appointmentProvider(appointment);
    showModal("Appointment details", `Booking reference ${appointment.id}`, `<div class="booking-summary"><img src="${provider ? escapeHtml(provider.photo) : ""}" alt=""><div><b>${escapeHtml(provider?.name || "Provider unavailable")}</b><small>${escapeHtml(provider?.specialty || "Specialist")} · ${escapeHtml(provider?.title || "")}</small></div></div><div class="form-grid"><div class="field"><span>DATE</span><b>${formatDate(appointment.date, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}</b></div><div class="field"><span>TIME</span><b>${escapeHtml(appointment.time)}</b></div><div class="field"><span>STATUS</span>${statusBadge(appointment.status)}</div><div class="field"><span>BOOKING ID</span><b>${escapeHtml(appointment.id)}</b></div><div class="field field-full"><span>REASON FOR VISIT</span><b>${escapeHtml(appointment.reason || "Not provided")}</b></div></div><div class="modal-footer"><button class="button button-primary" data-action="close-modal">Close</button></div>`);
  }
  function confirmCancel(id) {
    const appointment = appointments.find((item) => item.id === id);
    if (!appointment) return;
    showModal("Cancel this appointment?", "You can book another visit whenever you’re ready.", `<div class="confirm-box"><div class="confirm-icon" style="background:#fff0ed;color:#c36857">!</div><p>Your appointment on <b>${formatDate(appointment.date, { month: "short", day: "numeric" })}</b> at <b>${escapeHtml(appointment.time)}</b> will be cancelled and the slot will become available again.</p><div class="modal-footer" style="justify-content:center"><button class="button button-secondary" data-action="close-modal">Keep appointment</button><button class="button button-danger" data-confirm-cancel="${escapeHtml(id)}">Yes, cancel visit</button></div></div>`);
  }
  function openProviderForm(provider = null) {
    const weekdays = provider?.weekdays || [1, 2, 3, 4, 5];
    const dayOptions = [["Mon",1],["Tue",2],["Wed",3],["Thu",4],["Fri",5],["Sat",6],["Sun",0]];
    showModal(provider ? "Edit provider" : "Add a provider", provider ? "Update profile details and appointment schedule." : "Add a specialist to the Carely directory.", `<form id="providerForm"><div class="form-grid"><label class="field">Full name<input name="name" required value="${escapeHtml(provider?.name || "")}" placeholder="Dr. Jane Smith"></label><label class="field">Professional title<input name="title" value="${escapeHtml(provider?.title || "MD")}" placeholder="MD, FACC"></label><label class="field">Specialty<select name="specialty" required>${specializations.map((specialty) => `<option ${provider?.specialty === specialty ? "selected" : ""}>${specialty}</option>`).join("")}</select></label><label class="field">Years of experience<input name="experience" type="number" min="0" max="60" required value="${escapeHtml(provider?.experience || 5)}"></label><label class="field">Consultation fee ($)<input name="fee" type="number" min="0" required value="${escapeHtml(provider?.fee || 100)}"></label><label class="field">Profile photo URL<input name="photo" type="url" value="${escapeHtml(provider?.photo || "")}" placeholder="https://..."></label><label class="field field-full">About<textarea name="bio" maxlength="350" placeholder="A brief introduction">${escapeHtml(provider?.bio || "")}</textarea></label></div><div class="field"><span>Available weekdays</span><div style="display:flex;flex-wrap:wrap;gap:12px">${dayOptions.map(([day, value]) => `<label style="display:flex;align-items:center;gap:5px;font-size:10px;font-weight:500"><input type="checkbox" name="weekdays" value="${value}" ${weekdays.includes(value) ? "checked" : ""}>${day}</label>`).join("")}</div></div><label class="field">Daily appointment times <small style="color:#9aa5aa;font-weight:400">Comma-separated, e.g. 09:00 AM, 10:30 AM</small><input name="slots" value="${escapeHtml((provider?.slots || TIMES.slice(0, 10)).join(", "))}" required></label><label style="display:flex;gap:7px;align-items:center;font-size:10px;margin-bottom:12px"><input type="checkbox" name="active" ${provider?.active === false ? "" : "checked"}> Provider is accepting appointments</label><div id="providerFormError" class="form-error"></div><div class="modal-footer"><button type="button" class="button button-secondary" data-action="close-modal">Cancel</button><button type="submit" class="button button-primary">${provider ? "Save changes" : "Add provider"}</button></div></form>`);
    $("#providerForm").addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const name = String(form.get("name") || "").trim();
      const slots = String(form.get("slots") || "").split(",").map((slot) => slot.trim()).filter(Boolean);
      const chosenDays = $$('input[name="weekdays"]:checked', event.currentTarget).map((input) => Number(input.value));
      if (chosenDays.length === 0) { $("#providerFormError").textContent = "Choose at least one available weekday."; return; }
      if (!slots.length || slots.length > 30) { $("#providerFormError").textContent = "Add between 1 and 30 time slots."; return; }
      if (slots.some((slot) => !/^((0?[1-9]|1[0-2]):[0-5]\d) (AM|PM)$/i.test(slot))) { $("#providerFormError").textContent = "Use time format like 09:00 AM, 02:30 PM."; return; }
      const duplicateName = providers.some((item) => item.name.toLowerCase() === name.toLowerCase() && item.id !== provider?.id);
      if (duplicateName) { $("#providerFormError").textContent = "A provider with this name already exists."; return; }
      const updated = { ...(provider || {}), id: provider?.id || uid("provider"), name, title: String(form.get("title") || "Specialist").trim(), specialty: String(form.get("specialty")), experience: Number(form.get("experience")), fee: Number(form.get("fee")), photo: String(form.get("photo") || "").trim() || photo(0), bio: String(form.get("bio") || "").trim(), weekdays: chosenDays, slots, active: form.has("active"), rating: provider?.rating || 5, reviews: provider?.reviews || 0 };
      if (provider) providers = providers.map((item) => item.id === provider.id ? updated : item); else providers.push(updated);
      persist(); closeModal(); showToast(provider ? "Provider details updated." : "Provider added successfully."); renderAdminProviders();
    });
  }
  function removeProvider(id) {
    const provider = providers.find((item) => item.id === id);
    if (!provider) return;
    showModal("Remove this provider?", "This provider will no longer appear in search results.", `<div class="confirm-box"><div class="confirm-icon" style="background:#fff0ed;color:#c36857">!</div><p>Remove <b>${escapeHtml(provider.name)}</b> from the directory? Existing booking history will be preserved.</p><div class="modal-footer" style="justify-content:center"><button class="button button-secondary" data-action="close-modal">Keep provider</button><button class="button button-danger" data-confirm-remove="${escapeHtml(id)}">Remove provider</button></div></div>`);
  }
  function confirmAction(id, action) {
    const appointment = appointments.find((item) => item.id === id);
    if (!appointment) return;
    if (action === "cancel") appointment.status = "cancelled";
    if (action === "approve") appointment.status = "approved";
    if (action === "reject") appointment.status = "rejected";
    persist(); updateCount(); closeModal();
    showToast(action === "cancel" ? "Appointment cancelled. The time is available again." : `Appointment ${action === "approve" ? "approved" : "rejected"}.`);
    renderPage(activePage);
  }
  function resetDemo() {
    showModal("Reset demo data?", "Restore the original providers, users, and sample bookings.", `<div class="confirm-box"><div class="confirm-icon">⟲</div><p>This replaces all demo changes in this browser with the original sample data. Your current session will remain signed in.</p><div class="modal-footer" style="justify-content:center"><button class="button button-secondary" data-action="close-modal">Keep my changes</button><button class="button button-primary" data-action="confirm-reset">Reset everything</button></div></div>`);
  }
  function setAuthMode(mode) {
    authMode = mode;
    $("#authTitle").textContent = mode === "login" ? "Welcome back" : "Create your account";
    $("#authSubtitle").textContent = mode === "login" ? "Sign in to continue to your care dashboard." : "Join Carely and make time for better care.";
    $("#authSubmitText").textContent = mode === "login" ? "Sign in to dashboard" : "Create my account";
    $("#nameField").classList.toggle("hidden", mode !== "register");
    $$(".auth-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.mode === mode));
    $("#authError").textContent = "";
    $("#authPassword").autocomplete = mode === "login" ? "current-password" : "new-password";
  }
  function authenticate(user) {
    currentUser = user;
    localStorage.setItem(STORE.session, user.id);
    activePage = "dashboard"; appShell();
  }
  function loginSubmit(event) {
    event.preventDefault();
    const name = $("#authName").value.trim(), email = $("#authEmail").value.trim().toLowerCase(), password = $("#authPassword").value;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $("#authError").textContent = "Enter a valid email address."; return; }
    if (password.length < 6) { $("#authError").textContent = "Password must be at least 6 characters."; return; }
    if (authMode === "register") {
      if (name.length < 2) { $("#authError").textContent = "Enter your name (at least 2 characters)."; return; }
      if (users.some((user) => user.email === email)) { $("#authError").textContent = "An account with this email already exists. Sign in instead."; return; }
      const user = { id: uid("user"), name, email, password, role: "user", joined: dateISO(new Date()) };
      users.push(user); persist(); showToast("Your account is ready. Welcome to Carely!"); authenticate(user); return;
    }
    const user = users.find((entry) => entry.email === email && entry.password === password);
    if (!user) { $("#authError").textContent = "We couldn’t find an account with those details."; return; }
    authenticate(user);
  }
  function logout() {
    localStorage.removeItem(STORE.session); currentUser = null;
    $("#appView").classList.add("hidden"); $("#authView").classList.remove("hidden");
    $("#authForm").reset(); setAuthMode("login");
  }
  function bindEvents() {
    document.addEventListener("click", (event) => {
      const target = event.target.closest("button, a, [data-dismiss]");
      if (!target) return;
      if (target.dataset.page) { event.preventDefault(); if ($("#modalRoot").innerHTML) closeModal(); navigate(target.dataset.page); return; }
      if (target.dataset.mode) { setAuthMode(target.dataset.mode); return; }
      if (target.dataset.demo) {
        const user = users.find((entry) => entry.role === target.dataset.demo || entry.email === (target.dataset.demo === "admin" ? "admin@demo.com" : "alex@demo.com"));
        if (user) authenticate(user);
        return;
      }
      if (target.id === "logoutButton") { logout(); return; }
      if (target.id === "menuButton") { $("#sidebar").classList.toggle("open"); return; }
      if (target.id === "resetDataButton") { resetDemo(); return; }
      if (target.id === "supportButton") { showModal("We’re here to help", "Carely support", `<div class="confirm-box"><div class="confirm-icon">✦</div><p>Questions about booking? Our demo care team is happy to help.</p><p><b>hello@carely.demo</b><br>Monday – Friday · 9:00 AM – 5:00 PM</p><div class="modal-footer" style="justify-content:center"><button class="button button-primary" data-action="close-modal">Got it</button></div></div>`); return; }
      if (target.id === "notificationsButton") { showToast("You’re all caught up."); return; }
      if (target.dataset.bookProvider) { openBooking(target.dataset.bookProvider); return; }
      if (target.dataset.viewBooking) { showBookingDetails(target.dataset.viewBooking); return; }
      if (target.dataset.reschedule) {
        const appointment = appointments.find((item) => item.id === target.dataset.reschedule);
        if (appointment) openBooking(appointment.providerId, appointment.id);
        return;
      }
      if (target.dataset.cancel) { confirmCancel(target.dataset.cancel); return; }
      if (target.dataset.approve) { confirmAction(target.dataset.approve, "approve"); return; }
      if (target.dataset.reject) { confirmAction(target.dataset.reject, "reject"); return; }
      if (target.dataset.editProvider) { const provider = providers.find((item) => item.id === target.dataset.editProvider); if (provider) openProviderForm(provider); return; }
      if (target.dataset.removeProvider) { removeProvider(target.dataset.removeProvider); return; }
      if (target.dataset.action === "add-provider") { openProviderForm(); return; }
      if (target.dataset.action === "close-modal") { closeModal(); return; }
      if (target.dataset.action === "clear-provider-filters") { providerSearch = ""; providerCategory = "All specialties"; renderProviders(); return; }
      if (target.dataset.action === "clear-date-filter") { $("#appointmentDateFilter").value = ""; renderAppointments(); return; }
      if (target.dataset.confirmCancel) { confirmAction(target.dataset.confirmCancel, "cancel"); return; }
      if (target.dataset.confirmRemove) {
        const provider = providers.find((item) => item.id === target.dataset.confirmRemove);
        providers = providers.filter((item) => item.id !== target.dataset.confirmRemove);
        persist(); closeModal(); showToast(`${provider?.name || "Provider"} removed from the directory.`); renderAdminProviders(); return;
      }
      if (target.dataset.action === "confirm-reset") {
        providers = seedProviders(); users = seedUsers(); appointments = seedAppointments(); persist();
        const refreshedUser = users.find((user) => user.email === currentUser.email) || users[0];
        currentUser = refreshedUser; localStorage.setItem(STORE.session, currentUser.id);
        closeModal(); showToast("Demo data restored to its original state."); appShell(); return;
      }
      if (target.dataset.dismiss === "true" && target.classList.contains("modal-backdrop")) closeModal();
    });
    $("#authForm").addEventListener("submit", loginSubmit);
    $("#modalRoot").addEventListener("click", (event) => { if (event.target.classList.contains("modal-backdrop") && event.target.dataset.dismiss === "true") closeModal(); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeModal(); });
  }
  function start() {
    initializeData();
    bindEvents();
    const sessionId = localStorage.getItem(STORE.session);
    if (sessionId) {
      currentUser = users.find((user) => user.id === sessionId) || null;
      if (currentUser) { appShell(); return; }
      localStorage.removeItem(STORE.session);
    }
    setAuthMode("login");
  }
  start();
})();
