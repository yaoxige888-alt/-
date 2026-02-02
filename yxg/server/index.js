/**
 * TTS 代理服务：对接火山引擎精品长文本语音合成（普通版）
 * 鉴权：Resource-Id（长文本合成 volc.tts_async.default）、Authorization（Bearer; {token}）
 * 参考：控制台创建应用获取 appid、Access Token；Bearer 格式为 "Bearer; {token}"
 */
const http = require('http');
const url = require('url');

const TTS_SUBMIT = 'https://openspeech.bytedance.com/api/v1/tts_async/submit';
const TTS_QUERY = 'https://openspeech.bytedance.com/api/v1/tts_async/query';

// 长文本合成 Resource-Id：volc.tts_async.default；情感预测版为 volc.tts_async.emotion
const APPID = process.env.APPID || '';
const RESOURCE_ID = process.env.RESOURCE_ID || 'volc.tts_async.default';
const ACCESS_TOKEN = process.env.ACCESS_TOKEN || '';
const AUTHORIZATION = process.env.AUTHORIZATION || (ACCESS_TOKEN ? 'Bearer; ' + ACCESS_TOKEN : '');
const PORT = parseInt(process.env.PORT || '3000', 10);

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function fetchJson(options, body) {
  const u = new URL(options.url);
  const reqOpt = {
    hostname: u.hostname,
    port: u.port || 443,
    path: u.pathname + u.search,
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  };
  if (RESOURCE_ID) reqOpt.headers['Resource-Id'] = RESOURCE_ID;
  if (AUTHORIZATION) reqOpt.headers['Authorization'] = AUTHORIZATION;

  return new Promise((resolve, reject) => {
    const lib = u.protocol === 'https:' ? require('https') : require('http');
    const req = lib.request(reqOpt, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: data ? JSON.parse(data) : {} });
        } catch (e) {
          resolve({ status: res.statusCode, data: { raw: data } });
        }
      });
    });
    req.on('error', reject);
    if (body != null) req.write(typeof body === 'string' ? body : JSON.stringify(body));
    req.end();
  });
}

function proxyAudio(audioUrl) {
  return new Promise((resolve, reject) => {
    const u = new URL(audioUrl);
    const lib = u.protocol === 'https:' ? require('https') : require('http');
    const req = lib.get(audioUrl, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error('audio fetch ' + res.statusCode));
        return;
      }
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({ buffer: Buffer.concat(chunks), contentType: res.headers['content-type'] || 'audio/mpeg' }));
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;

  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    // POST /api/tts/submit
    if (pathname === '/api/tts/submit' && req.method === 'POST') {
      if (!APPID || !RESOURCE_ID || !AUTHORIZATION) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code: 500, message: '服务未配置 APPID/RESOURCE_ID/AUTHORIZATION' }));
        return;
      }
      const body = await parseBody(req);
      const text = (body.text || '').trim();
      if (!text) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code: 40000, message: 'text 不能为空' }));
        return;
      }
      const payload = {
        appid: APPID,
        reqid: uuid(),
        text: text,
        format: body.format || 'mp3',
        voice_type: body.voice_type || 'BV701_streaming',
        sample_rate: body.sample_rate || 24000,
      };
      const result = await fetchJson({ url: TTS_SUBMIT, method: 'POST' }, payload);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.data));
      return;
    }

    // GET /api/tts/query?task_id=xxx
    if (pathname === '/api/tts/query' && req.method === 'GET') {
      const task_id = parsed.query.task_id;
      if (!task_id) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code: 40000, message: 'task_id 不能为空' }));
        return;
      }
      if (!APPID || !RESOURCE_ID || !AUTHORIZATION) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ code: 500, message: '服务未配置' }));
        return;
      }
      const queryUrl = TTS_QUERY + '?appid=' + encodeURIComponent(APPID) + '&task_id=' + encodeURIComponent(task_id);
      const result = await fetchJson({ url: queryUrl });
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result.data));
      return;
    }

    // GET /api/tts/audio?url=xxx 代理音频，避免前端 CORS
    if (pathname === '/api/tts/audio' && req.method === 'GET') {
      const audioUrl = parsed.query.url;
      if (!audioUrl) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ message: 'url 不能为空' }));
        return;
      }
      const { buffer, contentType } = await proxyAudio(audioUrl);
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(buffer);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Not Found' }));
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ code: 50000, message: err.message || '服务器错误' }));
  }
});

server.listen(PORT, () => {
  console.log('TTS 代理服务: http://localhost:' + PORT);
  if (!APPID || !AUTHORIZATION) {
    console.log('请配置环境变量：APPID、ACCESS_TOKEN（或 AUTHORIZATION 为 "Bearer; {token}"）');
  }
});
