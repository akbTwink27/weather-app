import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = pathname === '/' ? '/index.html' : pathname;
  const type = types[extname(file)];
  if (!type || !/^\/[\w./-]+$/.test(file) || file.includes('..')) {
    return response.writeHead(404).end();
  }
  try {
    const data = await readFile(new URL('./dist' + file, import.meta.url));
    response.writeHead(200, { 'Content-Type': type }).end(data);
  } catch {
    response.writeHead(404).end();
  }
}).listen(4174, '127.0.0.1', () => console.log('http://127.0.0.1:4174'));
