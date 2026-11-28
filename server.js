#!/usr/bin/env node
/* 飞瓶盖练习靶 · 极简网页服务
   只用一个 HTML 文件对外提供服务，零第三方依赖（只用 Node 内置模块）。

   环境变量：
     PORT      端口，默认 8080
     HOST      监听地址，默认 0.0.0.0（局域网可访问）
     FILE      要提供的 HTML 路径，默认 ./public/index.html
     AUTH      Basic 认证，形如 user:pass；留空则不校验（放公网时建议设置）
     NO_GZIP   设为 1 时不压缩（默认开启 gzip）

   启动：node server.js   或   PORT=9000 node server.js
*/

'use strict';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const PORT = parseInt(process.env.PORT || '8080', 10);
const HOST = process.env.HOST || '0.0.0.0';
const FILE = path.resolve(process.env.FILE || path.join(__dirname, 'public', 'index.html'));
const AUTH = (process.env.AUTH || '').trim();
const USE_GZIP = process.env.NO_GZIP !== '1';

// 文件内容缓存：文件没变就直接用内存里的，改了（换了新 html）下次请求自动生效，不用重启
let cache = { mtimeMs: -1, size: -1, buf: null, gz: null, etag: '' };

function load() {
  let st;
  try {
    st = fs.statSync(FILE);
  } catch (e) {
    console.error('[fatal] 找不到要提供的文件：' + FILE);
    console.error('        请把 html 放到 public/index.html，或用 FILE=/路径/xxx.html 指定');
    process.exit(1);
  }
  if (!st.isFile()) {
    console.error('[fatal] 不是文件：' + FILE);
    process.exit(1);
  }
  if (st.mtimeMs !== cache.mtimeMs || st.size !== cache.size) {
    const buf = fs.readFileSync(FILE);
    cache = {
      mtimeMs: st.mtimeMs,
      size: st.size,
      buf: buf,
      gz: USE_GZIP ? zlib.gzipSync(buf, { level: 9 }) : null,
      etag: 'W/"' + st.size.toString(16) + '-' + Math.round(st.mtimeMs).toString(16) + '"'
    };
  }
  return cache;
}

function isAuthed(req) {
  if (!AUTH) return true;
  const h = req.headers.authorization || '';
  if (!/^Basic /i.test(h)) return false;
  let got;
  try {
    got = Buffer.from(h.slice(6).trim(), 'base64').toString('utf8');
  } catch (e) {
    return false;
  }
  const want = Buffer.from(AUTH);
  const have = Buffer.from(got);
  return have.length === want.length && have.equals(want);
}

function send(res, code, body, headers) {
  res.writeHead(code, Object.assign({ 'X-Content-Type-Options': 'nosniff' }, headers || {}));
  res.end(body);
}

const server = http.createServer(function (req, res) {
  const started = process.hrtime.bigint();
  const url = (req.url || '/').split('#')[0];
  const pathname = url.split('?')[0];
  const method = req.method || 'GET';

  function finish(code) {
    const ms = Number(process.hrtime.bigint() - started) / 1e6;
    console.log(
      (req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '-') +
      ' ' + method + ' ' + pathname + ' → ' + code + ' ' + ms.toFixed(1) + 'ms'
    );
  }

  // 健康检查，方便监控 / 反向代理探测
  if (pathname === '/healthz') {
    send(res, 200, 'ok', { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    return finish(200);
  }

  if (method !== 'GET' && method !== 'HEAD') {
    send(res, 405, 'Method Not Allowed', { 'Content-Type': 'text/plain; charset=utf-8', Allow: 'GET, HEAD' });
    return finish(405);
  }

  if (!isAuthed(req)) {
    send(res, 401, '需要登录', {
      'Content-Type': 'text/plain; charset=utf-8',
      'WWW-Authenticate': 'Basic realm="cap-target", charset="UTF-8"',
      'Cache-Control': 'no-store'
    });
    return finish(401);
  }

  // 只提供这一个页面：首页、/index.html 都指向它，其余一律 404（不存在目录穿越问题）
  if (pathname !== '/' && pathname !== '/index.html') {
    send(res, 404, '404 Not Found\n只有首页可以访问：/\n', {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    return finish(404);
  }

  let f;
  try {
    f = load();
  } catch (e) {
    console.error('[error] 读取文件失败：' + e.message);
    send(res, 500, '读取页面文件失败', { 'Content-Type': 'text/plain; charset=utf-8' });
    return finish(500);
  }

  const inm = req.headers['if-none-match'];
  if (inm && inm === f.etag) {
    res.writeHead(304, { ETag: f.etag, 'Cache-Control': 'no-cache' });
    res.end();
    return finish(304);
  }

  const acceptsGzip = USE_GZIP && /\bgzip\b/i.test(req.headers['accept-encoding'] || '');
  const body = acceptsGzip ? f.gz : f.buf;
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-cache',
    ETag: f.etag,
    'Last-Modified': new Date(f.mtimeMs).toUTCString(),
    'Content-Disposition': 'inline; filename="index.html"',
    Vary: 'Accept-Encoding'
  };
  if (acceptsGzip) headers['Content-Encoding'] = 'gzip';

  res.writeHead(200, headers);
  if (method === 'HEAD') {
    res.end();
  } else {
    res.end(body);
  }
  finish(200);
});

server.on('error', function (e) {
  if (e.code === 'EADDRINUSE') {
    console.error('[fatal] 端口 ' + PORT + ' 已被占用，换一个：PORT=8081 node server.js');
    process.exit(1);
  }
  console.error('[fatal] ' + e.message);
  process.exit(1);
});

function lanIPs() {
  const out = [];
  const nets = os.networkInterfaces();
  Object.keys(nets).forEach(function (name) {
    (nets[name] || []).forEach(function (n) {
      if (n.family === 'IPv4' && !n.internal) out.push(n.address);
    });
  });
  return out;
}

load(); // 启动时先确认文件存在，缺文件就直接报错
server.listen(PORT, HOST, function () {
  const lines = [];
  lines.push('飞瓶盖练习靶 已启动');
  lines.push('  文件     ' + FILE);
  lines.push('  监听     ' + HOST + ':' + PORT);
  lines.push('  本机     http://127.0.0.1:' + PORT + '/');
  lanIPs().forEach(function (ip) {
    lines.push('  局域网   http://' + ip + ':' + PORT + '/');
  });
  if (AUTH) lines.push('  认证     已开启 Basic 认证');
  lines.push('  停止     Ctrl + C');
  console.log(lines.join('\n'));
});

['SIGINT', 'SIGTERM'].forEach(function (sig) {
  process.on(sig, function () {
    console.log('\n收到 ' + sig + '，正在关闭…');
    server.close(function () { process.exit(0); });
    setTimeout(function () { process.exit(0); }, 2000);
  });
});
