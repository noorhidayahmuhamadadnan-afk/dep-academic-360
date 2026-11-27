/* ============================================================
   DEP ACADEMIC 360 – script.js
   Politeknik Sultan Idris Shah (PSIS)
   DEMO DATA – NOT REAL STUDENT RECORDS
   ============================================================ */

// ============================================================
// 1. MASTER DATA
// ============================================================

const COURSES = [
  { code: "DET1013", name: "Circuit Analysis"             },
  { code: "DET1023", name: "Electronic Devices"           },
  { code: "DET1033", name: "Digital Electronics"          },
  { code: "DET1043", name: "Telecommunication Principles" },
  { code: "DET1053", name: "Electrical Technology"        },
];

const CLASSES = ["DEP1A", "DEP1B", "DEP1C"];

// GPA scale (Malaysian polytechnic)
function gradeToGPA(grade) {
  const map = { A: 4.0, B: 3.0, C: 2.0, D: 1.0, F: 0.0 };
  return map[grade] ?? 0.0;
}

function marksToGrade(marks) {
  if (marks >= 80) return "A";
  if (marks >= 65) return "B";
  if (marks >= 50) return "C";
  if (marks >= 40) return "D";
  return "F";
}

// Seeded pseudo-random to keep data consistent on reload
function seededRand(seed) {
  let s = seed;
  return function () {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateStudentData() {
  const rand = seededRand(42);
  const records = [];
  let studentNum = 1;

  // 20 students per class × 3 classes × 5 courses = 300 records total
  CLASSES.forEach((cls) => {
    for (let s = 1; s <= 20; s++) {
      const sid = `DEP-${String(studentNum).padStart(3, "0")}`;
      studentNum++;

      COURSES.forEach((course) => {
        // Weight marks by class (DEP1A slightly stronger, DEP1C slightly weaker for variety)
        let base = cls === "DEP1A" ? 68 : cls === "DEP1B" ? 62 : 58;
        // Individual variance
        let marks = Math.round(base + (rand() * 36 - 10));
        marks = Math.max(20, Math.min(100, marks));

        const grade = marksToGrade(marks);
        const gpa   = gradeToGPA(grade);

        records.push({
          studentId:  sid,
          cls,
          courseCode: course.code,
          courseName: course.name,
          marks,
          grade,
          gpa,
          status:     grade === "F" ? "FAIL" : "PASS",
        });
      });
    }
  });

  return records;
}

const ALL_RECORDS = generateStudentData();

// ============================================================
// 2. STATE
// ============================================================

let activeClass  = "ALL";
let activeCourse = "ALL";
let searchId     = "";

let classChartInst  = null;
let gradeChartInst  = null;
let courseChartInst = null;

// ============================================================
// 3. FILTER LOGIC
// ============================================================

function getFilteredRecords() {
  return ALL_RECORDS.filter((r) => {
    const matchClass  = activeClass  === "ALL" || r.cls        === activeClass;
    const matchCourse = activeCourse === "ALL" || r.courseCode === activeCourse;
    const matchSearch = searchId.trim() === "" || r.studentId.toLowerCase().includes(searchId.trim().toLowerCase());
    return matchClass && matchCourse && matchSearch;
  });
}

// ============================================================
// 4. KPI CARDS
// ============================================================

function updateKPIs(records) {
  // Unique students
  const uniqueStudents = new Set(records.map((r) => r.studentId));
  document.getElementById("kpiStudents").textContent = uniqueStudents.size;

  const total    = records.length;
  const passed   = records.filter((r) => r.status === "PASS").length;
  const failed   = total - passed;
  const passRate = total ? ((passed / total) * 100).toFixed(1) : "0.0";
  const failRate = total ? ((failed / total) * 100).toFixed(1) : "0.0";

  document.getElementById("kpiPassRate").textContent  = `${passRate}%`;
  document.getElementById("kpiFailRate").textContent  = `${failRate}%`;

  const avgGPA = total
    ? (records.reduce((sum, r) => sum + r.gpa, 0) / total).toFixed(2)
    : "0.00";
  document.getElementById("kpiAvgGPA").textContent = avgGPA;
}

// ============================================================
// 5. CLASS CHART
// ============================================================

function buildClassChart(records) {
  const ctx = document.getElementById("classChart").getContext("2d");

  const data = CLASSES.map((cls) => {
    const clsRecords = records.filter((r) => r.cls === cls);
    if (!clsRecords.length) return 0;
    const passed = clsRecords.filter((r) => r.status === "PASS").length;
    return parseFloat(((passed / clsRecords.length) * 100).toFixed(1));
  });

  const passRateData = data;
  const failRateData = data.map((v) => parseFloat((100 - v).toFixed(1)));

  const chartData = {
    labels: CLASSES,
    datasets: [
      {
        label: "Pass Rate (%)",
        data: passRateData,
        backgroundColor: "rgba(22, 163, 74, 0.82)",
        borderColor: "#16a34a",
        borderWidth: 1.5,
        borderRadius: 6,
      },
      {
        label: "Fail Rate (%)",
        data: failRateData,
        backgroundColor: "rgba(220, 38, 38, 0.72)",
        borderColor: "#dc2626",
        borderWidth: 1.5,
        borderRadius: 6,
      },
    ],
  };

  if (classChartInst) classChartInst.destroy();
  classChartInst = new Chart(ctx, {
    type: "bar",
    data: chartData,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { font: { size: 12 } } },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: { callback: (v) => `${v}%`, font: { size: 11 } },
          grid: { color: "rgba(0,0,0,0.05)" },
        },
        x: { ticks: { font: { size: 12 } }, grid: { display: false } },
      },
    },
  });
}

