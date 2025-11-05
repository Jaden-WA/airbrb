const BASE_URL = 'http://localhost:5005';

/**
 * A generic wrapper for making fetch requests.
 *
 * @param {string} path - API endpoint path, e.g., 'auth/login'.
 * @param {string} method - HTTP method, e.g., 'GET' or 'POST'.
 * @param {object} [body] - Request body (optional).
 * @param {string} [token] - Authentication token (optional).
 * @param {string} [query] - Query string (optional).
 * @returns {Promise<object>} - Parsed JSON response.
 */
export async function apiCall(path, method = 'GET', body = null, token = null, query = '') {
  const url = `${BASE_URL}/${path}${query ? '?' + query : ''}`;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = token;

  const options = { method, headers };
  if (body) options.body = JSON.stringify(body);

  try {
    const res = await fetch(url, options);
    const data = await res.json();

    if (!res.ok || data.error) {
      const errMsg = data.error || res.statusText || 'Unknown error';
      console.error('API Error:', errMsg);
      throw new Error(errMsg);
    }

    return data;
  } catch (err) {
    console.error('Network Error:', err);
    throw err;
  }
}