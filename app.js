// Shopee Backlog Carandiru - Shared JavaScript

// ─── Data Management ────────────────────────────────────────────────────────

const STORAGE_KEY = "shopee_backlog_entries";
const BR_STORAGE_KEY = "shopee_br_data";
const BR_AUTH_KEY = "shopee_br_auth";

// Seed data
const SEED_DATA = [
  { date: "30/03/2026", amarelo: 149, erro: 233, onhold: 502, fleet: 272, office: 0 },
  { date: "31/03/2026", amarelo: 51, erro: 178, onhold: 252, fleet: 109, office: 0 },
  { date: "01/04/2026", amarelo: 149, erro: 230, onhold: 61, fleet: 87, office: 0 },
  { date: "02/04/2026", amarelo: 82, erro: 198, onhold: 37, fleet: 162, office: 0 },
  { date: "03/04/2026", amarelo: 209, erro: 361, onhold: 2099, fleet: 187, office: 3010 },
  { date: "04/04/2026", amarelo: 177, erro: 147, onhold: 45, fleet: 65, office: 2484 },
  { date: "05/04/2026", amarelo: 57, erro: 165, onhold: 29, fleet: 120, office: 987 },
];

// Load entries from localStorage
function loadEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const entries = JSON.parse(raw);
      return mergeWithBRData(entries);
    }
  } catch (e) {
    console.error("Error loading entries:", e);
  }
  
  const merged = mergeWithBRData(SEED_DATA);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  return merged;
}

// Count BRs by date and category
function countBRsByDateAndCategory(date) {
  try {
    const brRaw = localStorage.getItem(BR_STORAGE_KEY);
    if (!brRaw) return { amarelo: 0, erro: 0, onhold: 0, fleet: 0, office: 0 };
    
    const brs = JSON.parse(brRaw);
    const counts = { amarelo: 0, erro: 0, onhold: 0, fleet: 0, office: 0 };
    
    const [d, m, y] = date.split("/");
    const targetDate = `${y}-${m}-${d}`;
    
    for (const br of brs) {
      if (br.data === targetDate) {
        const cat = br.categoria.toLowerCase();
        if (cat.includes("amarelo")) counts.amarelo++;
        else if (cat.includes("erro")) counts.erro++;
        else if (cat.includes("hold")) counts.onhold++;
        else if (cat.includes("fleet")) counts.fleet++;
        else if (cat.includes("office")) counts.office++;
      }
    }
    return counts;
  } catch (e) {
    console.error("Error counting BRs:", e);
    return { amarelo: 0, erro: 0, onhold: 0, fleet: 0, office: 0 };
  }
}

// Merge BR data with backlog entries
function mergeWithBRData(entries) {
  const result = entries.map(entry => {
    const brCounts = countBRsByDateAndCategory(entry.date);
    const hasBRs = brCounts.amarelo + brCounts.erro + brCounts.onhold + brCounts.fleet + brCounts.office > 0;
    return {
      ...entry,
      amarelo: hasBRs ? brCounts.amarelo : entry.amarelo,
      erro: hasBRs ? brCounts.erro : entry.erro,
      onhold: hasBRs ? brCounts.onhold : entry.onhold,
      fleet: hasBRs ? brCounts.fleet : entry.fleet,
      office: hasBRs ? brCounts.office : entry.office,
      total: hasBRs ? (brCounts.amarelo + brCounts.erro + brCounts.onhold + brCounts.fleet + brCounts.office) : (entry.amarelo + entry.erro + entry.onhold + entry.fleet + entry.office),
    };
  });
  
  // Create new entries for BRs with dates not in existing entries
  try {
    const brRaw = localStorage.getItem(BR_STORAGE_KEY);
    if (brRaw) {
      const brs = JSON.parse(brRaw);
      const uniqueDates = new Set(brs.map(br => {
        const [y, m, d] = br.data.split("-");
        return `${d}/${m}/${y}`;
      }));
      
      for (const dateStr of uniqueDates) {
        if (!result.find(e => e.date === dateStr)) {
          const brCounts = countBRsByDateAndCategory(dateStr);
          result.push({
            date: dateStr,
            amarelo: brCounts.amarelo,
            erro: brCounts.erro,
            onhold: brCounts.onhold,
            fleet: brCounts.fleet,
            office: brCounts.office,
            total: brCounts.amarelo + brCounts.erro + brCounts.onhold + brCounts.fleet + brCounts.office,
          });
        }
      }
    }
  } catch (e) {
    console.error("Error merging BR data:", e);
  }
  
  return result;
}

