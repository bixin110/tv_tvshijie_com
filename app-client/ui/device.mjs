function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function base64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

async function getDeviceKey(origin) {
  const request = indexedDB.open('tvshijie-device-keys', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('keys');
  const db = await requestResult(request);
  try {
    const keys = db.transaction('keys').objectStore('keys');
    const current = await requestResult(keys.get(origin));
    if (current) return current;
    const key = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']);
    await new Promise((resolve, reject) => {
      const tx = db.transaction('keys', 'readwrite');
      tx.oncomplete = resolve;
      tx.onabort = () => reject(tx.error);
      tx.objectStore('keys').add(key, origin);
    });
    return key;
  } finally {
    db.close();
  }
}

export async function deviceProof(origin, message) {
  const { publicKey, privateKey } = await getDeviceKey(origin);
  const signature = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' }, privateKey, new TextEncoder().encode(message),
  );
  return {
    key: base64url(await crypto.subtle.exportKey('spki', publicKey)),
    signature: base64url(signature),
  };
}
