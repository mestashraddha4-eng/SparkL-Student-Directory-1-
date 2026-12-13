/* SparkL Student Directory — standalone simulated-data prototype. */
'use strict';

const app = document.getElementById('app');
const sessionArea = document.getElementById('session-area');
let students = [];
let signedIn = sessionStorage.getItem('sparklDemoSignedIn') === 'true';

async function loadStudents() {
  try {
    const response = await fetch('data/students.json');
    if (!response.ok) throw new Error('Could not load sample records.');
    const data = await response.json();
    if (!Array.isArray(data.students)) throw new Error('Sample records have an invalid format.');
    students = data.students;
    renderRoute();
  } catch (error) {
    app.innerHTML = `<section class="empty"><h2>Records could not be loaded</h2><p>${escapeHtml(error.message)} If you opened this file directly, start the local server using the README instructions.</p></section>`;
  }
}
function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function route() { return location.hash || '#/'; }
function renderSession() {
  sessionArea.innerHTML = signedIn ? '<span class="status">Signed in: demo staff</span> <button class="button secondary" id="signout">Sign out</button>' : '';
  const signout = document.getElementById('signout');
  if (signout) signout.addEventListener('click', () => { signedIn = false; sessionStorage.removeItem('sparklDemoSignedIn'); location.hash = '#/'; renderRoute(); });
}
function renderRoute() {
  renderSession();
  if (!signedIn) { renderSignIn(); return; }
  const match = route().match(/^#\/student\/([^/]+)$/);
  if (match) renderProfile(decodeURIComponent(match[1])); else renderDirectory();
}
function renderSignIn() {
  app.innerHTML = `<section class="signin"><p class="pill">DEMO ACCESS</p><h1>Student directory</h1><h2>Sign in required</h2><p>Student records are visible to authorised SparkL staff only.<br>Demo only: no real login or password is used. Choose the simulated staff role.</p><button class="button" id="demo-signin">Sign in as demo staff member</button></section>`;
  document.getElementById('demo-signin').addEventListener('click', () => { signedIn = true; sessionStorage.setItem('sparklDemoSignedIn','true'); location.hash = '#/'; renderRoute(); });
}
function renderDirectory() {
  app.innerHTML = `<h1>Student directory</h1><p class="subtitle">Find a simulated learner by name or UID, or narrow the list by centre.</p>
    <section class="panel toolbar" aria-label="Directory search and filters">
      <div class="field"><label for="search">Search name or UID</label><input id="search" type="search" placeholder="e.g. Student A or SPK-SIM-001" autocomplete="off"></div>
      <div class="field"><label for="centre">Centre</label><select id="centre"><option value="">All centres</option></select></div>
      <button class="button secondary" id="clear">Clear filters</button>
    </section>
    <p class="count" id="count" aria-live="polite"></p><div id="results"></div>`;
  const centreSelect = document.getElementById('centre');
  [...new Map(students.map(s => [s.centre_id, s.centre_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1])).forEach(([id,name]) => { const option=document.createElement('option'); option.value=id; option.textContent=name; centreSelect.appendChild(option); });
  document.getElementById('search').addEventListener('input', updateResults);
  centreSelect.addEventListener('change', updateResults);
  document.getElementById('clear').addEventListener('click', () => { document.getElementById('search').value=''; centreSelect.value=''; updateResults(); });
  updateResults();
}
function updateResults() {
  const query = document.getElementById('search').value.trim().toLocaleLowerCase();
  const centre = document.getElementById('centre').value;
  const filtered = students.filter(s => (!query || s.student_name.toLocaleLowerCase().includes(query) || s.student_uid.toLocaleLowerCase().includes(query)) && (!centre || s.centre_id === centre)).sort((a,b)=>a.student_uid.localeCompare(b.student_uid));
  document.getElementById('count').textContent = `${filtered.length} of ${students.length} students`;
  const results = document.getElementById('results');
  if (!filtered.length) { results.innerHTML = `<section class="empty"><h3>No matching students found</h3><p>Try another name or UID, or choose “All centres”.</p></section>`; return; }
  results.innerHTML = `<div class="table-wrap"><table><thead><tr><th>UID</th><th>Name</th><th>Centre</th><th>Latest year</th></tr></thead><tbody>${filtered.map(s=>`<tr><td class="uid">${escapeHtml(s.student_uid)}</td><td><button class="name-link" data-uid="${escapeHtml(s.student_uid)}">${escapeHtml(s.student_name)}</button></td><td>${escapeHtml(s.centre_name)}</td><td>${escapeHtml(latestYear(s))}</td></tr>`).join('')}</tbody></table></div>`;
  results.querySelectorAll('[data-uid]').forEach(button=>button.addEventListener('click',()=>{location.hash=`#/student/${encodeURIComponent(button.dataset.uid)}`;}));
}
function latestYear(student) { return student.academic_records.map(r=>r.academic_year).sort().at(-1) || 'NOT ENTERED'; }
function renderProfile(uid) {
  const student = students.find(s=>s.student_uid===uid);
  if (!student) { app.innerHTML='<a class="back" href="#/">← Back to directory</a><section class="empty"><h2>Student record not found</h2><p>This UID does not match a record in the simulated directory.</p></section>'; return; }
  const years = [...student.academic_records].sort((a,b)=>b.academic_year.localeCompare(a.academic_year));
  app.innerHTML = `<a class="back" href="#/">← Back to directory</a><div class="profile-head"><div><p class="pill">SIMULATED LEARNER PROFILE</p><h1>${escapeHtml(student.student_name)}</h1><p class="status">${escapeHtml(student.student_uid)}</p></div><button class="button secondary" onclick="location.hash='#/'">Back to results</button></div>
    <section class="meta-grid"><div class="meta"><span>Centre</span><strong>${escapeHtml(student.centre_name)}</strong><small class="status">${escapeHtml(student.centre_id)}</small></div><div class="meta"><span>School grade</span><strong>${escapeHtml(student.school_grade || 'NOT ENTERED')}</strong></div><div class="meta"><span>Academic records</span><strong>${years.length} year(s)</strong></div></section>
    <h2>Academic record by year</h2>${years.map(renderYear).join('')}`;
}
function renderYear(record) {
  const attendance = record.attendance_record?.display || 'NOT ENTERED';
  return `<section class="year-card"><div class="year-top"><h3>Academic year ${escapeHtml(record.academic_year)}</h3><span class="pill">SIMULATED RECORD</span></div><p class="year-detail">Attendance: ${escapeHtml(attendance)}</p>
    <div class="table-wrap"><table class="skill-table"><thead><tr><th>Subject</th><th>Starting</th><th>Periodic</th><th>Ending</th></tr></thead><tbody>${record.subjects.map(subject=>`<tr><td><strong>${escapeHtml(subject.subject)}</strong></td>${['Starting','Periodic','Ending'].map(period=>{const assessment=subject.assessments.find(a=>a.assessment_period===period);const value=assessment?.skill_grade_output || assessment?.recorded_learning_level;return `<td>${value ? escapeHtml(value) : '<span class="not-entered">Not entered</span>'}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="year-detail">Assessment outputs are shown only when entered by an educator. No grades or progress values are generated by this prototype.</p></section>`;
}
window.addEventListener('hashchange', renderRoute);
loadStudents();