// Get week key for a date
function getWeekKey(dateStr) {
  const [d, m, y] = dateStr.split("/").map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const mon = new Date(date);
  mon.setDate(date.getDate() + diffToMon);
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  
  const fmt = (dt) => `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
  return `${fmt(mon)} - ${fmt(sun)}`;
}

// Group entries by week
function groupByWeek(entries) {
  const weeks = {};
  
  for (const entry of entries) {
    const week = getWeekKey(entry.date);
    if (!weeks[week]) {
      weeks[week] = {
        semana: week,
        total: 0,
        amarelo: 0,
        erro: 0,
        onhold: 0,
        fleet: 0,
        office: 0,
        datas: [],
        diario: { amarelo: [], erro: [], onhold: [], fleet: [], office: [] },
      };
    }
    
    weeks[week].total += entry.total;
    weeks[week].amarelo += entry.amarelo;
    weeks[week].erro += entry.erro;
    weeks[week].onhold += entry.onhold;
    weeks[week].fleet += entry.fleet;
    weeks[week].office += entry.office;
    weeks[week].datas.push(entry.date);
    weeks[week].diario.amarelo.push(entry.amarelo);
    weeks[week].diario.erro.push(entry.erro);
    weeks[week].diario.onhold.push(entry.onhold);
    weeks[week].diario.fleet.push(entry.fleet);
    weeks[week].diario.office.push(entry.office);
  }
  
  return Object.values(weeks).sort((a, b) => {
    const dateA = new Date(a.datas[0].split("/").reverse().join("-"));
    const dateB = new Date(b.datas[0].split("/").reverse().join("-"));
    return dateB - dateA;
  });
}

// Load BRs
function loadBRs() {
  try {
    const raw = localStorage.getItem(BR_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Error loading BRs:", e);
    return [];
  }
}

// Save BRs
function saveBRs(brs) {
  localStorage.setItem(BR_STORAGE_KEY, JSON.stringify(brs));
}

// Check authentication
function isAuthenticated() {
  return localStorage.getItem(BR_AUTH_KEY) === "true";
}

// Set authentication
function setAuthenticated(value) {
  if (value) {
    localStorage.setItem(BR_AUTH_KEY, "true");
  } else {
    localStorage.removeItem(BR_AUTH_KEY);
  }
}

// ─── UI Helpers ────────────────────────────────────────────────────────────

// Format number with thousand separator
function formatNumber(num) {
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

// Get status badge
function getStatusBadge(total) {
  if (total > 11000) return { class: "badge-danger", text: "CRÍTICO" };
  if (total > 10000) return { class: "badge-warning", text: "ATENÇÃO" };
  return { class: "badge-success", text: "OK" };
}

// Get category color
function getCategoryColor(category) {
  const colors = {
    "amarelo": "#F5C518",
    "erro": "#EE4D2D",
    "onhold": "#0055AA",
    "fleet": "#26AA99",
    "office": "#64748B",
  };
  return colors[category.toLowerCase()] || "#8C8C8C";
}

// Toast notification
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `alert alert-${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  toast.style.position = "fixed";
  toast.style.bottom = "20px";
  toast.style.right = "20px";
  toast.style.zIndex = "9999";
  toast.style.minWidth = "300px";
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s ease";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Navigate to page
function navigateTo(page) {
  window.location.href = page;
}

// ─── Export for use in pages ────────────────────────────────────────────────

window.BacklogApp = {
  loadEntries,
  loadBRs,
  saveBRs,
  groupByWeek,
  countBRsByDateAndCategory,
  isAuthenticated,
  setAuthenticated,
  formatNumber,
  getStatusBadge,
  getCategoryColor,
  showToast,
  navigateTo,
};
