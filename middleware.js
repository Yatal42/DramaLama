import { timingSafeEqual } from 'node:crypto';
import { next } from '@vercel/functions';

export const config = {
  runtime: 'nodejs',
  matcher: ['/preview', '/preview/:path*'],
};

function sameSecret(given, expected) {
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length) {
    timingSafeEqual(right, right);
    return false;
  }
  return timingSafeEqual(left, right);
}

export default function middleware(request) {
  const expected = process.env.PREVIEW_PASSWORD ?? '';
  const header = request.headers.get('authorization') ?? '';
  const encoded = header.startsWith('Basic ') ? header.slice(6).trim() : '';
  let password = '';
  if (encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const split = decoded.indexOf(':');
    password = split >= 0 ? decoded.slice(split + 1) : '';
  }
  if (expected && password && sameSecret(password, expected)) {
    return next();
  }
  return new Response('This preview is private.', {
    status: 401,
    headers: {
      'WWW-Authenticate': 'Basic realm="DramaLama", charset="UTF-8"',
      'Cache-Control': 'no-store',
    },
  });
}
