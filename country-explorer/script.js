// ─── State ───────────────────────────────────────────────────────────────────
let allCountries = [];
let favourites = JSON.parse(localStorage.getItem('favCountries') || '[]');
let showingFavs = false;

// ─── DOM Refs ─────────────────────────────────────────────────────────────────
const grid         = document.getElementById('countryGrid');
const searchInput  = document.getElementById('searchInput');
const regionFilter = document.getElementById('regionFilter');
const sortSelect   = document.getElementById('sortSelect');
const loadingState = document.getElementById('loadingState');
const errorState   = document.getElementById('errorState');
const countBar     = document.getElementById('countBar');
const modalOverlay = document.getElementById('modalOverlay');
const modalContent = document.getElementById('modalContent');
const backBtn      = document.getElementById('backBtn');
const darkToggle   = document.getElementById('darkToggle');
const favFilter    = document.getElementById('favFilter');

// ─── Fetch ────────────────────────────────────────────────────────────────────
async function loadCountries() {
  loadingState.classList.remove('hidden');
  errorState.classList.add('hidden');
  grid.innerHTML = '';

  try {
    const res = await fetch(
      'https://restcountries.com/v3.1/all?fields=name,flags,capital,region,subregion,population,area,languages,currencies,cca3'
    );
    if (!res.ok) throw new Error('Network response was not ok');
    allCountries = await res.json();
    loadingState.classList.add('hidden');
    renderCards();
  } catch (err) {
    loadingState.classList.add('hidden');
    errorState.classList.remove('hidden');
    console.error('Fetch failed:', err);
  }
}

// ─── Render ───────────────────────────────────────────────────────────────────
function renderCards() {
  let list = [...allCountries];
  const query  = searchInput.value.trim().toLowerCase();
  const region = regionFilter.value;
  const sort   = sortSelect.value;

  // Filter by favourites tab
  if (showingFavs) {
    list = list.filter(c => favourites.includes(c.cca3));
  }

  // Search filter
  if (query) {
    list = list.filter(c =>
      c.name.common.toLowerCase().includes(query)
    );
  }

  // Region filter
  if (region !== 'all') {
    list = list.filter(c => c.region === region);
  }

  // Sort
  if (sort === 'nameAZ')   list.sort((a, b) => a.name.common.localeCompare(b.name.common));
  if (sort === 'nameZA')   list.sort((a, b) => b.name.common.localeCompare(a.name.common));
  if (sort === 'popHigh')  list.sort((a, b) => b.population - a.population);
  if (sort === 'popLow')   list.sort((a, b) => a.population - b.population);

  // Count
  countBar.textContent = `Showing ${list.length} of ${allCountries.length} countries`;

  // Render
  grid.innerHTML = '';
  if (list.length === 0) {
    grid.innerHTML = '<div class="no-results">No countries found.</div>';
    return;
  }

  list.forEach((country, i) => {
    const isFav  = favourites.includes(country.cca3);
    const card   = document.createElement('div');
    card.className = 'card';
    card.style.animationDelay = `${Math.min(i * 20, 400)}ms`;

    card.innerHTML = `
      <div class="fav-star" data-code="${country.cca3}" title="Favourite">
        ${isFav ? '⭐' : '☆'}
      </div>
      <img class="card-flag" src="${country.flags?.svg || country.flags?.png}" alt="Flag of ${country.name.common}" loading="lazy"/>
      <div class="card-body">
        <div class="card-name">${country.name.common}</div>
        <div class="card-info">
          🏙️ <span>${country.capital?.[0] || 'N/A'}</span><br/>
          🌍 <span>${country.region || 'N/A'}</span><br/>
          👥 <span>${country.population.toLocaleString()}</span>
        </div>
      </div>
    `;

    // Favourite toggle
    card.querySelector('.fav-star').addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFav(country.cca3);
    });

    // Open detail
    card.addEventListener('click', () => openModal(country));

    grid.appendChild(card);
  });
}

// ─── Favourites ───────────────────────────────────────────────────────────────
function toggleFav(code) {
  if (favourites.includes(code)) {
    favourites = favourites.filter(c => c !== code);
  } else {
    favourites.push(code);
  }
  localStorage.setItem('favCountries', JSON.stringify(favourites));
  renderCards();
}

favFilter.addEventListener('click', () => {
  showingFavs = !showingFavs;
  favFilter.classList.toggle('active', showingFavs);
  favFilter.textContent = showingFavs ? '⭐ All Countries' : '⭐ Favourites';
  renderCards();
});

// ─── Modal ────────────────────────────────────────────────────────────────────
function openModal(country) {
  const langs = country.languages
    ? Object.values(country.languages).join(', ')
    : 'N/A';

  const currencies = country.currencies
    ? Object.values(country.currencies).map(c => `${c.name} (${c.symbol || '—'})`).join(', ')
    : 'N/A';

  modalContent.innerHTML = `
    <img class="modal-flag" src="${country.flags?.svg || country.flags?.png}" alt="Flag of ${country.name.common}"/>
    <div class="modal-title">${country.name.common}</div>
    <div class="modal-official">${country.name.official}</div>
    <div class="modal-grid">
      <div class="modal-field"><label>Capital</label><span>${country.capital?.[0] || 'N/A'}</span></div>
      <div class="modal-field"><label>Region</label><span>${country.region || 'N/A'}</span></div>
      <div class="modal-field"><label>Subregion</label><span>${country.subregion || 'N/A'}</span></div>
      <div class="modal-field"><label>Population</label><span>${country.population.toLocaleString()}</span></div>
      <div class="modal-field"><label>Area (km²)</label><span>${country.area ? country.area.toLocaleString() : 'N/A'}</span></div>
      <div class="modal-field"><label>Languages</label><span>${langs}</span></div>
      <div class="modal-field" style="grid-column:1/-1"><label>Currencies</label><span>${currencies}</span></div>
    </div>
  `;

  modalOverlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

backBtn.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) closeModal();
});
function closeModal() {
  modalOverlay.classList.add('hidden');
  document.body.style.overflow = '';
}

// ─── Controls ─────────────────────────────────────────────────────────────────
searchInput.addEventListener('input', renderCards);
regionFilter.addEventListener('change', renderCards);
sortSelect.addEventListener('change', renderCards);

darkToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  darkToggle.textContent = document.body.classList.contains('dark') ? '☀️' : '🌙';
});

// ─── Init ─────────────────────────────────────────────────────────────────────
loadCountries();