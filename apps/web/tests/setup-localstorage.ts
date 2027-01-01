// Ensure a working Storage implementation under Node 25+/26+ where built-in
// localStorage is disabled unless --localstorage-file is passed.
// Methods live on Storage.prototype (backed by a WeakMap) so vi.spyOn(Storage.prototype, ...)
// and vi.spyOn(window.localStorage, ...) both intercept calls natively.
const backingStores = new WeakMap<object, Map<string, string>>();

function getStore(instance: object): Map<string, string> {
  let store = backingStores.get(instance);
  if (!store) {
    store = new Map<string, string>();
    backingStores.set(instance, store);
  }
  return store;
}

function createMemoryStorage(): Storage {
  if (typeof window !== 'undefined' && typeof window.Storage !== 'undefined') {
    const storageProto = window.Storage.prototype as Storage;
    if (!Object.getOwnPropertyDescriptor(storageProto, 'length')?.get) {
      Object.defineProperty(storageProto, 'length', {
        get(this: Storage) {
          return getStore(this).size;
        },
        configurable: true,
      });
    }
    storageProto.clear = function clear(this: Storage) {
      getStore(this).clear();
    };
    storageProto.getItem = function getItem(this: Storage, key: string) {
      const s = getStore(this);
      return s.has(key) ? s.get(key)! : null;
    };
    storageProto.key = function key(this: Storage, index: number) {
      return Array.from(getStore(this).keys())[index] ?? null;
    };
    storageProto.removeItem = function removeItem(this: Storage, key: string) {
      getStore(this).delete(key);
    };
    storageProto.setItem = function setItem(this: Storage, key: string, value: string) {
      getStore(this).set(String(key), String(value));
    };
    return Object.create(storageProto) as Storage;
  }

  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(String(key), String(value));
    },
  };
}

if (typeof window !== 'undefined') {
  if (typeof window.Storage !== 'undefined' && globalThis.Storage !== window.Storage) {
    Object.defineProperty(globalThis, 'Storage', {
      value: window.Storage,
      configurable: true,
      writable: true,
    });
  }
  const current = window.localStorage as Partial<Storage> | undefined;
  if (!current || typeof current.getItem !== 'function' || typeof current.clear !== 'function') {
    const memoryStorage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'localStorage', {
      value: memoryStorage,
      configurable: true,
      writable: true,
    });
  }
}
