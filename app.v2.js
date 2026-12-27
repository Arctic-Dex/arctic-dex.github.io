(function () {
  // ── Helpers ──

  function byId(id) {
    return document.getElementById(id);
  }

  function setStatus(message, type) {
    const el = byId('status');
    if (!el) return;
    el.textContent = message;
    el.className = 'small status' + (type ? ' ' + type : '');
  }

  function getParams() {
    return new URLSearchParams(window.location.search);
  }

  function normalizePlaceId(value) {
    const text = String(value || '').trim();
    return /^\d+$/.test(text) ? text : '';
  }

  function normalizeInstanceId(value) {
    return String(value || '').trim();
  }

  function firstOk(urls) {
    var i = 0;
    function attempt() {
      if (i >= urls.length) return Promise.reject(new Error('unavailable'));
      return fetch(urls[i]).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).catch(function () { i++; return attempt(); });
    }
    return attempt();
  }

  function normalizeLaunchData(value) {
    return String(value || '').trim();
  }

  function normalizePrivateCode(value) {
    const text = String(value || '').trim();
    const match = text.match(/[?&]code=([A-Za-z0-9]+)/i);
    if (match) return match[1];
    const privateLinkCode = normalizePrivateLinkCode(text);
    return privateLinkCode;
  }

  function normalizePrivateLinkCode(value) {
    const text = String(value || '').trim();
    const match = text.match(/[?&]privateServerLinkCode=([A-Za-z0-9]+)/i);
    return match ? match[1] : (/^[A-Za-z0-9]+$/.test(text) ? text : '');
  }

  function parseInviteLikeInput(value) {
    let text = String(value || '').trim();
    if (!text) return null;
    if (/^arcticjoiner:\/\//i.test(text)) {
      const rest = text.replace(/^arcticjoiner:\/\//i, '');
      text = (rest.indexOf('?') >= 0 || rest.indexOf('/') >= 0)
        ? 'roblox://' + rest
        : 'https://join.invalid/?' + rest;
    }
    if (!/^https?:\/\//i.test(text) && /^([a-z0-9-]+\.)*roblox\.com\//i.test(text)) {
      text = 'https://' + text;
    }
    try {
      const url = new URL(text);
      const params = url.searchParams;
      let placeId = normalizePlaceId(params.get('placeId'));
      if (!placeId) {
        const pathMatch = url.pathname.match(/\/games\/(\d+)/i);
        if (pathMatch) placeId = pathMatch[1];
      }
      return {
        placeId: placeId,
        instanceId: normalizeInstanceId(params.get('gameInstanceId') || params.get('jobId')),
        launchData: normalizeLaunchData(params.get('launchData')),
        isShareLink: /^\/share(-links)?\b/i.test(url.pathname) || url.pathname.indexOf('share_links') >= 0,
        privateCode: normalizePrivateCode(params.get('privateCode') || params.get('linkCode') || params.get('privateServerCode') || params.get('privateServerLink') || params.get('code') || params.get('privateServerLinkCode'))
      };
    } catch (_) {
      return null;
    }
  }

  function buildDeepLink(placeId, instanceId) {
    return 'roblox://experiences/start?placeId=' + encodeURIComponent(placeId) + '&gameInstanceId=' + encodeURIComponent(instanceId);
  }

  function buildPlaceLink(placeId) {
    return 'roblox://experiences/start?placeId=' + encodeURIComponent(placeId);
  }

  function buildLaunchDataLink(placeId, launchData, instanceId) {
    let link = 'roblox://experiences/start?placeId=' + encodeURIComponent(placeId);
    if (instanceId) {
      link += '&gameInstanceId=' + encodeURIComponent(instanceId);
    }
    if (launchData) {
      link += '&launchData=' + encodeURIComponent(launchData);
    }
    return link;
  }

  function buildLaunchDataWebLink(placeId, launchData, instanceId) {
    let link = 'https://www.roblox.com/games/start?placeId=' + encodeURIComponent(placeId);
    if (instanceId) {
      link += '&gameInstanceId=' + encodeURIComponent(instanceId);
    }
    if (launchData) {
      link += '&launchData=' + encodeURIComponent(launchData);
    }
    return link;
  }

  function buildPrivateLink(placeId, privateCode) {
    if (!privateCode) return '';
    return placeId
      ? 'roblox://experiences/start?placeId=' + encodeURIComponent(placeId) + '&linkCode=' + encodeURIComponent(privateCode)
      : 'roblox://navigation/share_links?code=' + encodeURIComponent(privateCode) + '&type=Server';
  }

  function buildWebLink(placeId, instanceId) {
    return 'https://www.roblox.com/games/' + encodeURIComponent(placeId) + '/?gameInstanceId=' + encodeURIComponent(instanceId);
  }

  function buildPlaceWebLink(placeId) {
    return 'https://www.roblox.com/games/' + encodeURIComponent(placeId) + '/';
  }

  function buildPrivateWebLink(privateCode) {
    return 'https://www.roblox.com/share?code=' + encodeURIComponent(privateCode) + '&type=Server';
  }

  function buildGamePrivateWebLink(placeId, privateCode) {
    return 'https://www.roblox.com/games/' + encodeURIComponent(placeId) + '/?privateServerLinkCode=' + encodeURIComponent(privateCode);
  }

  function buildShareLinkDeepLink(privateCode) {
    return 'roblox://navigation/share_links?code=' + encodeURIComponent(privateCode) + '&type=Server';
  }

  function copyText(text, message) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(function () {
      setStatus(message || 'Copied.', 'ok');
    }).catch(function () {
      setStatus('Copy failed.', 'error');
    });
  }

  function escapeHtml(text) {
    const d = document.createElement('div');
    d.textContent = text;
    return d.innerHTML;
  }

  // ── GitHub OAuth (Device Flow — no tokens to copy-paste) ──

  const GITHUB_OWNER = 'Arctic-Dex';
  const GITHUB_REPO = 'arctic-dex.github.io';
  // Set this to your GitHub OAuth App Client ID (one-time setup, public value).
  // Create it at: https://github.com/settings/developers
  const GITHUB_CLIENT_ID = 'Ov23li4WAgic8znYNYA3';

  const GITHUB_API = 'https://api.github.com';
  const DEVICE_CODE_URL = 'https://github.com/login/device/code';
  const TOKEN_URL = 'https://github.com/login/oauth/access_token';

  const TOKEN_KEY = 'arctic-github-token';
  const USER_KEY = 'arctic-github-user';

  function loadGitHubToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
  }
  function saveGitHubToken(token) {
    try { localStorage.setItem(TOKEN_KEY, token); } catch (_) {}
  }
  function clearGitHubToken() {
    try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); } catch (_) {}
  }
  function loadGitHubUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch (_) { return null; }
  }
  function saveGitHubUser(user) {
    try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (_) {}
  }

  async function startGitHubDeviceFlow() {
    if (!GITHUB_CLIENT_ID) {
      setStatus('GitHub OAuth is not configured. Add your OAuth App Client ID to app.v2.js (GITHUB_CLIENT_ID).', 'error');
      return null;
    }
    const response = await fetch(DEVICE_CODE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        scope: 'public_repo'
      })
    });
    if (!response.ok) throw new Error('Could not start GitHub login (' + response.status + ')');
    const data = await response.json();
    if (data.error) throw new Error(data.error_description || data.error);
    return data;
  }

  async function pollGitHubToken(deviceCode, interval) {
    return new Promise(function (resolve, reject) {
      let stopped = false;
      function attempt() {
        if (stopped) return;
        fetch(TOKEN_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            client_id: GITHUB_CLIENT_ID,
            device_code: deviceCode,
            grant_type: 'urn:ietf:params:oauth:grant-type:device_code'
          })
        }).then(function (r) { return r.json(); }).then(function (data) {
          if (data.error) {
            if (data.error === 'authorization_pending') {
              setTimeout(attempt, interval * 1000);
              return;
            }
            if (data.error === 'slow_down') {
              setTimeout(attempt, (interval + 5) * 1000);
              return;
            }
            reject(new Error(data.error_description || data.error));
            return;
          }
          if (data.access_token) {
            resolve(data.access_token);
          } else {
            reject(new Error('No token received from GitHub.'));
          }
        }).catch(function (err) {
          if (!stopped) reject(err);
        });
      }
      attempt();
      return function () { stopped = true; };
    });
  }

  async function githubLogin() {
    try {
      setStatus('Starting GitHub login...', 'ok');
      const flow = await startGitHubDeviceFlow();
      if (!flow) return false;

      const verifyUrl = flow.verification_uri || 'https://github.com/login/device';
      const userCode = flow.user_code;
      const expiresIn = flow.expires_in || 900;
      const interval = flow.interval || 5;

      const modal = byId('github-login-modal');
      const codeEl = byId('github-user-code');
      const urlEl = byId('github-verify-url');
      if (modal) {
        if (codeEl) codeEl.textContent = userCode;
        if (urlEl) urlEl.textContent = verifyUrl;
        modal.classList.remove('hidden');
      } else {
        setStatus('Open this URL and enter the code: ' + verifyUrl + ' / code: ' + userCode, 'ok');
      }

      const token = await pollGitHubToken(flow.device_code, interval);

      if (modal) modal.classList.add('hidden');

      saveGitHubToken(token);
      // Fetch user profile
      const me = await githubApi('/user', 'GET', null, token);
      const user = {
        login: me.login || me.name || 'user',
        id: me.id,
        avatar: me.avatar_url || '',
        name: me.name || me.login
      };
      saveGitHubUser(user);
      renderGitHubAuthUI();
      setStatus('Logged in as ' + escapeHtml(user.login) + '.', 'ok');
      return true;
    } catch (err) {
      setStatus('GitHub login failed: ' + (err && err.message ? err.message : err), 'error');
      return false;
    }
  }

  function githubLogout() {
    clearGitHubToken();
    renderGitHubAuthUI();
    setStatus('Logged out of GitHub.', 'ok');
  }

  function renderGitHubAuthUI() {
    const token = loadGitHubToken();
    const user = loadGitHubUser();
    const loginBtn = byId('github-login');
    const logoutBtn = byId('github-logout');
    const userPanel = byId('github-user-panel');
    const userName = byId('github-user-name');
    const userAvatar = byId('github-user-avatar');

    if (loginBtn) loginBtn.classList.toggle('hidden', !!token);
    if (logoutBtn) logoutBtn.classList.toggle('hidden', !token);
    if (userPanel) userPanel.classList.toggle('hidden', !token);
    if (user && userName) userName.textContent = user.login;
    if (user && userAvatar && user.avatar) userAvatar.src = user.avatar;

    const submitBtn = byId('community-submit');
    if (submitBtn) submitBtn.disabled = !token;
  }

  function githubApi(path, method, body, token) {
    const headers = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ArcticJoiner'
    };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
      headers['Content-Type'] = 'application/json';
    }
    const opts = { method: method, headers: headers };
    if (body && (method === 'POST' || method === 'PATCH' || method === 'PUT')) {
      opts.body = JSON.stringify(body);
    }
    return fetch(GITHUB_API + path, opts).then(function (r) {
      if (r.status === 401 || r.status === 403) {
        clearGitHubToken();
        renderGitHubAuthUI();
        throw new Error('GitHub auth expired or denied - please log in again.');
      }
      if (!r.ok) throw new Error('GitHub API said ' + r.status);
      return r.json();
    });
  }

  // ── Servers via GitHub Issues ──

  const SERVER_LABEL = 'arctic-server'; // label on every server issue
  const TYPE_PERSONAL = 'type-personal';
  const TYPE_COMMUNITY = 'type-community';

  function parseServerIssue(issue) {
    const body = issue.body || '';
    const labels = (issue.labels || []).map(function (l) { return l.name; });
    const type = labels.indexOf(TYPE_PERSONAL) >= 0 ? 'personal' : (labels.indexOf(TYPE_COMMUNITY) >= 0 ? 'community' : 'community');
    const owner = issue.user ? issue.user.login : 'unknown';
    const fields = {};
    body.split(/\r?\n/).forEach(function (line) {
      const m = line.match(/^\*\*(.*?):\*\*\s*(.*)$/);
      if (m) fields[m[1].toLowerCase()] = m[2].trim();
    });
    return {
      id: issue.id,
      number: issue.number,
      title: issue.title || 'Untitled Server',
      type: type,
      owner: owner,
      category: fields.category || 'none',
      shareCode: fields['share code'] || '',
      shareLink: fields['share link'] || '',
      note: fields.note || '',
      htmlUrl: issue.html_url,
      createdAt: issue.created_at,
      state: issue.state
    };
  }

  async function loadServersFromGitHub() {
    // Read all open server issues (no auth needed for public repo)
    const url = GITHUB_API + '/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO +
      '/issues?state=open&labels=' + encodeURIComponent(SERVER_LABEL) + '&per_page=100&sort=created&direction=desc';
    const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'ArcticJoiner' } });
    if (!response.ok) throw new Error('Could not load servers from GitHub (' + response.status + ')');
    const issues = await response.json();
    return issues.map(parseServerIssue).filter(function (s) { return s.shareCode; });
  }

  async function submitServerToGitHub(entry, token) {
    const body =
      '**Type:** ' + entry.type + '\n' +
      '**Owner:** ' + entry.owner + '\n' +
      '**Category:** ' + entry.category + '\n' +
      '**Share code:** ' + entry.shareCode + '\n' +
      '**Share link:** ' + entry.shareLink + '\n' +
      '**Note:** ' + (entry.note || '(none)') + '\n';

    const issue = {
      title: entry.gameName,
      body: body,
      labels: [SERVER_LABEL, 'type-' + entry.type]
    };

    return githubApi('/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO + '/issues', 'POST', issue, token);
  }

  async function deleteServerFromGitHub(issueNumber, token) {
    return githubApi('/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO + '/issues/' + issueNumber, 'PATCH', { state: 'closed' }, token);
  }

  // ── Discord webhook ──

  const WEBHOOK_KEY = 'arctic-discord-webhook';

  function loadDiscordWebhook() {
    try { return localStorage.getItem(WEBHOOK_KEY) || ''; } catch (_) { return ''; }
  }
  function saveDiscordWebhook(url) {
    try { localStorage.setItem(WEBHOOK_KEY, url); } catch (_) {}
  }
  function clearDiscordWebhook() {
    try { localStorage.removeItem(WEBHOOK_KEY); } catch (_) {}
  }

  async function sendDiscordWebhook(webhookUrl, payload) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (_) {}
  }

  function getCategoryLabel(category) {
    const labels = {
      'none': 'None',
      'grinding': 'Grinding',
      'adventure': 'Adventure',
      'action': 'Action',
      'anime': 'Anime',
      'building': 'Building',
      'fighting': 'Fighting',
      'horror': 'Horror',
      'obby': 'Obby',
      'roleplay': 'Roleplay',
      'sandbox': 'Sandbox',
      'shooter': 'Shooter',
      'social': 'Social / Party',
      'sports': 'Sports',
      'simulator': 'Simulator',
      'strategy': 'Strategy',
      'survival': 'Survival',
      'others': 'Others'
    };
    return labels[category] || category;
  }

  // ── Existing pages (unchanged) ──

  function initInvitePage() {
    const placeId = getParams().get('placeId');
    const instanceId = getParams().get('gameInstanceId');
    const launchData = getParams().get('launchData');
    const privateCode = normalizePrivateCode(getParams().get('privateCode') || getParams().get('linkCode'));
    const placeLabel = byId('place-label');
    const description = byId('invite-description');
    const openWeb = byId('open-web');
    const openRoblox = byId('open-app');
    const openArctic = byId('open-arctic');
    const placeValue = byId('place-id');
    const jobValue = byId('job-id');
    const autoJoinCheckbox = byId('auto-join-toggle');
    const deepLink = privateCode
      ? buildPrivateLink(placeId || '', privateCode)
      : buildLaunchDataLink(placeId || '', launchData || '', instanceId || '');
    const webLink = privateCode
      ? (placeId ? buildGamePrivateWebLink(placeId, privateCode) : buildPrivateWebLink(privateCode))
      : buildLaunchDataWebLink(placeId || '', launchData || '', instanceId || '');

    if (placeValue) placeValue.textContent = placeId || 'Not provided';
    if (jobValue) jobValue.textContent = instanceId || 'Not provided';
    if (placeId) {
      firstOk(['https://apis.roproxy.com/universes/v1/places/' + placeId + '/universe',
          'https://api.allorigins.win/raw?url=' + encodeURIComponent('https://apis.roblox.com/universes/v1/places/' + placeId + '/universe')])
        .then(function (u) { return u; })
        .then(function (u) {
          if (!u || !u.universeId) return null;
          return firstOk(['https://games.roproxy.com/v1/games?universeIds=' + u.universeId,
              'https://api.allorigins.win/raw?url=' + encodeURIComponent('https://games.roblox.com/v1/games?universeIds=' + u.universeId)]);
        })
        .then(function (root) {
          var game = root && root.data && root.data[0];
          if (!game) return;
          if (placeLabel) placeLabel.textContent = game.name || 'Place ID';
          if (description) {
            description.textContent = 'Joining ' + (game.name || 'this place') +
              '. Tap the button below to open Roblox for this place' +
              (launchData || instanceId ? ' with its exact details' : '') +
              '. If Roblox does not launch, use the fallback web button.';
          }
        })
        .catch(function () {});
    }
    if (openWeb) openWeb.href = webLink;
    if (description) {
      description.textContent = privateCode
        ? 'Tap the button below to open Roblox for this private server. If Roblox does not launch, use the fallback web button.'
        : launchData
          ? 'Tap the button below to open Roblox for this place with its launch data. If Roblox does not launch, use the fallback web button.'
          : instanceId
            ? 'Tap the button below to open the Roblox app for this exact server. If Roblox does not launch, use the fallback web button.'
            : 'Tap the button below to open this place in Roblox.';
    }
    if (openRoblox) openRoblox.addEventListener('click', function () {
      window.location.href = deepLink || buildPlaceLink(placeId || '');
    });
    if (openArctic) openArctic.addEventListener('click', function () {
      if (deepLink) window.location.href = deepLink.replace(/^roblox:\/\//i, 'arcticjoiner://');
    });
    if (autoJoinCheckbox) {
      autoJoinCheckbox.checked = loadAutoJoinPref();
      autoJoinCheckbox.addEventListener('change', function () {
        saveAutoJoinPref(autoJoinCheckbox.checked);
      });
      if (autoJoinCheckbox.checked && deepLink) window.location.href = deepLink;
    }
  }

  function initMenuPage() {
    const linkInput = byId('inviteLink');
    const placeInput = byId('placeId');
    const instanceInput = byId('gameInstanceId');
    const launchDataInput = byId('launchData');
    const privateInput = byId('privateCode');
    const privateGameLinkInput = byId('privateGameLink');
    const launchButton = byId('launch-invite');
    const copyLinkButton = byId('copy-link');
    const copyRobloxButton = byId('copy-roblox-link');
    const viewGameButton = byId('view-game');
    const advancedToggle = byId('advanced-toggle');
    const advancedPanel = byId('advanced-panel');
    const generatedLink = byId('generated-link');
    const publicRadio = document.querySelector('input[name="joinType"][value="public"]');
    const privateRadio = document.querySelector('input[name="joinType"][value="private"]');
    const publicFields = byId('public-fields');
    const privateFields = byId('private-fields');
    const autoJoinCheckbox = byId('auto-join-toggle');

    function isPrivateMode() {
      return Boolean(privateRadio && privateRadio.checked);
    }

    function toggleMode() {
      const isPrivate = isPrivateMode();
      if (publicFields) publicFields.style.display = isPrivate ? 'none' : 'block';
      if (privateFields) privateFields.style.display = isPrivate ? 'block' : 'none';
      if (launchButton) {
        launchButton.textContent = isPrivate ? 'Join Private Server' : 'Join Server';
      }
    }

    function getJoinData() {
      if (isPrivateMode()) {
        const rawCode = privateInput && privateInput.value;
        const privateGameLink = privateGameLinkInput && privateGameLinkInput.value;
        const parsedLink = privateGameLink ? parseInviteLikeInput(privateGameLink) : null;
        const parsedCode = rawCode ? parseInviteLikeInput(rawCode) : null;
        const privateCode = normalizePrivateCode(rawCode) || (parsedLink && parsedLink.privateCode) ||
          (parsedCode && parsedCode.privateCode);
        const parsedPrivateLink = parsedLink || parsedCode;
        const placeId = parsedPrivateLink && parsedPrivateLink.isShareLink
          ? ''
          : normalizePlaceId(placeInput && placeInput.value) ||
            (parsedLink && parsedLink.placeId) || (parsedCode && parsedCode.placeId) || '';
        if (!privateCode) return null;
        return { placeId: placeId, privateCode: privateCode };
      }

      const placeId = normalizePlaceId(placeInput && placeInput.value);
      if (!placeId) return null;
      return {
        placeId: placeId,
        instanceId: normalizeInstanceId(instanceInput && instanceInput.value),
        launchData: normalizeLaunchData(launchDataInput && launchDataInput.value)
      };
    }

    function makeDeepLink(data) {
      if (!data) return '';
      return data.privateCode
        ? buildPrivateLink(data.placeId, data.privateCode)
        : buildLaunchDataLink(data.placeId, data.launchData, data.instanceId);
    }

    function makeWebLink(data) {
      if (!data) return '';
      if (data.privateCode) {
        return data.placeId
          ? buildGamePrivateWebLink(data.placeId, data.privateCode)
          : buildPrivateWebLink(data.privateCode);
      }
      return buildLaunchDataWebLink(data.placeId, data.launchData, data.instanceId);
    }

    function makeInvitePageLink(data) {
      if (!data) return '';
      const url = new URL('../invite/', window.location.href);
      if (data.placeId) url.searchParams.set('placeId', data.placeId);
      if (data.privateCode) url.searchParams.set('privateCode', data.privateCode);
      if (data.instanceId) url.searchParams.set('gameInstanceId', data.instanceId);
      if (data.launchData) url.searchParams.set('launchData', data.launchData);
      return url.toString();
    }

    function updateGeneratedLink() {
      const link = makeInvitePageLink(getJoinData());
      if (generatedLink) generatedLink.textContent = link || 'Paste a link above — everything else is automatic.';
    }

    if (linkInput) {
      linkInput.addEventListener('input', function () {
        const raw = linkInput.value;
        if (!raw) return;
        const parsed = parseInviteLikeInput(raw);
        if (!parsed) return;
        if (parsed.privateCode) {
          if (privateRadio) privateRadio.checked = true;
          if (privateInput) privateInput.value = parsed.privateCode;
          if (privateGameLinkInput) privateGameLinkInput.value = raw;
          if (placeInput) placeInput.value = parsed.isShareLink ? '' : (parsed.placeId || '');
          if (instanceInput) instanceInput.value = '';
          if (launchDataInput) launchDataInput.value = '';
        } else {
          if (publicRadio) publicRadio.checked = true;
          if (privateInput) privateInput.value = '';
          if (privateGameLinkInput) privateGameLinkInput.value = '';
          if (placeInput) placeInput.value = parsed.placeId;
          if (instanceInput) instanceInput.value = parsed.instanceId;
          if (launchDataInput) launchDataInput.value = parsed.launchData;
        }
        toggleMode();
        updateGeneratedLink();
      });
    }

    [placeInput, instanceInput, launchDataInput, privateInput, privateGameLinkInput].forEach(function (input) {
      if (input) input.addEventListener('input', updateGeneratedLink);
    });
    if (publicRadio) publicRadio.addEventListener('change', function () { toggleMode(); updateGeneratedLink(); });
    if (privateRadio) privateRadio.addEventListener('change', function () { toggleMode(); updateGeneratedLink(); });
    if (advancedToggle && advancedPanel) {
      advancedToggle.addEventListener('click', function () {
        const isHidden = advancedPanel.classList.toggle('hidden');
        advancedToggle.textContent = isHidden ? 'Advanced' : 'Hide Advanced';
      });
    }
    toggleMode();

    if (launchButton) launchButton.addEventListener('click', function () {
      const data = getJoinData();
      const url = makeInvitePageLink(data);
      if (!url) {
        setStatus('Enter a valid place ID or Roblox join link first.', 'error');
        return;
      }
      window.location.href = autoJoinCheckbox && autoJoinCheckbox.checked
        ? makeDeepLink(data)
        : url;
    });

    if (viewGameButton) viewGameButton.addEventListener('click', function () {
      const data = getJoinData();
      if (!data) {
        setStatus('Enter a valid place ID or Roblox join link first.', 'error');
        return;
      }
      window.open(makeWebLink(data), '_blank', 'noopener');
    });

    if (copyLinkButton) copyLinkButton.addEventListener('click', function () {
      const url = makeInvitePageLink(getJoinData());
      if (url) copyText(url, 'Join link copied.');
      else setStatus('Enter a valid place ID or Roblox join link first.', 'error');
    });

    if (copyRobloxButton) copyRobloxButton.addEventListener('click', function () {
      const deepLink = makeDeepLink(getJoinData());
      if (deepLink) copyText(deepLink, 'roblox:// deep link copied.');
      else setStatus('Enter a valid place ID or Roblox join link first.', 'error');
    });

    if (autoJoinCheckbox) {
      autoJoinCheckbox.checked = loadAutoJoinPref();
      autoJoinCheckbox.addEventListener('change', function () {
        saveAutoJoinPref(autoJoinCheckbox.checked);
        setStatus(autoJoinCheckbox.checked
          ? 'Auto-Join is ON: pressing Join Server opens Roblox instantly.'
          : 'Auto-Join is OFF: Join Server shows the App/Browser choice page.');
      });
    }

    updateGeneratedLink();
  }

  function initServersPage() {
    // Servers page has its own inline script.
  }

  function initSniperPage() {
    // Sniper page has its own inline script.
  }

  function initChangelogsPage() {
    // Changelogs are static.
  }

  function loadAutoJoinPref() {
    try { return localStorage.getItem('arctic-auto-join') === '1'; } catch (_) { return false; }
  }
  function saveAutoJoinPref(enabled) {
    try { localStorage.setItem('arctic-auto-join', enabled ? '1' : '0'); } catch (_) {}
  }

  // ── Private Servers page (GitHub-backed) ──

  function initPrivateServersPage() {
    const grid = byId('ps-grid');
    const searchInput = byId('ps-search');
    const categorySelect = byId('ps-category');
    const sortSelect = byId('ps-sort');
    const emptyState = byId('ps-empty');
    const toggleCommunityForm = byId('toggle-community-form');
    const communityFormPanel = byId('community-form-panel');

    const githubLoginBtn = byId('github-login');
    const githubLogoutBtn = byId('github-logout');
    const githubUserPanel = byId('github-user-panel');
    const githubUserName = byId('github-user-name');
    const githubUserAvatar = byId('github-user-avatar');

    const communityName = byId('community-game-name');
    const communityCategory = byId('community-category');
    const communityLink = byId('community-private-link');
    const communityNote = byId('community-note');
    const communityType = byId('community-type');
    const communityPreview = byId('community-preview');
    const communityStatus = byId('community-status');
    const communitySubmit = byId('community-submit');
    const communityClear = byId('community-clear');

    const discordWebhookBox = byId('discord-webhook-url');
    const discordWebhookSave = byId('discord-webhook-save');
    const discordWebhookClear = byId('discord-webhook-clear');

    const tabMy = byId('tab-my');
    const tabCommunity = byId('tab-community');
    const panelMy = byId('panel-my');
    const panelCommunity = byId('panel-community');
    const myServersGrid = byId('my-servers-grid');
    const communityServersGrid = byId('community-servers-grid');
    const myEmpty = byId('my-empty');
    const communityEmpty = byId('community-empty');

    let allServers = [];
    let view = 'community'; // 'my' or 'community'

    // ── Auth UI ──
    renderGitHubAuthUI();

    if (githubLoginBtn) {
      githubLoginBtn.addEventListener('click', function (e) {
        e.preventDefault();
        githubLogin();
      });
    }
    if (githubLogoutBtn) {
      githubLogoutBtn.addEventListener('click', function () {
        githubLogout();
      });
    }

    // ── Discord webhook ──
    if (discordWebhookBox) discordWebhookBox.value = loadDiscordWebhook();
    if (discordWebhookSave) {
      discordWebhookSave.addEventListener('click', function () {
        const url = String(discordWebhookBox && discordWebhookBox.value || '').trim();
        saveDiscordWebhook(url);
        setStatus(url ? 'Discord webhook saved.' : 'Discord webhook cleared.', 'ok');
      });
    }
    if (discordWebhookClear) {
      discordWebhookClear.addEventListener('click', function () {
        if (discordWebhookBox) discordWebhookBox.value = '';
        clearDiscordWebhook();
        setStatus('Discord webhook cleared.', 'ok');
      });
    }

    // ── Tabs ──
    function showTab(tab) {
      view = tab;
      if (tabMy) tabMy.classList.toggle('active', tab === 'my');
      if (tabCommunity) tabCommunity.classList.toggle('active', tab === 'community');
      if (panelMy) panelMy.classList.toggle('hidden', tab !== 'my');
      if (panelCommunity) panelCommunity.classList.toggle('hidden', tab !== 'community');
      renderServers();
    }
    if (tabMy) tabMy.addEventListener('click', function () { showTab('my'); });
    if (tabCommunity) tabCommunity.addEventListener('click', function () { showTab('community'); });

    // ── Filters ──
    function applyFilters(servers) {
      const q = String(searchInput && searchInput.value || '').toLowerCase();
      const category = String(categorySelect && categorySelect.value || 'all');
      let items = servers.slice();
      if (q) {
        items = items.filter(function (s) {
          const haystack = ((s.title || '') + ' ' + (s.category || '') + ' ' + (s.owner || '')).toLowerCase();
          return haystack.indexOf(q) >= 0;
        });
      }
      if (category && category !== 'all') {
        items = items.filter(function (s) { return s.category === category; });
      }
      items.sort(function (a, b) {
        const na = (a.title || '').toLowerCase();
        const nb = (b.title || '').toLowerCase();
        return na < nb ? -1 : na > nb ? 1 : 0;
      });
      return items;
    }

    searchInput && searchInput.addEventListener('input', renderServers);
    categorySelect && categorySelect.addEventListener('change', renderServers);

    // ── Copy / Join handlers ──
    function attachServerButtons(container) {
      container.querySelectorAll('[data-share-code]').forEach(function (button) {
        button.addEventListener('click', function () {
          const code = button.getAttribute('data-share-code') || '';
          if (!code) return;
          window.location.href = buildShareLinkDeepLink(code);
        });
      });
      container.querySelectorAll('[data-copy-static]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.stopPropagation();
          const code = button.getAttribute('data-copy-static') || '';
          if (!code) return;
          window.location.href = buildShareLinkDeepLink(code);
          copyText('roblox://navigation/share_links?code=' + encodeURIComponent(code) + '&type=Server', 'Join link copied.');
        });
      });
      container.querySelectorAll('[data-delete-server]').forEach(function (button) {
        button.addEventListener('click', function (e) {
          e.stopPropagation();
          e.preventDefault();
          const number = Number(button.getAttribute('data-delete-server'));
          if (!confirm('Delete this server?')) return;
          const token = loadGitHubToken();
          if (!token) {
            setStatus('Log in with GitHub to delete servers.', 'error');
            return;
          }
          const serverEntry = allServers.find(function (s) { return s.number === number; });
          deleteServerFromGitHub(number, token).then(function () {
            setStatus('Server deleted.', 'ok');
            loadAndRender();

            const webhookUrl = loadDiscordWebhook();
            if (webhookUrl && serverEntry) {
              const payload = {
                content: '🗑️ **Arctic Joiner server removed**',
                embeds: [{
                  title: serverEntry.title || 'Untitled Server',
                  fields: [
                    { name: 'Type', value: serverEntry.type, inline: true },
                    { name: 'Category', value: serverEntry.category, inline: true },
                    { name: 'Removed by', value: (loadGitHubUser() && loadGitHubUser().login) || 'unknown', inline: true }
                  ]
                }]
              };
              sendDiscordWebhook(webhookUrl, payload);
            }
          }).catch(function (err) {
            setStatus('Delete failed: ' + (err && err.message ? err.message : err), 'error');
          });
        });
      });
    }

    function renderServerCard(container, server) {
      const card = document.createElement('article');
      card.className = 'game-card';
      card.setAttribute('data-name', server.title);
      card.setAttribute('data-category', server.category || 'none');
      card.setAttribute('data-search', (server.title || '') + ' ' + (server.category || '') + ' ' + (server.owner || ''));
      const isOwner = loadGitHubUser() && loadGitHubUser().login === server.owner;
      const token = loadGitHubToken();
      const canDelete = token && (isOwner);
      const deleteHtml = canDelete
        ? '<button class="button secondary" data-delete-server="' + server.number + '" title="Delete">🗑️</button>'
        : '';
      card.innerHTML =
        '<div class="game-thumb">🔒</div>' +
        '<h2>' + escapeHtml(server.title) + '</h2>' +
        '<div class="game-meta"><span class="pill">' + escapeHtml(getCategoryLabel(server.category || 'none')) + '</span>' +
        '<span class="pill small">' + escapeHtml(server.type) + '</span>' +
        '<span class="pill small">by ' + escapeHtml(server.owner) + '</span></div>' +
        (server.note ? '<p>' + escapeHtml(server.note) + '</p>' : '<p>Shared by ' + escapeHtml(server.owner) + '.</p>') +
        '<div class="game-actions">' +
        '<button class="button" data-share-code="' + escapeHtml(server.shareCode || '') + '">Join in Roblox</button>' +
        '<button class="button secondary" data-copy-static="' + escapeHtml(server.shareCode || '') + '">Copy Join Link</button>' +
        deleteHtml +
        '</div>';
      container.appendChild(card);
    }

    function renderServers() {
      const myGrid = myServersGrid;
      const communityGrid = communityServersGrid;
      if (myGrid) myGrid.textContent = '';
      if (communityGrid) communityGrid.textContent = '';

      let items = allServers;
      if (view === 'my') {
        const user = loadGitHubUser();
        items = items.filter(function (s) { return user && s.owner === user.login; });
      }
      items = applyFilters(items);

      const targetGrid = view === 'my' ? myGrid : communityGrid;
      const emptyEl = view === 'my' ? myEmpty : communityEmpty;

      if (items.length === 0) {
        if (targetGrid) targetGrid.classList.add('hidden');
        if (emptyEl) emptyEl.classList.remove('hidden');
      } else {
        if (targetGrid) targetGrid.classList.remove('hidden');
        if (emptyEl) emptyEl.classList.add('hidden');
        items.forEach(function (server) { renderServerCard(targetGrid, server); });
        attachServerButtons(targetGrid);
      }
    }

    function loadAndRender() {
      if (emptyState) emptyState.classList.remove('hidden');
      setStatus('Loading servers...', 'ok');
      loadServersFromGitHub().then(function (servers) {
        allServers = servers;
        renderServers();
        setStatus(servers.length + ' server' + (servers.length !== 1 ? 's' : '') + ' loaded.', 'ok');
      }).catch(function (err) {
        setStatus('Failed to load servers: ' + (err && err.message ? err.message : err), 'error');
        if (emptyState) emptyState.classList.remove('hidden');
      });
    }

    // ── Community form ──
    if (toggleCommunityForm && communityFormPanel) {
      toggleCommunityForm.addEventListener('click', function () {
        const hidden = communityFormPanel.classList.toggle('hidden');
        toggleCommunityForm.textContent = hidden ? 'Open Post Menu' : 'Close Post Menu';
      });
    }

    if (communityClear) {
      communityClear.addEventListener('click', function () {
        if (communityName) communityName.value = '';
        if (communityCategory) communityCategory.value = 'none';
        if (communityLink) communityLink.value = '';
        if (communityNote) communityNote.value = '';
        if (communityType) communityType.value = 'community';
        if (communityPreview) communityPreview.textContent = 'Enter a valid Roblox private server share link to prepare your shared server.';
        if (communityStatus) communityStatus.textContent = '';
      });
    }

    function getCommunitySubmission() {
      const gameName = String(communityName && communityName.value || '').trim();
      const category = String(communityCategory && communityCategory.value || 'none').trim();
      const type = String(communityType && communityType.value || 'community').trim();
      const shareLink = String(communityLink && communityLink.value || '').trim();
      const note = String(communityNote && communityNote.value || '').trim();
      const shareCode = normalizePrivateCode(shareLink);
      const isShareUrl = /^https:\/\/(www\.)?roblox\.com\/share\?/i.test(shareLink);
      const hasServerType = /[?&]type=Server(?:&|$)/i.test(shareLink);
      const user = loadGitHubUser();
      const owner = user ? user.login : 'anonymous';
      const valid = !!gameName && /[?&]code=[A-Za-z0-9]+/i.test(shareLink) && isShareUrl && hasServerType;
      return {
        gameName: gameName,
        category: category,
        type: type,
        shareLink: shareLink,
        shareCode: shareCode,
        note: note,
        owner: owner,
        valid: valid
      };
    }

    function renderCommunityPreview() {
      const submission = getCommunitySubmission();
      if (!communityPreview) return submission;
      if (!submission.shareLink) {
        communityPreview.textContent = 'Enter a valid Roblox private server share link to prepare your shared server.';
        if (communitySubmit) communitySubmit.disabled = true;
        setCommunityStatus('Ready to share a server.', 'ok');
        return submission;
      }
      if (!submission.valid) {
        communityPreview.textContent = 'Paste a valid Roblox private server share link (must contain ?code= and type=Server).';
        if (communitySubmit) communitySubmit.disabled = true;
        setCommunityStatus('Invalid share link format.', 'error');
        return submission;
      }
      if (!loadGitHubToken()) {
        communityPreview.textContent = submission.shareLink + '\n(Log in with GitHub to share globally.)';
        if (communitySubmit) communitySubmit.disabled = true;
        setCommunityStatus('Log in with GitHub to share this server globally.', 'error');
        return submission;
      }
      communityPreview.textContent = submission.shareLink;
      if (communitySubmit) communitySubmit.disabled = false;
      setCommunityStatus('Ready to share this server globally.', 'ok');
      return submission;
    }

    function setCommunityStatus(msg, type) {
      if (communityStatus) {
        communityStatus.textContent = msg;
        communityStatus.className = 'small status' + (type ? ' ' + type : '');
      }
    }

    communityLink && communityLink.addEventListener('input', renderCommunityPreview);
    communityName && communityName.addEventListener('input', renderCommunityPreview);
    communityCategory && communityCategory.addEventListener('change', renderCommunityPreview);
    communityType && communityType.addEventListener('change', renderCommunityPreview);
    communityNote && communityNote.addEventListener('input', renderCommunityPreview);
    renderCommunityPreview();

    if (communitySubmit) {
      communitySubmit.addEventListener('click', function () {
        const submission = renderCommunityPreview();
        if (!submission.valid) {
          setCommunityStatus('Please fix the share link before sharing.', 'error');
          return;
        }
        const token = loadGitHubToken();
        if (!token) {
          setCommunityStatus('Log in with GitHub to share globally.', 'error');
          return;
        }
        setCommunityStatus('Sharing...', 'ok');
        submitServerToGitHub(submission, token).then(function (created) {
          setCommunityStatus('Shared "' + escapeHtml(submission.gameName) + '" globally!', 'ok');
          if (communityName) communityName.value = '';
          if (communityCategory) communityCategory.value = 'none';
          if (communityLink) communityLink.value = '';
          if (communityNote) communityNote.value = '';
          if (communityType) communityType.value = 'community';
          renderCommunityPreview();

          // Discord webhook notification
          const webhookUrl = loadDiscordWebhook();
          if (webhookUrl) {
            const payload = {
              content: '**New Arctic Joiner server shared**',
              embeds: [{
                title: submission.gameName,
                description: submission.note || 'No note provided.',
                fields: [
                  { name: 'Type', value: submission.type, inline: true },
                  { name: 'Category', value: submission.category, inline: true },
                  { name: 'Shared by', value: submission.owner, inline: true },
                  { name: 'Join', value: buildShareLinkDeepLink(submission.shareCode), inline: false }
                ]
              }]
            };
            sendDiscordWebhook(webhookUrl, payload);
          }

          loadAndRender();
        }).catch(function (err) {
          setCommunityStatus('Share failed: ' + (err && err.message ? err.message : err), 'error');
        });
      });
    }

    loadAndRender();
  }

  // ── Boot ──
  function boot() {
    const page = document.body && document.body.getAttribute('data-page');
    if (page === 'invite') initInvitePage();
    if (page === 'menu') initMenuPage();
    if (page === 'ps') initPrivateServersPage();
    if (page === 'changelogs') initChangelogsPage();
    renderGitHubAuthUI();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

})();