// ============================================================
// 6. GRADE DISTRIBUTION CHART
// ============================================================

function buildGradeChart(records) {
  const ctx = document.getElementById("gradeChart").getContext("2d");

  const gradeCounts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  records.forEach((r) => { gradeCounts[r.grade]++; });

  if (gradeChartInst) gradeChartInst.destroy();
  gradeChartInst = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Grade A", "Grade B", "Grade C", "Grade D", "Grade F"],
      datasets: [
        {
          data: [gradeCounts.A, gradeCounts.B, gradeCounts.C, gradeCounts.D, gradeCounts.F],
          backgroundColor: [
            "#16a34a",
            "#2563eb",
            "#ca8a04",
            "#ea580c",
            "#dc2626",
          ],
          borderColor: "#ffffff",
          borderWidth: 2,
          hoverOffset: 8,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "60%",
      plugins: {
        legend: {
          position: "right",
          labels: { font: { size: 12 }, padding: 14, boxWidth: 14 },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct   = total ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
              return ` ${ctx.label}: ${ctx.parsed} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

// ============================================================
// 7. COURSE PERFORMANCE CHART
// ============================================================

function buildCourseChart(records) {
  const ctx = document.getElementById("courseChart").getContext("2d");

  // Determine which courses are visible in filtered records
  const visibleCodes = [...new Set(records.map((r) => r.courseCode))];
  const visibleCourses = COURSES.filter((c) => visibleCodes.includes(c.code));

  const labels   = visibleCourses.map((c) => c.code);
  const passData = visibleCourses.map((c) => {
    const cr     = records.filter((r) => r.courseCode === c.code);
    if (!cr.length) return 0;
    return parseFloat(((cr.filter((r) => r.status === "PASS").length / cr.length) * 100).toFixed(1));
  });
  const failData = passData.map((v) => parseFloat((100 - v).toFixed(1)));

  if (courseChartInst) courseChartInst.destroy();
  courseChartInst = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Pass Rate (%)",
          data: passData,
          backgroundColor: "rgba(37, 99, 235, 0.80)",
          borderColor: "#2563eb",
          borderWidth: 1.5,
          borderRadius: 6,
        },
        {
          label: "Fail Rate (%)",
          data: failData,
          backgroundColor: "rgba(239, 68, 68, 0.70)",
          borderColor: "#ef4444",
          borderWidth: 1.5,
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "top", labels: { font: { size: 12 } } },
        tooltip: {
          callbacks: {
            title: (items) => {
              const code = items[0].label;
              const course = COURSES.find((c) => c.code === code);
              return course ? `${code} – ${course.name}` : code;
            },
            label: (ctx) => ` ${ctx.dataset.label}: ${ctx.parsed.y}%`,
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: { callback: (v) => `${v}%`, font: { size: 11 } },
          grid: { color: "rgba(0,0,0,0.05)" },
        },
        x: { ticks: { font: { size: 12 } }, grid: { display: false } },
      },
    },
  });
}

// ============================================================
// 8. STUDENT TABLE
// ============================================================

function gradeBadgeClass(grade) {
  const map = { A: "badge-grade-a", B: "badge-grade-b", C: "badge-grade-c", D: "badge-grade-d", F: "badge-grade-f" };
  return map[grade] || "";
}

function classPillClass(cls) {
  const map = { DEP1A: "class-dep1a", DEP1B: "class-dep1b", DEP1C: "class-dep1c" };
  return map[cls] || "";
}

function updateTable(records) {
  const tbody = document.getElementById("studentTableBody");
  document.getElementById("tableCount").textContent = `Showing ${records.length} record${records.length !== 1 ? "s" : ""}`;

  if (!records.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="no-results">No records match the selected filters.</td></tr>`;
    return;
  }

  tbody.innerHTML = records
    .map(
      (r) => `
      <tr>
        <td><strong>${r.studentId}</strong></td>
        <td><span class="class-pill ${classPillClass(r.cls)}">${r.cls}</span></td>
        <td>${r.courseCode}</td>
        <td>${r.courseName}</td>
        <td>${r.marks}</td>
        <td><span class="badge ${gradeBadgeClass(r.grade)}">${r.grade}</span></td>
        <td>${r.gpa.toFixed(2)}</td>
        <td><span class="badge ${r.status === "PASS" ? "badge-pass" : "badge-fail"}">${r.status}</span></td>
      </tr>`
    )
    .join("");
}

// ============================================================
// 9. MASTER REFRESH
// ============================================================

function refreshDashboard() {
  const records = getFilteredRecords();
  updateKPIs(records);
  buildClassChart(records);
  buildGradeChart(records);
  buildCourseChart(records);
  updateTable(records);
}

// ============================================================
// 10. POPULATE COURSE DROPDOWN
// ============================================================

function populateCourseDropdown() {
  const sel = document.getElementById("filterCourse");
  COURSES.forEach((c) => {
    const opt = document.createElement("option");
    opt.value = c.code;
    opt.textContent = `${c.code} – ${c.name}`;
    sel.appendChild(opt);
  });
}

// ============================================================
// 11. SIDEBAR NAV ACTIVE STATE (smooth scroll handled by CSS)
// ============================================================

function setupNavHighlight() {
  const items = document.querySelectorAll(".nav-item");
  items.forEach((item) => {
    item.addEventListener("click", () => {
      items.forEach((i) => i.classList.remove("active"));
      item.classList.add("active");
    });
  });

  // Scroll-based highlight
  const sections = document.querySelectorAll(".section");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          items.forEach((item) => {
            item.classList.toggle("active", item.dataset.section === id);
          });
        }
      });
    },
    { threshold: 0.4, rootMargin: "-64px 0px 0px 0px" }
  );
  sections.forEach((s) => observer.observe(s));
}

