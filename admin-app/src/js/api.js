(function () {
  const defaults = {
    serverUrl: localStorage.getItem('lockbox.serverUrl') || 'http://localhost:3000',
    token: localStorage.getItem('lockbox.token') || ''
  };

  async function request(path, options = {}) {
    const base = localStorage.getItem('lockbox.serverUrl') || defaults.serverUrl;
    const token = localStorage.getItem('lockbox.token') || defaults.token;
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    let response;
    try {
      response = await fetch(`${base}${path}`, { ...options, headers });
    } catch {
      throw new Error('Cannot reach the LockBox server. Check the server URL and network connection.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Server returned ${response.status}`);
    return data;
  }

  window.LockBoxApi = {
    getServerUrl: () => localStorage.getItem('lockbox.serverUrl') || defaults.serverUrl,
    setServerUrl: (url) => localStorage.setItem('lockbox.serverUrl', url.replace(/\/$/, '')),
    getToken: () => localStorage.getItem('lockbox.token') || '',
    setToken: (token) => localStorage.setItem('lockbox.token', token),
    clearToken: () => localStorage.removeItem('lockbox.token'),
    request
  };
})();

