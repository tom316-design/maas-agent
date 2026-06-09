interface Timestamped {
  createdAt?: Date;
  updatedAt?: Date;
}

export function applyTimestamps<T extends Timestamped>(obj: T, isNew: boolean = true): T {
  const now = new Date();
  if (isNew && !obj.createdAt) {
    obj.createdAt = now;
  }
  obj.updatedAt = now;
  return obj;
}

export function generateId(): string {
  return Date.now().toString();
}

export function generateUniqueId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}
