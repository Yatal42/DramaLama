const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function newCustomerId() {
  let id = 'DL-';
  for (let index = 0; index < 6; index += 1) {
    id += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return id;
}

export function newId() {
  return crypto.randomUUID();
}
