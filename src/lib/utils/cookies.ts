import dayjs from 'dayjs';

export function allCookies() {
  return document.cookie.split('; ').reduce<Record<string, string>>((result, current) => {
    const [key, value] = current.split('=');
    result[key] = value;
    return result;
  }, {});
}

export function expireCookie(cookieId: string) {
  // RFC 7231 format ("Mon, 21 Dec 2026 03:40:00 GMT"). The previous
  // `ddd, DD MMM YYYY hh:mm:ss UTC` rendering was rejected by modern
  // Chromium cookie parsing, so opted-out users kept their heap cookies.
  const expiration = dayjs().subtract(1, 'day').format('ddd, DD MMM YYYY HH:mm:ss [GMT]');
  document.cookie = `${cookieId}=; expires=${expiration}; path=/;`;
  // Also attempt a hostname-scoped deletion: cookies stored with an explicit
  // Domain attribute are not matched by a host-only deletion string.
  const hostname = typeof location !== 'undefined' ? location.hostname : '';
  if (hostname) {
    document.cookie = `${cookieId}=; expires=${expiration}; path=/; domain=${hostname};`;
  }
}
