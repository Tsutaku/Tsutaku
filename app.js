const API_KEY_STORAGE = 'yt_lite_api_key';
const YT_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';

const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const resultsGrid = document.getElementById('results-grid');
const emptyState = document.getElementById('empty-state');
const loading = document.getElementById('loading');
const errorMsg = document.getElementById('error-msg');
const playerSection = document.getElementById('player-section');
const ytPlayer = document.getElementById('yt-player');
const playerTitle = document.getElementById('player-title');
const playerChannel = document.getElementById('player-channel');
const closePlayer = document.getElementById('close-player');
const apiKeyBanner = document.getElementById('api-key-banner');
const apiKeyInput = document.getElementById('api-key-input');
const apiKeySave = document.getElementById('api-key-save');

let apiKey = localStorage.getItem(API_KEY_STORAGE) || '';

function init() {
  if (apiKey) {
    apiKeyBanner.classList.add('hidden');
  }

  apiKeySave.addEventListener('click', saveApiKey);
  apiKeyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveApiKey();
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = searchInput.value.trim();
    if (query) search(query);
  });

  closePlayer.addEventListener('click', () => {
    playerSection.classList.add('hidden');
    ytPlayer.src = '';
  });
}

function saveApiKey() {
  const key = apiKeyInput.value.trim();
  if (!key) return;
  apiKey = key;
  localStorage.setItem(API_KEY_STORAGE, key);
  apiKeyBanner.classList.add('hidden');
}

async function search(query) {
  if (!apiKey) {
    showError('Veuillez enregistrer votre clé API YouTube pour rechercher des vidéos.');
    apiKeyBanner.classList.remove('hidden');
    return;
  }

  showLoading(true);
  hideError();
  emptyState.classList.add('hidden');
  resultsGrid.innerHTML = '';

  const url = new URL(YT_SEARCH_URL);
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('q', query);
  url.searchParams.set('type', 'video');
  url.searchParams.set('maxResults', '24');
  url.searchParams.set('key', apiKey);

  try {
    const res = await fetch(url.toString());
    const data = await res.json();

    if (!res.ok) {
      const msg = data?.error?.message || `Erreur ${res.status}`;
      throw new Error(msg);
    }

    const items = data.items || [];
    if (items.length === 0) {
      emptyState.classList.remove('hidden');
      emptyState.querySelector('p').textContent = 'Aucun résultat trouvé.';
    } else {
      renderResults(items);
    }
  } catch (err) {
    showError(`Erreur : ${err.message}`);
  } finally {
    showLoading(false);
  }
}

function renderResults(items) {
  resultsGrid.innerHTML = '';
  items.forEach((item) => {
    const videoId = item.id?.videoId;
    const snippet = item.snippet;
    if (!videoId || !snippet) return;

    const card = document.createElement('div');
    card.className = 'video-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', snippet.title);

    const thumb =
      snippet.thumbnails?.medium?.url ||
      snippet.thumbnails?.default?.url ||
      '';

    card.innerHTML = `
      <img src="${escapeHtml(thumb)}" alt="" loading="lazy" />
      <div class="card-info">
        <div class="card-title">${escapeHtml(snippet.title)}</div>
        <div class="card-channel">${escapeHtml(snippet.channelTitle)}</div>
      </div>
    `;

    card.addEventListener('click', () => playVideo(videoId, snippet.title, snippet.channelTitle));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        playVideo(videoId, snippet.title, snippet.channelTitle);
      }
    });

    resultsGrid.appendChild(card);
  });
}

function playVideo(videoId, title, channel) {
  ytPlayer.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
  playerTitle.textContent = title;
  playerChannel.textContent = channel;
  playerSection.classList.remove('hidden');
  playerSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function showLoading(visible) {
  loading.classList.toggle('hidden', !visible);
}

function showError(msg) {
  errorMsg.textContent = msg;
  errorMsg.classList.remove('hidden');
}

function hideError() {
  errorMsg.classList.add('hidden');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();
