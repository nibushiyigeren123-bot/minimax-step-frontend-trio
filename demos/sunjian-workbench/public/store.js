(function (global) {
  'use strict';

  async function request(path, options) {
    let response;
    try {
      response = await fetch(path, options);
    } catch (error) {
      throw new Error('无法连接服务器，请检查服务是否已启动。');
    }

    let data;
    try {
      data = await response.json();
    } catch (error) {
      throw new Error('服务器返回了无法解析的数据（HTTP ' + response.status + '）。');
    }

    return { response, data };
  }

  function endpoint(id, action) {
    return '/api/games/' + encodeURIComponent(id) +
      (action ? '/' + encodeURIComponent(action) : '');
  }

  function httpError(response, data) {
    var message = data && typeof data.error === 'string' ? data.error : 'request_failed';
    return new Error(message + '（HTTP ' + response.status + '）');
  }

  function postOptions(body) {
    return {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    };
  }

  global.JoineryAPI = {
    puzzle: function () {
      return fetch('/api/puzzles/01', {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      }).then(function (response) {
        return response.json().catch(function () {
          throw new Error('服务器返回了无法解析的数据（HTTP ' + response.status + '）。');
        }).then(function (data) {
          if (!response.ok) throw httpError(response, data);
          return data;
        });
      }).catch(function (error) {
        if (error instanceof TypeError) {
          throw new Error('无法连接服务器，请检查服务是否已启动。');
        }
        throw error;
      });
    },

    create: function () {
      return request('/api/games', postOptions({})).then(function (result) {
        if (result.response.status !== 201) throw httpError(result.response, result.data);
        return result.data;
      });
    },

    load: function (id) {
      return request(endpoint(id), {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      }).then(function (result) {
        if (!result.response.ok) throw httpError(result.response, result.data);
        return result.data.state;
      });
    },

    act: function (id, action, pieceId, dir) {
      var body = action === 'undo' ? {} : { piece_id: pieceId, dir: dir };
      return request(endpoint(id, action), postOptions(body)).then(function (result) {
        if (result.response.ok || result.response.status === 409) return result.data;
        throw httpError(result.response, result.data);
      });
    }
  };
})(window);