// ============================================================
// 12. MOBILE SIDEBAR TOGGLE
// ============================================================

function setupMobileSidebar() {
  const toggle   = document.getElementById("sidebarToggle");
  const sidebar  = document.getElementById("sidebar");

  // Create overlay
  const overlay = document.createElement("div");
  overlay.className = "sidebar-overlay";
  document.body.appendChild(overlay);

  toggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("show");
  });
  overlay.addEventListener("click", () => {
    sidebar.classList.remove("open");
    overlay.classList.remove("show");
  });

  // Close on nav click (mobile)
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.addEventListener("click", () => {
      if (window.innerWidth <= 768) {
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
      }
    });
  });
}

// ============================================================
// 13. EVENT LISTENERS
// ============================================================

function setupEventListeners() {
  document.getElementById("filterClass").addEventListener("change", (e) => {
    activeClass = e.target.value;
    refreshDashboard();
  });

  document.getElementById("filterCourse").addEventListener("change", (e) => {
    activeCourse = e.target.value;
    refreshDashboard();
  });

  document.getElementById("searchStudent").addEventListener("input", (e) => {
    searchId = e.target.value;
    refreshDashboard();
  });

  document.getElementById("resetFilters").addEventListener("click", () => {
    activeClass  = "ALL";
    activeCourse = "ALL";
    searchId     = "";
    document.getElementById("filterClass").value   = "ALL";
    document.getElementById("filterCourse").value  = "ALL";
    document.getElementById("searchStudent").value = "";
    refreshDashboard();
  });
}

// ============================================================
// 14. INIT
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  populateCourseDropdown();
  setupEventListeners();
  setupNavHighlight();
  setupMobileSidebar();
  refreshDashboard();

  console.log(
    "%cDEP ACADEMIC 360 — DEMO DATA ONLY\n%cNOT REAL STUDENT RECORDS",
    "color:#0d2240;font-weight:bold;font-size:14px",
    "color:#dc2626;font-size:12px"
  );
});
