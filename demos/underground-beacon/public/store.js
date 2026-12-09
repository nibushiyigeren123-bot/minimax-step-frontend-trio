(function () {
  'use strict';

  function readableError(data) {
    if (data && typeof data === 'object' && typeof data.error === 'string' && data.error) {
      return data.error;
    }
    if (typeof data === 'string' && data) return data;
    return '请求失败';
  }

  async function request(path, options) {
    let response;
    try {
      response = await fetch(path, options);
    } catch (error) {
      throw new Error('无法连接服务，请稍后重试');
    }

    let data = null;
    try {
      data = await response.json();
    } catch (error) {
      // Non-JSON responses fall back to the HTTP status below.
    }

    if (!response.ok) {
      throw new Error(readableError(data));
    }
    return data;
  }

  window.BeaconAPI = {
    async create() {
      return request('/api/beacon/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
    },

    async move(id, dir) {
      return request('/api/beacon/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, dir: dir })
      });
    },

    async replay(id) {
      return request('/api/beacon/replay?id=' + encodeURIComponent(String(id)), {
        method: 'GET'
      });
    }
  };
}());
