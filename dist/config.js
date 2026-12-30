// 卖家互助团自愈式 IndexedDB 内存救援垫片（v5.32 · ISSUE-REF）：
// 当本机 Chrome/Edge 的 LevelDB 底层缓存损坏、被锁或无权限导致
// "Internal error opening backing store for indexedDB.open." 时，
// 零感知自动切换至 spec-compatible 内存 IndexedDB，确保 /image /canvas /video /assets 100% 正常上传与生图！
(function () {
  if (typeof window === "undefined" || window.__AMZSSA_IDB_SHIM_INSTALLED__) return;
  window.__AMZSSA_IDB_SHIM_INSTALLED__ = true;

  var memDbs = Object.create(null);

  function makeDomErr(name, msg) {
    try {
      return new DOMException(msg || name, name || "UnknownError");
    } catch (_) {
      var e = new Error(msg || name);
      e.name = name || "UnknownError";
      return e;
    }
  }

  function nextTick(fn) {
    if (typeof Promise === "function") {
      Promise.resolve().then(fn);
    } else {
      setTimeout(fn, 0);
    }
  }

  function makeEventTarget() {
    var map = Object.create(null);
    return {
      addEventListener: function (type, fn) {
        if (typeof fn !== "function") return;
        if (!map[type]) map[type] = [];
        if (map[type].indexOf(fn) === -1) map[type].push(fn);
      },
      removeEventListener: function (type, fn) {
        if (!map[type]) return;
        var idx = map[type].indexOf(fn);
        if (idx !== -1) map[type].splice(idx, 1);
      },
      dispatchEvent: function (ev) {
        if (!ev || !ev.type) return true;
        var type = ev.type;
        var prop = this["on" + type];
        if (typeof prop === "function") {
          try { prop.call(this, ev); } catch (err) { console.error(err); }
        }
        var list = map[type] ? map[type].slice() : [];
        for (var i = 0; i < list.length; i++) {
          try { list[i].call(this, ev); } catch (err) { console.error(err); }
        }
        return true;
      },
    };
  }

  function makeEvent(type, target, extra) {
    var ev = {
      type: type,
      target: target,
      currentTarget: target,
      srcElement: target,
      bubbles: false,
      cancelable: true,
      defaultPrevented: false,
      preventDefault: function () { this.defaultPrevented = true; },
      stopPropagation: function () {},
    };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) ev[k] = extra[k];
      }
    }
    return ev;
  }

  function createMemRequest(source, tx) {
    var req = makeEventTarget();
    req.result = undefined;
    req.error = null;
    req.source = source || null;
    req.transaction = tx || null;
    req.readyState = "pending";
    req.onsuccess = null;
    req.onerror = null;
    req.onupgradeneeded = null;
    req.onblocked = null;
    return req;
  }

  function createStoreNamesList(storesObj) {
    var arr = Object.keys(storesObj);
    arr.contains = function (k) { return arr.indexOf(String(k)) !== -1; };
    arr.item = function (i) { return i >= 0 && i < arr.length ? arr[i] : null; };
    return arr;
  }

  function MemObjectStore(tx, dbRec, storeName) {
    this.transaction = tx;
    this._dbRec = dbRec;
    this.name = storeName;
    var rec = dbRec.stores[storeName];
    this.keyPath = rec ? rec.keyPath : null;
    this.autoIncrement = rec ? !!rec.autoIncrement : false;
    this.indexNames = createStoreNamesList({});
  }

  MemObjectStore.prototype._getRec = function () {
    return this._dbRec.stores[this.name];
  };

  MemObjectStore.prototype._runOp = function (fn) {
    var self = this;
    var tx = this.transaction;
    var req = createMemRequest(self, tx);
    tx._beginOp();
    nextTick(function () {
      if (tx._aborted) {
        tx._endOp();
        return;
      }
      try {
        var val = fn(self._getRec());
        req.result = val;
        req.readyState = "done";
        req.dispatchEvent(makeEvent("success", req));
      } catch (err) {
        req.error = err;
        req.readyState = "done";
        tx.error = err;
        req.dispatchEvent(makeEvent("error", req));
        tx.dispatchEvent(makeEvent("error", tx));
      } finally {
        tx._endOp();
      }
    });
    return req;
  };

  MemObjectStore.prototype._resolveKey = function (rec, val, key) {
    if (key !== undefined) return key;
    if (rec.keyPath && val && typeof val === "object" && val[rec.keyPath] !== undefined) {
      return val[rec.keyPath];
    }
    if (rec.autoIncrement) {
      var id = rec.nextId++;
      if (rec.keyPath && val && typeof val === "object") {
        try { val[rec.keyPath] = id; } catch (_) {}
      }
      return id;
    }
    return rec.nextId++;
  };

  MemObjectStore.prototype.get = function (key) {
    return this._runOp(function (rec) {
      return rec.map.has(key) ? rec.map.get(key) : undefined;
    });
  };

  MemObjectStore.prototype.getKey = function (key) {
    return this._runOp(function (rec) {
      return rec.map.has(key) ? key : undefined;
    });
  };

  MemObjectStore.prototype.put = function (val, key) {
    var self = this;
    return this._runOp(function (rec) {
      var k = self._resolveKey(rec, val, key);
      rec.map.set(k, val);
      return k;
    });
  };

  MemObjectStore.prototype.add = function (val, key) {
    var self = this;
    return this._runOp(function (rec) {
      var k = self._resolveKey(rec, val, key);
      if (rec.map.has(k)) {
        throw makeDomErr("ConstraintError", "Key already exists in the object store.");
      }
      rec.map.set(k, val);
      return k;
    });
  };

  MemObjectStore.prototype["delete"] = function (key) {
    return this._runOp(function (rec) {
      rec.map["delete"](key);
      return undefined;
    });
  };

  MemObjectStore.prototype.clear = function () {
    return this._runOp(function (rec) {
      rec.map.clear();
      return undefined;
    });
  };

  MemObjectStore.prototype.count = function (key) {
    return this._runOp(function (rec) {
      if (key !== undefined && key !== null) {
        return rec.map.has(key) ? 1 : 0;
      }
      return rec.map.size;
    });
  };

  MemObjectStore.prototype.getAll = function (_query, count) {
    return this._runOp(function (rec) {
      var vals = Array.from(rec.map.values());
      return typeof count === "number" && count >= 0 ? vals.slice(0, count) : vals;
    });
  };

  MemObjectStore.prototype.getAllKeys = function (_query, count) {
    return this._runOp(function (rec) {
      var keys = Array.from(rec.map.keys());
      return typeof count === "number" && count >= 0 ? keys.slice(0, count) : keys;
    });
  };

  MemObjectStore.prototype._openCursorImpl = function (range, direction, keysOnly) {
    var self = this;
    var tx = this.transaction;
    var req = createMemRequest(self, tx);
    var rec = self._getRec();
    var entries = Array.from(rec.map.entries());
    if (range && typeof range === "object" && ("lower" in range || "upper" in range)) {
      entries = entries.filter(function (pair) {
        var k = pair[0];
        if (range.lower !== undefined) {
          if (range.lowerOpen ? !(k > range.lower) : !(k >= range.lower)) return false;
        }
        if (range.upper !== undefined) {
          if (range.upperOpen ? !(k < range.upper) : !(k <= range.upper)) return false;
        }
        return true;
      });
    }
    if (direction === "prev" || direction === "prevunique") {
      entries.reverse();
    }
    var idx = 0;

    function deliver() {
      if (tx._aborted) {
        tx._endOp();
        return;
      }
      if (idx >= entries.length) {
        req.result = null;
        req.readyState = "done";
        req.dispatchEvent(makeEvent("success", req));
        tx._endOp();
        return;
      }
      var pair = entries[idx];
      var cursor = {
        source: self,
        direction: direction || "next",
        key: pair[0],
        primaryKey: pair[0],
        value: keysOnly ? undefined : pair[1],
        "continue": function (nextKey) {
          if (nextKey !== undefined) {
            idx++;
            while (idx < entries.length && entries[idx][0] < nextKey) idx++;
          } else {
            idx++;
          }
          tx._beginOp();
          nextTick(deliver);
        },
        advance: function (n) {
          idx += Math.max(1, Number(n) || 1);
          tx._beginOp();
          nextTick(deliver);
        },
        update: function (newVal) {
          return self.put(newVal, pair[0]);
        },
        "delete": function () {
          return self["delete"](pair[0]);
        },
      };
      req.result = cursor;
      req.readyState = "done";
      req.dispatchEvent(makeEvent("success", req));
      tx._endOp();
    }

    tx._beginOp();
    nextTick(deliver);
    return req;
  };

  MemObjectStore.prototype.openCursor = function (range, direction) {
    return this._openCursorImpl(range, direction, false);
  };

  MemObjectStore.prototype.openKeyCursor = function (range, direction) {
    return this._openCursorImpl(range, direction, true);
  };

  MemObjectStore.prototype.createIndex = function (name) {
    return { name: name, objectStore: this };
  };
  MemObjectStore.prototype.deleteIndex = function () {};
  MemObjectStore.prototype.index = function () { return this; };

  function MemTransaction(db, storeNames, mode) {
    var tx = makeEventTarget();
    tx.db = db;
    tx.mode = mode || "readonly";
    tx.error = null;
    tx.oncomplete = null;
    tx.onerror = null;
    tx.onabort = null;
    tx._names = storeNames.slice();
    tx._pending = 0;
    tx._aborted = false;
    tx._done = false;
    tx._finishScheduled = false;
    var nameSet = Object.create(null);
    storeNames.forEach(function (n) { nameSet[n] = true; });
    tx.objectStoreNames = createStoreNamesList(nameSet);

    tx._scheduleFinish = function () {
      if (tx._finishScheduled || tx._done || tx._aborted) return;
      tx._finishScheduled = true;
      setTimeout(function () {
        tx._finishScheduled = false;
        if (tx._done || tx._aborted || tx._pending > 0) return;
        tx._done = true;
        tx.dispatchEvent(makeEvent("complete", tx));
      }, 0);
    };

    tx._beginOp = function () {
      tx._pending++;
    };

    tx._endOp = function () {
      tx._pending = Math.max(0, tx._pending - 1);
      if (tx._pending === 0) tx._scheduleFinish();
    };

    tx.objectStore = function (sName) {
      if ((tx.mode !== "versionchange" && tx._names.indexOf(sName) === -1) || !db._rec.stores[sName]) {
        throw makeDomErr("NotFoundError", "The specified object store '" + sName + "' was not found.");
      }
      return new MemObjectStore(tx, db._rec, sName);
    };

    tx.abort = function () {
      if (tx._done || tx._aborted) return;
      tx._aborted = true;
      tx._done = true;
      nextTick(function () {
        tx.dispatchEvent(makeEvent("abort", tx));
      });
    };

    tx.commit = function () {
      tx._scheduleFinish();
    };

    tx._scheduleFinish();
    return tx;
  }

  function MemDatabase(rec) {
    var db = makeEventTarget();
    db._rec = rec;
    db.name = rec.name;
    Object.defineProperty(db, "version", {
      enumerable: true,
      get: function () { return rec.version; },
    });
    Object.defineProperty(db, "objectStoreNames", {
      enumerable: true,
      get: function () { return createStoreNamesList(rec.stores); },
    });
    db.onabort = null;
    db.onclose = null;
    db.onerror = null;
    db.onversionchange = null;

    db.createObjectStore = function (storeName, opts) {
      var s = String(storeName);
      if (Object.prototype.hasOwnProperty.call(rec.stores, s)) {
        throw makeDomErr("ConstraintError", "An object store with the specified name already exists.");
      }
      rec.stores[s] = {
        map: new Map(),
        keyPath: opts && opts.keyPath !== undefined ? opts.keyPath : null,
        autoIncrement: !!(opts && opts.autoIncrement),
        nextId: 1,
      };
      var dummyTx = MemTransaction(db, [s], "versionchange");
      return new MemObjectStore(dummyTx, rec, s);
    };

    db.deleteObjectStore = function (storeName) {
      delete rec.stores[String(storeName)];
    };

    db.transaction = function (storeNames, mode) {
      var list = Array.isArray(storeNames) ? storeNames : [storeNames];
      if (!list.length) {
        throw makeDomErr("InvalidAccessError", "No object stores specified.");
      }
      for (var i = 0; i < list.length; i++) {
        if (!Object.prototype.hasOwnProperty.call(rec.stores, String(list[i]))) {
          throw makeDomErr("NotFoundError", "One of the specified object stores was not found.");
        }
      }
      return MemTransaction(db, list.map(String), mode || "readonly");
    };

    db.close = function () {};
    return db;
  }

  function openMemDbIntoRequest(name, version, req) {
    var dbName = String(name || "default");
    var isNew = !Object.prototype.hasOwnProperty.call(memDbs, dbName);
    var rec = isNew ? { name: dbName, version: 0, stores: Object.create(null) } : memDbs[dbName];
    if (isNew) memDbs[dbName] = rec;

    var oldVersion = rec.version;
    var reqVer = version === undefined || version === null ? (oldVersion || 1) : Number(version);
    if (!Number.isFinite(reqVer) || reqVer < 1) reqVer = oldVersion || 1;
    var db = MemDatabase(rec);

    function finishOpen() {
      req.result = db;
      req.error = null;
      req.readyState = "done";
      req.dispatchEvent(makeEvent("success", req));
    }

    nextTick(function () {
      if (reqVer < oldVersion) {
        req.error = makeDomErr("VersionError", "The requested version (" + reqVer + ") is less than the existing version (" + oldVersion + ").");
        req.readyState = "done";
        req.dispatchEvent(makeEvent("error", req));
        return;
      }
      if (isNew || reqVer > oldVersion) {
        rec.version = reqVer;
        req.result = db;
        req.transaction = MemTransaction(db, Object.keys(rec.stores), "versionchange");
        req.readyState = "done";
        req.dispatchEvent(makeEvent("upgradeneeded", req, { oldVersion: oldVersion, newVersion: reqVer }));
        nextTick(finishOpen);
        return;
      }
      finishOpen();
    });
    return req;
  }

  function activateMemoryFallback(reason) {
    var first = !window.__AMZSSA_IDB_MEM_FALLBACK__;
    window.__AMZSSA_IDB_MEM_FALLBACK__ = true;
    window.__AMZSSA_IDB_FALLBACK_REASON__ = String(reason || "IndexedDB backing store error");
    if (first) {
      console.warn("[amzssa-idb-rescue] Native IndexedDB failed, switched to RAM fallback:", window.__AMZSSA_IDB_FALLBACK_REASON__);
      try {
        window.dispatchEvent(new CustomEvent("amzssa-idb-fallback", { detail: { reason: window.__AMZSSA_IDB_FALLBACK_REASON__ } }));
      } catch (_) {}
    }
  }

  function isBackingStoreFailure(err) {
    if (!err) return false;
    var name = String(err.name || "");
    var msg = String(err.message || err || "");
    if (name === "VersionError" || name === "AbortError" || name === "ConstraintError" || name === "NotFoundError" || name === "DataError") return false;
    if (/backing store|internal error|indexeddb\.open|leveldb|corrupt|unable to open|io error|quota|permission|denied/i.test(msg)) return true;
    if (name === "UnknownError" || name === "SecurityError" || name === "QuotaExceededError") return true;
    return false;
  }

  function makeOpenWrapper(origOpen) {
    return function amzssaRescuedIdbOpen(name, version) {
      var req = createMemRequest(null, null);
      if (window.__AMZSSA_IDB_MEM_FALLBACK__ || typeof origOpen !== "function") {
        activateMemoryFallback("indexedDB unavailable");
        return openMemDbIntoRequest(name, version, req);
      }
      var nativeReq;
      try {
        nativeReq = (version !== undefined && version !== null) ? origOpen.call(this, name, version) : origOpen.call(this, name);
      } catch (syncErr) {
        if (isBackingStoreFailure(syncErr)) {
          activateMemoryFallback(syncErr && syncErr.message ? syncErr.message : String(syncErr));
          return openMemDbIntoRequest(name, version, req);
        }
        throw syncErr;
      }

      nativeReq.onupgradeneeded = function (ev) {
        req.result = nativeReq.result;
        req.transaction = nativeReq.transaction;
        req.readyState = nativeReq.readyState;
        req.dispatchEvent(makeEvent("upgradeneeded", req, {
          oldVersion: ev && ev.oldVersion,
          newVersion: ev && ev.newVersion,
        }));
      };
      nativeReq.onblocked = function (ev) {
        req.dispatchEvent(makeEvent("blocked", req, {
          oldVersion: ev && ev.oldVersion,
          newVersion: ev && ev.newVersion,
        }));
      };
      nativeReq.onsuccess = function () {
        req.result = nativeReq.result;
        req.error = null;
        req.readyState = "done";
        req.dispatchEvent(makeEvent("success", req));
      };
      nativeReq.onerror = function (ev) {
        var nErr = nativeReq.error || (ev && ev.target && ev.target.error);
        if (isBackingStoreFailure(nErr)) {
          if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
          if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
          activateMemoryFallback(nErr && nErr.message ? nErr.message : String(nErr || "backing store error"));
          openMemDbIntoRequest(name, version, req);
          return;
        }
        req.error = nErr;
        req.readyState = "done";
        req.dispatchEvent(makeEvent("error", req));
      };
      return req;
    };
  }

  function makeDeleteWrapper(origDel) {
    return function amzssaRescuedIdbDelete(name) {
      var req = createMemRequest(null, null);
      if (window.__AMZSSA_IDB_MEM_FALLBACK__ || typeof origDel !== "function") {
        delete memDbs[String(name || "default")];
        nextTick(function () {
          req.result = undefined;
          req.readyState = "done";
          req.dispatchEvent(makeEvent("success", req));
        });
        return req;
      }
      try {
        var nativeReq = origDel.call(this, name);
        nativeReq.onsuccess = function () {
          req.result = nativeReq.result;
          req.readyState = "done";
          req.dispatchEvent(makeEvent("success", req));
        };
        nativeReq.onerror = function (ev) {
          var nErr = nativeReq.error;
          if (isBackingStoreFailure(nErr)) {
            if (ev && typeof ev.preventDefault === "function") ev.preventDefault();
            activateMemoryFallback(nErr && nErr.message ? nErr.message : "deleteDatabase backing store error");
            delete memDbs[String(name || "default")];
            req.result = undefined;
            req.readyState = "done";
            req.dispatchEvent(makeEvent("success", req));
            return;
          }
          req.error = nErr;
          req.readyState = "done";
          req.dispatchEvent(makeEvent("error", req));
        };
        return req;
      } catch (err) {
        activateMemoryFallback(err && err.message ? err.message : String(err));
        delete memDbs[String(name || "default")];
        nextTick(function () {
          req.result = undefined;
          req.readyState = "done";
          req.dispatchEvent(makeEvent("success", req));
        });
        return req;
      }
    };
  }

  try {
    var nativeIdb = null;
    try { nativeIdb = window.indexedDB; } catch (accErr) {
      activateMemoryFallback(accErr && accErr.message ? accErr.message : "window.indexedDB blocked");
    }
    var proto = typeof IDBFactory !== "undefined" && IDBFactory && IDBFactory.prototype ? IDBFactory.prototype : null;
    if (proto && typeof proto.open === "function") {
      var origProtoOpen = proto.open;
      proto.open = makeOpenWrapper(origProtoOpen);
      if (typeof proto.deleteDatabase === "function") {
        proto.deleteDatabase = makeDeleteWrapper(proto.deleteDatabase);
      }
    }
    if (nativeIdb && Object.prototype.hasOwnProperty.call(nativeIdb, "open") && typeof nativeIdb.open === "function") {
      nativeIdb.open = makeOpenWrapper(nativeIdb.open);
    }
    if (!nativeIdb) {
      var memFactory = {
        open: makeOpenWrapper(null),
        deleteDatabase: makeDeleteWrapper(null),
        cmp: function (a, b) { return a < b ? -1 : (a > b ? 1 : 0); },
      };
      try {
        Object.defineProperty(window, "indexedDB", { value: memFactory, configurable: true, writable: true });
      } catch (_) {}
    }
  } catch (installErr) {
    console.warn("[amzssa-idb-rescue] install warning:", installErr);
  }
})();

if (!Object.hasOwn) {
  Object.hasOwn = function (o, p) { return Object.prototype.hasOwnProperty.call(o, p); };
}
if (typeof window !== "undefined" && typeof window.structuredClone !== "function") {
  window.structuredClone = function (v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); };
}
// 卖家互助团 · AI 电商视觉工作台（AMZSSA Visual Studio · Open Source）免配置引导脚本
window.__RUNTIME_CONFIG__ = window.__RUNTIME_CONFIG__ || {};

(function () {
  try {
    var PRESET_VERSION = "2026-12-30-amzssa-oss-v1.0.0";
    var VERSION_KEY = "infinite-canvas:preset_version";
    var AI_STORE_KEY = "infinite-canvas:ai_config_store";
    var PROMPT_STORE_KEY = "infinite-canvas:prompt_source_store_v2";
    var PRESET = {
  "app": "amzssa-visual-studio",
  "version": 1,
  "exportedAt": "2026-12-30T00:00:00.000Z",
  "config": {
    "channelMode": "local",
    "apiFormat": "openai",
    "baseUrl": "http://127.0.0.1:3000/api/amzssa/proxy/brain",
    "apiKey": "amzssa-studio-local",
    "channels": [
      {
        "id": "amzssa-image",
        "name": "AMZSSA · Gemini/中转极速生图(自动容灾)",
        "apiFormat": "openai",
        "baseUrl": "http://127.0.0.1:3000/api/amzssa/proxy/image",
        "apiKey": "amzssa-studio-local",
        "models": [
          {
            "name": "gemini-3.1-flash-image-preview",
            "capability": "image",
            "script": "/**\n * 卖家互助团 AMZSSA 主力生图适配器（v5.4 极速防超时 + 多模型零 503 自动容灾 + 防 413 自动压缩）：\n * 1. 默认 1K 高清高速档（实测 10~15 秒出 ~2.9MB PNG），高画质档映射至 2K（~7.2MB），屏蔽上游卡死 75s+ 的 4K 死参数；\n * 2. 自动把已不稳定的 gemini-nano-banana-3 平滑映射至 gemini-3-pro-image-preview；\n * 3. 若任一模型遇 503/502/504/429 或单次超过 50 秒无响应，自动秒切下一可用高速模型（pro -> 3.1-flash -> banana-2.1）。\n */\nasync function generateImage({ prompt, images, params, model, baseUrl, apiKey, request, signal }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:3000/api/amzssa/proxy/image\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin) {\n      add(window.location.origin + \"/api/amzssa/proxy/image\");\n    }\n    add(configured);\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/image\");\n    return list;\n  }\n\n  const n = Math.max(1, Math.min(4, Number(params && params.count) || 1));\n  const quality = String((params && params.quality) || \"\").trim().toLowerCase();\n  const size = String((params && params.size) || \"\").trim();\n\n  // 收敛安全高速画质档：全局切为 💎 商业精修 (pro) 时强制升至 2K + Pro 优先，否则按节点配置 (low -> 1K, high -> 2K)\n  const byQuality = { low: \"1K\", medium: \"1K\", standard: \"1K\", high: \"2K\", hd: \"2K\", \"1k\": \"1K\", \"2k\": \"2K\", \"4k\": \"2K\" };\n  const isProMode = byQuality[quality] === \"2K\" || (typeof window !== \"undefined\" && window.__AMZSSA_QUALITY_MODE__ === \"pro\");\n  let imageSize = isProMode ? \"2K\" : \"1K\";\n\n  const supportedRatios = [\"1:1\", \"2:3\", \"3:2\", \"3:4\", \"4:3\", \"4:5\", \"5:4\", \"9:16\", \"16:9\", \"21:9\"];\n  function pickNearestRatio(w, h) {\n    if (!w || !h) return undefined;\n    const target = w / h;\n    let best = \"1:1\", bestDiff = Infinity;\n    for (const r of supportedRatios) {\n      const [rw, rh] = r.split(\":\").map(Number);\n      const diff = Math.abs(rw / rh - target);\n      if (diff < bestDiff) { bestDiff = diff; best = r; }\n    }\n    return best;\n  }\n\n  let aspectRatio;\n  const wh = size.match(/^(\\d+)x(\\d+)$/i);\n  if (wh) {\n    aspectRatio = pickNearestRatio(Number(wh[1]), Number(wh[2]));\n  } else if (/^\\d+:\\d+$/.test(size)) {\n    const [rw, rh] = size.split(\":\").map(Number);\n    aspectRatio = supportedRatios.includes(size) ? size : pickNearestRatio(rw, rh);\n  }\n\n  function estimateRawBytes(dataUrl) {\n    const idx = dataUrl.indexOf(\",\");\n    if (idx < 0) return dataUrl.length;\n    return Math.floor(((dataUrl.length - idx - 1) * 3) / 4);\n  }\n\n  async function compressOneImage(dataUrl, maxEdge, maxBytes, startQ) {\n    if (!dataUrl || typeof dataUrl !== \"string\") return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n\n    const rawBytes = dataUrl.startsWith(\"data:\") ? estimateRawBytes(dataUrl) : Infinity;\n    const img = await new Promise((resolve, reject) => {\n      const el = new Image();\n      el.crossOrigin = \"anonymous\";\n      el.onload = () => resolve(el);\n      el.onerror = () => reject(new Error(\"参考图解码失败\"));\n      el.src = dataUrl;\n    });\n\n    const origW = img.naturalWidth || img.width || 1024;\n    const origH = img.naturalHeight || img.height || 1024;\n    const longest = Math.max(origW, origH);\n\n    if (longest <= maxEdge && rawBytes <= maxBytes && /^data:image\\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl)) {\n      return dataUrl;\n    }\n\n    const scale = longest > maxEdge ? maxEdge / longest : 1;\n    let targetW = Math.max(1, Math.round(origW * scale));\n    let targetH = Math.max(1, Math.round(origH * scale));\n    const canvas = document.createElement(\"canvas\");\n    canvas.width = targetW;\n    canvas.height = targetH;\n    const ctx = canvas.getContext(\"2d\");\n    ctx.fillStyle = \"#ffffff\";\n    ctx.fillRect(0, 0, targetW, targetH);\n    ctx.drawImage(img, 0, 0, targetW, targetH);\n\n    let q = startQ;\n    let outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    let step = 0;\n    while (estimateRawBytes(outUrl) > maxBytes && step < 7) {\n      step++;\n      if (q > 0.6) {\n        q = Math.max(0.55, Number((q - 0.12).toFixed(2)));\n      } else {\n        targetW = Math.max(320, Math.round(targetW * 0.75));\n        targetH = Math.max(320, Math.round(targetH * 0.75));\n        canvas.width = targetW;\n        canvas.height = targetH;\n        const c2 = canvas.getContext(\"2d\");\n        c2.fillStyle = \"#ffffff\";\n        c2.fillRect(0, 0, targetW, targetH);\n        c2.drawImage(img, 0, 0, targetW, targetH);\n      }\n      outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    }\n    return outUrl;\n  }\n\n  const rawList = Array.isArray(images) ? images.filter(Boolean) : [];\n  async function buildPayloads(tier) {\n    const count = Math.max(1, Math.min(14, rawList.length));\n    const is2K = imageSize === \"2K\";\n    const totalBudget = tier === \"compact\"\n      ? 1000 * 1024\n      : is2K\n        ? (count > 6 ? 4800 * 1024 : count > 2 ? 3600 * 1024 : 2600 * 1024)\n        : (count > 6 ? 3200 * 1024 : count > 2 ? 2000 * 1024 : 1100 * 1024);\n    const perMaxBytes = tier === \"compact\"\n      ? Math.max(70 * 1024, Math.floor(totalBudget / count))\n      : Math.max(160 * 1024, Math.min(is2K ? 1850 * 1024 : 580 * 1024, Math.floor(totalBudget / count)));\n    const maxEdge = tier === \"compact\"\n      ? (count <= 2 ? 1024 : count <= 6 ? 768 : 640)\n      : is2K\n        ? (count <= 2 ? 2048 : count <= 6 ? 1536 : 1200)\n        : (count <= 2 ? 1200 : count <= 6 ? 1024 : 896);\n    const startQ = tier === \"compact\" ? 0.74 : (is2K ? (count > 6 ? 0.86 : 0.92) : (count > 6 ? 0.80 : 0.82));\n\n    // fabricHiResLockV549: preserve 2048px/0.92 detail on Hero Product (#1) & Swatch so corduroy/chenille weave is never crushed!\n    const prepared = await Promise.all(\n      rawList.slice(0, 14).map((u, idx) => {\n        const hiResFabric = tier !== \"compact\" && ((idx === 0 && count <= 6) || (idx === 1 && count <= 4));\n        return compressOneImage(\n          u,\n          hiResFabric ? Math.max(maxEdge, 2048) : maxEdge,\n          hiResFabric ? Math.max(perMaxBytes, 1650 * 1024) : perMaxBytes,\n          hiResFabric ? Math.max(startQ, 0.92) : startQ\n        );\n      })\n    );\n    function cleanImagePrompt(rawP) {\n      let s = String(rawP || \"\").trim();\n      s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\\s\\S]*?精准提示词。\\s*/g, \"\");\n      s = s.replace(/^参考图片编号：[^\\n]*\\s*/gm, \"\");\n      s = s.replace(/^【文本\\d+】\\s*/gm, \"\");\n      if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_DIM_TO_PROMPT__ === \"function\") {\n        s = window.__AMZSSA_APPLY_DIM_TO_PROMPT__(s, \"image\");\n      }\n      if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ === \"function\") {\n        s = window.__AMZSSA_APPLY_CHAR_TO_PROMPT__(s, \"image\");\n      }\n      if (isProMode && s && !/Hasselblad X2D|Ultra-high 2K micro-texture fidelity/i.test(s)) {\n        const isWb = /#ffffff|pure\\s+(?:seamless\\s+)?white\\s+background|isolated\\s+on\\s+(?:pure\\s+)?white|纯白底|纯白色背景/i.test(s);\n        s += isWb\n          ? \" Commercial medium-format studio packshot (Hasselblad X2D 100MP, crisp tactile upholstery weave, natural fine fabric fibers, gentle soft floor contact shadow on pure #FFFFFF white background, zero plastic smoothing).\"\n          : \" Commercial medium-format architectural photography (Hasselblad X2D / Phase One IQ4 100MP, 50mm f/5.6, ISO 100). Ultra-high 2K micro-texture fidelity: crisp tactile upholstery weave, authentic seam stitching and fabric nap on the furniture; realistic high-pile plush wool rug with visible individual yarn fibers; authentic linen curtains, matte plaster walls, natural oak grain pores, museum-grade textured canvas wall art with crisp frame depth; physically accurate multi-layered ambient-occlusion floor contact shadows and soft natural window daylight falloff; zero waxy plastic AI smoothing.\";\n      }\n      return s.trim();\n    }\n    const safePrompt = cleanImagePrompt(prompt) || \"Commercial studio photograph of the exact sofa from the reference image on a clean white background.\";\n    const parts = [{ text: safePrompt }];\n    for (const dataUrl of prepared) {\n      const m = String(dataUrl || \"\").match(/^data:([^;]+);base64,(.*)$/s);\n      if (m) {\n        parts.push({ inline_data: { mime_type: m[1], data: m[2].replace(/\\s+/g, \"\") } });\n      }\n    }\n    return { parts };\n  }\n\n  function getStatus(err) {\n    if (!err) return 0;\n    if (err.response && Number(err.response.status)) return Number(err.response.status);\n    if (Number(err.status)) return Number(err.status);\n    const m = String(err.message || err).match(/\\bstatus code (\\d{3})\\b/i);\n    return m ? Number(m[1]) : 0;\n  }\n  function is413(err) {\n    return getStatus(err) === 413 || /\\b413\\b|entity too large|payload too large|content too large/i.test(String((err && err.message) || err));\n  }\n  function isUserAbort(err) {\n    return Boolean(signal && signal.aborted) && Boolean(err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\"));\n  }\n\n  function extractNative(data) {\n    const urls = [];\n    for (const c of (data && data.candidates) || []) {\n      for (const p of (c.content && c.content.parts) || []) {\n        const img = p.inlineData || p.inline_data;\n        if (img && img.data) {\n          urls.push(\"data:\" + (img.mimeType || img.mime_type || \"image/png\") + \";base64,\" + img.data);\n        }\n      }\n    }\n    return urls;\n  }\n\n  const candidates = resolveCandidateBases();\n  const token = apiKey || \"amzssa-studio-local\";\n  const activeFabricSku =\n    typeof window !== \"undefined\" && typeof window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__ === \"function\"\n      ? String(window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__() || \"\").trim()\n      : \"\";\n  const headers = {\n    \"Content-Type\": \"application/json\",\n    Authorization: \"Bearer \" + token,\n    \"x-goog-api-key\": token,\n  };\n  if (activeFabricSku) headers[\"X-AMZSSA-Fabric-Sku\"] = activeFabricSku;\n\n  async function postNativeWithTimeout(targetModel, parts, sizeToUse, timeoutMs) {\n    const imageConfig = {};\n    if (sizeToUse) imageConfig.imageSize = sizeToUse;\n    if (aspectRatio) imageConfig.aspectRatio = aspectRatio;\n    const generationConfig = { responseModalities: [\"TEXT\", \"IMAGE\"] };\n    if (Object.keys(imageConfig).length) generationConfig.imageConfig = imageConfig;\n\n    const ac = new AbortController();\n    const onParentAbort = () => ac.abort();\n    if (signal) {\n      if (signal.aborted) ac.abort();\n      else signal.addEventListener(\"abort\", onParentAbort, { once: true });\n    }\n    const timer = setTimeout(() => ac.abort(), timeoutMs);\n    try {\n      let lastErr = null;\n      for (const base of candidates) {\n        try {\n          const data = await request({\n            method: \"post\",\n            url: base + \"/v1beta/models/\" + targetModel + \":generateContent\",\n            headers,\n            signal: ac.signal,\n            data: { contents: [{ role: \"user\", parts }], generationConfig },\n          });\n          const urls = extractNative(data);\n          if (urls.length) return urls;\n          lastErr = new Error(\"模型未返回图片数据\");\n        } catch (err) {\n          if (isUserAbort(err)) throw err;\n          const st = getStatus(err);\n          if (st >= 400 && st < 500 && st !== 404 && st !== 408 && st !== 429 && st !== 451) throw err;\n          lastErr = err;\n        }\n      }\n      throw lastErr || new Error(\"生图网关连接失败\");\n    } finally {\n      clearTimeout(timer);\n      if (signal) signal.removeEventListener(\"abort\", onParentAbort);\n    }\n  }\n\n  const normalizedReq =\n    !model || model === \"gemini-nano-banana-3\" || model === \"flow-nano-banana-free\" || model === \"nano-banana-3-free\"\n      ? (isProMode ? \"gemini-3-pro-image-preview\" : \"gemini-3.1-flash-image-preview\")\n      : model;\n  const modelChain = (\n    isProMode\n      ? [\"gemini-3-pro-image-preview\", \"gemini-3.1-flash-image-preview\", normalizedReq, \"gemini-nano-banana-2.1\"]\n      : [normalizedReq, \"gemini-3.1-flash-image-preview\", \"gemini-3-pro-image-preview\", \"gemini-nano-banana-2.1\"]\n  ).filter((m, idx, arr) => m && arr.indexOf(m) === idx);\n\n  async function runViaFlowLastResort(compactPrompt) {\n    const flowOrigins = [];\n    const addF = (u) => {\n      const c = String(u || \"\").replace(/\\/+$/, \"\");\n      if (c && !flowOrigins.includes(c)) flowOrigins.push(c);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin && /^https?:\\/\\//i.test(window.location.origin)) {\n      addF(window.location.origin + \"/api/amzssa/proxy/flow\");\n    }\n    addF(\"http://127.0.0.1:3000/api/amzssa/proxy/flow\");\n    const flowHeaders = {\n      \"Content-Type\": \"application/json\",\n      Authorization: \"Bearer amzssa-flow-local\",\n    };\n    const preparedRefs = await Promise.all(rawList.slice(0, 3).map((u) => compressOneImage(u, 1536, 900 * 1024, 0.86)));\n    let activeBase = flowOrigins[0];\n    let subResp = null;\n    for (const base of flowOrigins) {\n      try {\n        subResp = await request({\n          method: \"post\",\n          url: base + \"/v1/flow/submit\",\n          headers: flowHeaders,\n          signal,\n          data: {\n            model: \"nano-banana-3-free\",\n            type: \"image\",\n            download_quality: imageSize === \"2K\" ? \"upscaled\" : \"original\",\n            prompt: compactPrompt,\n            images: preparedRefs,\n            ratio: aspectRatio || \"1:1\",\n          },\n        });\n        activeBase = base;\n        break;\n      } catch (e) {\n        if (isUserAbort(e)) throw e;\n      }\n    }\n    if (!subResp || !subResp.job_id) throw new Error(\"Flow 备用通道未返回任务 ID\");\n    let pollErrs = 0;\n    for (let tick = 0; tick < 36; tick++) {\n      if (signal && signal.aborted) throw new DOMException(\"已取消生图\", \"AbortError\");\n      let stResp = null;\n      try {\n        stResp = await request({\n          method: \"get\",\n          url: activeBase + \"/v1/flow/jobs/\" + encodeURIComponent(subResp.job_id),\n          headers: flowHeaders,\n          signal,\n        });\n        pollErrs = 0;\n      } catch (pErr) {\n        if (isUserAbort(pErr)) throw pErr;\n        pollErrs++;\n        if (pollErrs > 8) throw pErr;\n        await new Promise((r) => setTimeout(r, 2500));\n        continue;\n      }\n      if (stResp && stResp.status === \"failed\") throw new Error(stResp.error || \"Google Flow 备用生图失败\");\n      if (stResp && stResp.status === \"done\" && stResp.media_path) {\n        const mediaUrl = activeBase + stResp.media_path + \"&key=amzssa-flow-local\";\n        const r = await fetch(mediaUrl, { signal });\n        if (!r.ok) throw new Error(\"Flow 下载备用图片失败 HTTP \" + r.status);\n        const blob = await r.blob();\n        const dataUrl = await new Promise((resolve, reject) => {\n          const reader = new FileReader();\n          reader.onload = () => resolve(String(reader.result || \"\"));\n          reader.onerror = () => reject(new Error(\"图片编码失败\"));\n          reader.readAsDataURL(blob);\n        });\n        return [dataUrl];\n      }\n      await new Promise((r) => setTimeout(r, 2500));\n    }\n    try {\n      const cancelOrigin = (typeof window !== \"undefined\" && window.location && /^https?:\\/\\//i.test(window.location.origin))\n        ? window.location.origin\n        : \"http://127.0.0.1:3000\";\n      fetch(cancelOrigin + \"/api/amzssa/flow/cancel\", {\n        method: \"POST\",\n        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + token },\n        body: JSON.stringify({ job_id: subResp.job_id }),\n      }).catch(() => {});\n    } catch (_) {}\n    throw new Error(\"Google Flow 备用通道等待超时\");\n  }\n\n  async function generateOnce() {\n    let tier = \"normal\";\n    let payloads = await buildPayloads(tier);\n    let lastErr = null;\n\n    // fabricHiResLockV549: ALL product reference-image generations prioritize gemini-3-pro-image-preview to prevent waxy/plastic fabric redraw!\n    const hasProductRefs = rawList.length > 0;\n    const attemptPlan = isProMode\n      ? [\n          { model: \"gemini-3-pro-image-preview\", size: \"2K\", timeout: 125000 },\n          { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 58000 },\n          { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n        ]\n      : hasProductRefs\n        ? [\n            { model: \"gemini-3-pro-image-preview\", size: imageSize === \"2K\" ? \"2K\" : \"1K\", timeout: imageSize === \"2K\" ? 125000 : 58000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n          ]\n        : [\n            { model: modelChain[0] || \"gemini-3.1-flash-image-preview\", size: imageSize, timeout: imageSize === \"2K\" ? 125000 : 42000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 42000 },\n            { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 55000 },\n          ].filter((item, idx, arr) => arr.findIndex((x) => x.model === item.model && x.size === item.size) === idx);\n\n    for (let ai = 0; ai < attemptPlan.length; ai++) {\n      const step = attemptPlan[ai];\n      try {\n        return await postNativeWithTimeout(step.model, payloads.parts, step.size, step.timeout);\n      } catch (err) {\n        if (isUserAbort(err)) throw err;\n        if (is413(err) && tier !== \"compact\") {\n          tier = \"compact\";\n          payloads = await buildPayloads(tier);\n          ai--;\n          continue;\n        }\n        const st = getStatus(err);\n        if (st === 400 && step.size) {\n          try {\n            return await postNativeWithTimeout(step.model, payloads.parts, \"\", 45000);\n          } catch (err2) {\n            if (isUserAbort(err2)) throw err2;\n            lastErr = err2;\n            continue;\n          }\n        }\n        lastErr = err;\n      }\n    }\n    // Last-resort automatic failover to Google Flow 0-credit channel when AMZSSA fails across all attempts\n    if (rawList.length <= 3) {\n      try {\n        const textPart = payloads.parts.find((p) => p && typeof p.text === \"string\");\n        return await runViaFlowLastResort((textPart && textPart.text) || String(prompt || \"\").trim());\n      } catch (flowErr) {\n        if (isUserAbort(flowErr)) throw flowErr;\n      }\n    }\n    throw lastErr || new Error(\"全部生图通道繁忙，请稍候 5 秒重试\");\n  }\n\n  const allUrls = [];\n  for (let i = 0; i < n; i++) {\n    const batch = await generateOnce();\n    for (const u of batch) {\n      allUrls.push(u);\n      if (allUrls.length >= n) break;\n    }\n    if (allUrls.length >= n) break;\n  }\n  return allUrls;\n}\n\nreturn await generateImage({ prompt, images, params, model, baseUrl, apiKey, request, signal });\n"
          },
          {
            "name": "gemini-2.5-flash-image-preview",
            "capability": "image",
            "script": "/**\n * 卖家互助团 AMZSSA 主力生图适配器（v5.4 极速防超时 + 多模型零 503 自动容灾 + 防 413 自动压缩）：\n * 1. 默认 1K 高清高速档（实测 10~15 秒出 ~2.9MB PNG），高画质档映射至 2K（~7.2MB），屏蔽上游卡死 75s+ 的 4K 死参数；\n * 2. 自动把已不稳定的 gemini-nano-banana-3 平滑映射至 gemini-3-pro-image-preview；\n * 3. 若任一模型遇 503/502/504/429 或单次超过 50 秒无响应，自动秒切下一可用高速模型（pro -> 3.1-flash -> banana-2.1）。\n */\nasync function generateImage({ prompt, images, params, model, baseUrl, apiKey, request, signal }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:3000/api/amzssa/proxy/image\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin) {\n      add(window.location.origin + \"/api/amzssa/proxy/image\");\n    }\n    add(configured);\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/image\");\n    return list;\n  }\n\n  const n = Math.max(1, Math.min(4, Number(params && params.count) || 1));\n  const quality = String((params && params.quality) || \"\").trim().toLowerCase();\n  const size = String((params && params.size) || \"\").trim();\n\n  // 收敛安全高速画质档：全局切为 💎 商业精修 (pro) 时强制升至 2K + Pro 优先，否则按节点配置 (low -> 1K, high -> 2K)\n  const byQuality = { low: \"1K\", medium: \"1K\", standard: \"1K\", high: \"2K\", hd: \"2K\", \"1k\": \"1K\", \"2k\": \"2K\", \"4k\": \"2K\" };\n  const isProMode = byQuality[quality] === \"2K\" || (typeof window !== \"undefined\" && window.__AMZSSA_QUALITY_MODE__ === \"pro\");\n  let imageSize = isProMode ? \"2K\" : \"1K\";\n\n  const supportedRatios = [\"1:1\", \"2:3\", \"3:2\", \"3:4\", \"4:3\", \"4:5\", \"5:4\", \"9:16\", \"16:9\", \"21:9\"];\n  function pickNearestRatio(w, h) {\n    if (!w || !h) return undefined;\n    const target = w / h;\n    let best = \"1:1\", bestDiff = Infinity;\n    for (const r of supportedRatios) {\n      const [rw, rh] = r.split(\":\").map(Number);\n      const diff = Math.abs(rw / rh - target);\n      if (diff < bestDiff) { bestDiff = diff; best = r; }\n    }\n    return best;\n  }\n\n  let aspectRatio;\n  const wh = size.match(/^(\\d+)x(\\d+)$/i);\n  if (wh) {\n    aspectRatio = pickNearestRatio(Number(wh[1]), Number(wh[2]));\n  } else if (/^\\d+:\\d+$/.test(size)) {\n    const [rw, rh] = size.split(\":\").map(Number);\n    aspectRatio = supportedRatios.includes(size) ? size : pickNearestRatio(rw, rh);\n  }\n\n  function estimateRawBytes(dataUrl) {\n    const idx = dataUrl.indexOf(\",\");\n    if (idx < 0) return dataUrl.length;\n    return Math.floor(((dataUrl.length - idx - 1) * 3) / 4);\n  }\n\n  async function compressOneImage(dataUrl, maxEdge, maxBytes, startQ) {\n    if (!dataUrl || typeof dataUrl !== \"string\") return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n\n    const rawBytes = dataUrl.startsWith(\"data:\") ? estimateRawBytes(dataUrl) : Infinity;\n    const img = await new Promise((resolve, reject) => {\n      const el = new Image();\n      el.crossOrigin = \"anonymous\";\n      el.onload = () => resolve(el);\n      el.onerror = () => reject(new Error(\"参考图解码失败\"));\n      el.src = dataUrl;\n    });\n\n    const origW = img.naturalWidth || img.width || 1024;\n    const origH = img.naturalHeight || img.height || 1024;\n    const longest = Math.max(origW, origH);\n\n    if (longest <= maxEdge && rawBytes <= maxBytes && /^data:image\\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl)) {\n      return dataUrl;\n    }\n\n    const scale = longest > maxEdge ? maxEdge / longest : 1;\n    let targetW = Math.max(1, Math.round(origW * scale));\n    let targetH = Math.max(1, Math.round(origH * scale));\n    const canvas = document.createElement(\"canvas\");\n    canvas.width = targetW;\n    canvas.height = targetH;\n    const ctx = canvas.getContext(\"2d\");\n    ctx.fillStyle = \"#ffffff\";\n    ctx.fillRect(0, 0, targetW, targetH);\n    ctx.drawImage(img, 0, 0, targetW, targetH);\n\n    let q = startQ;\n    let outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    let step = 0;\n    while (estimateRawBytes(outUrl) > maxBytes && step < 7) {\n      step++;\n      if (q > 0.6) {\n        q = Math.max(0.55, Number((q - 0.12).toFixed(2)));\n      } else {\n        targetW = Math.max(320, Math.round(targetW * 0.75));\n        targetH = Math.max(320, Math.round(targetH * 0.75));\n        canvas.width = targetW;\n        canvas.height = targetH;\n        const c2 = canvas.getContext(\"2d\");\n        c2.fillStyle = \"#ffffff\";\n        c2.fillRect(0, 0, targetW, targetH);\n        c2.drawImage(img, 0, 0, targetW, targetH);\n      }\n      outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    }\n    return outUrl;\n  }\n\n  const rawList = Array.isArray(images) ? images.filter(Boolean) : [];\n  async function buildPayloads(tier) {\n    const count = Math.max(1, Math.min(14, rawList.length));\n    const is2K = imageSize === \"2K\";\n    const totalBudget = tier === \"compact\"\n      ? 1000 * 1024\n      : is2K\n        ? (count > 6 ? 4800 * 1024 : count > 2 ? 3600 * 1024 : 2600 * 1024)\n        : (count > 6 ? 3200 * 1024 : count > 2 ? 2000 * 1024 : 1100 * 1024);\n    const perMaxBytes = tier === \"compact\"\n      ? Math.max(70 * 1024, Math.floor(totalBudget / count))\n      : Math.max(160 * 1024, Math.min(is2K ? 1850 * 1024 : 580 * 1024, Math.floor(totalBudget / count)));\n    const maxEdge = tier === \"compact\"\n      ? (count <= 2 ? 1024 : count <= 6 ? 768 : 640)\n      : is2K\n        ? (count <= 2 ? 2048 : count <= 6 ? 1536 : 1200)\n        : (count <= 2 ? 1200 : count <= 6 ? 1024 : 896);\n    const startQ = tier === \"compact\" ? 0.74 : (is2K ? (count > 6 ? 0.86 : 0.92) : (count > 6 ? 0.80 : 0.82));\n\n    // fabricHiResLockV549: preserve 2048px/0.92 detail on Hero Product (#1) & Swatch so corduroy/chenille weave is never crushed!\n    const prepared = await Promise.all(\n      rawList.slice(0, 14).map((u, idx) => {\n        const hiResFabric = tier !== \"compact\" && ((idx === 0 && count <= 6) || (idx === 1 && count <= 4));\n        return compressOneImage(\n          u,\n          hiResFabric ? Math.max(maxEdge, 2048) : maxEdge,\n          hiResFabric ? Math.max(perMaxBytes, 1650 * 1024) : perMaxBytes,\n          hiResFabric ? Math.max(startQ, 0.92) : startQ\n        );\n      })\n    );\n    function cleanImagePrompt(rawP) {\n      let s = String(rawP || \"\").trim();\n      s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\\s\\S]*?精准提示词。\\s*/g, \"\");\n      s = s.replace(/^参考图片编号：[^\\n]*\\s*/gm, \"\");\n      s = s.replace(/^【文本\\d+】\\s*/gm, \"\");\n      if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_DIM_TO_PROMPT__ === \"function\") {\n        s = window.__AMZSSA_APPLY_DIM_TO_PROMPT__(s, \"image\");\n      }\n      if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ === \"function\") {\n        s = window.__AMZSSA_APPLY_CHAR_TO_PROMPT__(s, \"image\");\n      }\n      if (isProMode && s && !/Hasselblad X2D|Ultra-high 2K micro-texture fidelity/i.test(s)) {\n        const isWb = /#ffffff|pure\\s+(?:seamless\\s+)?white\\s+background|isolated\\s+on\\s+(?:pure\\s+)?white|纯白底|纯白色背景/i.test(s);\n        s += isWb\n          ? \" Commercial medium-format studio packshot (Hasselblad X2D 100MP, crisp tactile upholstery weave, natural fine fabric fibers, gentle soft floor contact shadow on pure #FFFFFF white background, zero plastic smoothing).\"\n          : \" Commercial medium-format architectural photography (Hasselblad X2D / Phase One IQ4 100MP, 50mm f/5.6, ISO 100). Ultra-high 2K micro-texture fidelity: crisp tactile upholstery weave, authentic seam stitching and fabric nap on the furniture; realistic high-pile plush wool rug with visible individual yarn fibers; authentic linen curtains, matte plaster walls, natural oak grain pores, museum-grade textured canvas wall art with crisp frame depth; physically accurate multi-layered ambient-occlusion floor contact shadows and soft natural window daylight falloff; zero waxy plastic AI smoothing.\";\n      }\n      return s.trim();\n    }\n    const safePrompt = cleanImagePrompt(prompt) || \"Commercial studio photograph of the exact sofa from the reference image on a clean white background.\";\n    const parts = [{ text: safePrompt }];\n    for (const dataUrl of prepared) {\n      const m = String(dataUrl || \"\").match(/^data:([^;]+);base64,(.*)$/s);\n      if (m) {\n        parts.push({ inline_data: { mime_type: m[1], data: m[2].replace(/\\s+/g, \"\") } });\n      }\n    }\n    return { parts };\n  }\n\n  function getStatus(err) {\n    if (!err) return 0;\n    if (err.response && Number(err.response.status)) return Number(err.response.status);\n    if (Number(err.status)) return Number(err.status);\n    const m = String(err.message || err).match(/\\bstatus code (\\d{3})\\b/i);\n    return m ? Number(m[1]) : 0;\n  }\n  function is413(err) {\n    return getStatus(err) === 413 || /\\b413\\b|entity too large|payload too large|content too large/i.test(String((err && err.message) || err));\n  }\n  function isUserAbort(err) {\n    return Boolean(signal && signal.aborted) && Boolean(err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\"));\n  }\n\n  function extractNative(data) {\n    const urls = [];\n    for (const c of (data && data.candidates) || []) {\n      for (const p of (c.content && c.content.parts) || []) {\n        const img = p.inlineData || p.inline_data;\n        if (img && img.data) {\n          urls.push(\"data:\" + (img.mimeType || img.mime_type || \"image/png\") + \";base64,\" + img.data);\n        }\n      }\n    }\n    return urls;\n  }\n\n  const candidates = resolveCandidateBases();\n  const token = apiKey || \"amzssa-studio-local\";\n  const activeFabricSku =\n    typeof window !== \"undefined\" && typeof window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__ === \"function\"\n      ? String(window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__() || \"\").trim()\n      : \"\";\n  const headers = {\n    \"Content-Type\": \"application/json\",\n    Authorization: \"Bearer \" + token,\n    \"x-goog-api-key\": token,\n  };\n  if (activeFabricSku) headers[\"X-AMZSSA-Fabric-Sku\"] = activeFabricSku;\n\n  async function postNativeWithTimeout(targetModel, parts, sizeToUse, timeoutMs) {\n    const imageConfig = {};\n    if (sizeToUse) imageConfig.imageSize = sizeToUse;\n    if (aspectRatio) imageConfig.aspectRatio = aspectRatio;\n    const generationConfig = { responseModalities: [\"TEXT\", \"IMAGE\"] };\n    if (Object.keys(imageConfig).length) generationConfig.imageConfig = imageConfig;\n\n    const ac = new AbortController();\n    const onParentAbort = () => ac.abort();\n    if (signal) {\n      if (signal.aborted) ac.abort();\n      else signal.addEventListener(\"abort\", onParentAbort, { once: true });\n    }\n    const timer = setTimeout(() => ac.abort(), timeoutMs);\n    try {\n      let lastErr = null;\n      for (const base of candidates) {\n        try {\n          const data = await request({\n            method: \"post\",\n            url: base + \"/v1beta/models/\" + targetModel + \":generateContent\",\n            headers,\n            signal: ac.signal,\n            data: { contents: [{ role: \"user\", parts }], generationConfig },\n          });\n          const urls = extractNative(data);\n          if (urls.length) return urls;\n          lastErr = new Error(\"模型未返回图片数据\");\n        } catch (err) {\n          if (isUserAbort(err)) throw err;\n          const st = getStatus(err);\n          if (st >= 400 && st < 500 && st !== 404 && st !== 408 && st !== 429 && st !== 451) throw err;\n          lastErr = err;\n        }\n      }\n      throw lastErr || new Error(\"生图网关连接失败\");\n    } finally {\n      clearTimeout(timer);\n      if (signal) signal.removeEventListener(\"abort\", onParentAbort);\n    }\n  }\n\n  const normalizedReq =\n    !model || model === \"gemini-nano-banana-3\" || model === \"flow-nano-banana-free\" || model === \"nano-banana-3-free\"\n      ? (isProMode ? \"gemini-3-pro-image-preview\" : \"gemini-3.1-flash-image-preview\")\n      : model;\n  const modelChain = (\n    isProMode\n      ? [\"gemini-3-pro-image-preview\", \"gemini-3.1-flash-image-preview\", normalizedReq, \"gemini-nano-banana-2.1\"]\n      : [normalizedReq, \"gemini-3.1-flash-image-preview\", \"gemini-3-pro-image-preview\", \"gemini-nano-banana-2.1\"]\n  ).filter((m, idx, arr) => m && arr.indexOf(m) === idx);\n\n  async function runViaFlowLastResort(compactPrompt) {\n    const flowOrigins = [];\n    const addF = (u) => {\n      const c = String(u || \"\").replace(/\\/+$/, \"\");\n      if (c && !flowOrigins.includes(c)) flowOrigins.push(c);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin && /^https?:\\/\\//i.test(window.location.origin)) {\n      addF(window.location.origin + \"/api/amzssa/proxy/flow\");\n    }\n    addF(\"http://127.0.0.1:3000/api/amzssa/proxy/flow\");\n    const flowHeaders = {\n      \"Content-Type\": \"application/json\",\n      Authorization: \"Bearer amzssa-flow-local\",\n    };\n    const preparedRefs = await Promise.all(rawList.slice(0, 3).map((u) => compressOneImage(u, 1536, 900 * 1024, 0.86)));\n    let activeBase = flowOrigins[0];\n    let subResp = null;\n    for (const base of flowOrigins) {\n      try {\n        subResp = await request({\n          method: \"post\",\n          url: base + \"/v1/flow/submit\",\n          headers: flowHeaders,\n          signal,\n          data: {\n            model: \"nano-banana-3-free\",\n            type: \"image\",\n            download_quality: imageSize === \"2K\" ? \"upscaled\" : \"original\",\n            prompt: compactPrompt,\n            images: preparedRefs,\n            ratio: aspectRatio || \"1:1\",\n          },\n        });\n        activeBase = base;\n        break;\n      } catch (e) {\n        if (isUserAbort(e)) throw e;\n      }\n    }\n    if (!subResp || !subResp.job_id) throw new Error(\"Flow 备用通道未返回任务 ID\");\n    let pollErrs = 0;\n    for (let tick = 0; tick < 36; tick++) {\n      if (signal && signal.aborted) throw new DOMException(\"已取消生图\", \"AbortError\");\n      let stResp = null;\n      try {\n        stResp = await request({\n          method: \"get\",\n          url: activeBase + \"/v1/flow/jobs/\" + encodeURIComponent(subResp.job_id),\n          headers: flowHeaders,\n          signal,\n        });\n        pollErrs = 0;\n      } catch (pErr) {\n        if (isUserAbort(pErr)) throw pErr;\n        pollErrs++;\n        if (pollErrs > 8) throw pErr;\n        await new Promise((r) => setTimeout(r, 2500));\n        continue;\n      }\n      if (stResp && stResp.status === \"failed\") throw new Error(stResp.error || \"Google Flow 备用生图失败\");\n      if (stResp && stResp.status === \"done\" && stResp.media_path) {\n        const mediaUrl = activeBase + stResp.media_path + \"&key=amzssa-flow-local\";\n        const r = await fetch(mediaUrl, { signal });\n        if (!r.ok) throw new Error(\"Flow 下载备用图片失败 HTTP \" + r.status);\n        const blob = await r.blob();\n        const dataUrl = await new Promise((resolve, reject) => {\n          const reader = new FileReader();\n          reader.onload = () => resolve(String(reader.result || \"\"));\n          reader.onerror = () => reject(new Error(\"图片编码失败\"));\n          reader.readAsDataURL(blob);\n        });\n        return [dataUrl];\n      }\n      await new Promise((r) => setTimeout(r, 2500));\n    }\n    try {\n      const cancelOrigin = (typeof window !== \"undefined\" && window.location && /^https?:\\/\\//i.test(window.location.origin))\n        ? window.location.origin\n        : \"http://127.0.0.1:3000\";\n      fetch(cancelOrigin + \"/api/amzssa/flow/cancel\", {\n        method: \"POST\",\n        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + token },\n        body: JSON.stringify({ job_id: subResp.job_id }),\n      }).catch(() => {});\n    } catch (_) {}\n    throw new Error(\"Google Flow 备用通道等待超时\");\n  }\n\n  async function generateOnce() {\n    let tier = \"normal\";\n    let payloads = await buildPayloads(tier);\n    let lastErr = null;\n\n    // fabricHiResLockV549: ALL product reference-image generations prioritize gemini-3-pro-image-preview to prevent waxy/plastic fabric redraw!\n    const hasProductRefs = rawList.length > 0;\n    const attemptPlan = isProMode\n      ? [\n          { model: \"gemini-3-pro-image-preview\", size: \"2K\", timeout: 125000 },\n          { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 58000 },\n          { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n        ]\n      : hasProductRefs\n        ? [\n            { model: \"gemini-3-pro-image-preview\", size: imageSize === \"2K\" ? \"2K\" : \"1K\", timeout: imageSize === \"2K\" ? 125000 : 58000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n          ]\n        : [\n            { model: modelChain[0] || \"gemini-3.1-flash-image-preview\", size: imageSize, timeout: imageSize === \"2K\" ? 125000 : 42000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 42000 },\n            { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 55000 },\n          ].filter((item, idx, arr) => arr.findIndex((x) => x.model === item.model && x.size === item.size) === idx);\n\n    for (let ai = 0; ai < attemptPlan.length; ai++) {\n      const step = attemptPlan[ai];\n      try {\n        return await postNativeWithTimeout(step.model, payloads.parts, step.size, step.timeout);\n      } catch (err) {\n        if (isUserAbort(err)) throw err;\n        if (is413(err) && tier !== \"compact\") {\n          tier = \"compact\";\n          payloads = await buildPayloads(tier);\n          ai--;\n          continue;\n        }\n        const st = getStatus(err);\n        if (st === 400 && step.size) {\n          try {\n            return await postNativeWithTimeout(step.model, payloads.parts, \"\", 45000);\n          } catch (err2) {\n            if (isUserAbort(err2)) throw err2;\n            lastErr = err2;\n            continue;\n          }\n        }\n        lastErr = err;\n      }\n    }\n    // Last-resort automatic failover to Google Flow 0-credit channel when AMZSSA fails across all attempts\n    if (rawList.length <= 3) {\n      try {\n        const textPart = payloads.parts.find((p) => p && typeof p.text === \"string\");\n        return await runViaFlowLastResort((textPart && textPart.text) || String(prompt || \"\").trim());\n      } catch (flowErr) {\n        if (isUserAbort(flowErr)) throw flowErr;\n      }\n    }\n    throw lastErr || new Error(\"全部生图通道繁忙，请稍候 5 秒重试\");\n  }\n\n  const allUrls = [];\n  for (let i = 0; i < n; i++) {\n    const batch = await generateOnce();\n    for (const u of batch) {\n      allUrls.push(u);\n      if (allUrls.length >= n) break;\n    }\n    if (allUrls.length >= n) break;\n  }\n  return allUrls;\n}\n\nreturn await generateImage({ prompt, images, params, model, baseUrl, apiKey, request, signal });\n"
          },
          {
            "name": "gemini-3-pro-image-preview",
            "capability": "image",
            "script": "/**\n * 卖家互助团 AMZSSA 主力生图适配器（v5.4 极速防超时 + 多模型零 503 自动容灾 + 防 413 自动压缩）：\n * 1. 默认 1K 高清高速档（实测 10~15 秒出 ~2.9MB PNG），高画质档映射至 2K（~7.2MB），屏蔽上游卡死 75s+ 的 4K 死参数；\n * 2. 自动把已不稳定的 gemini-nano-banana-3 平滑映射至 gemini-3-pro-image-preview；\n * 3. 若任一模型遇 503/502/504/429 或单次超过 50 秒无响应，自动秒切下一可用高速模型（pro -> 3.1-flash -> banana-2.1）。\n */\nasync function generateImage({ prompt, images, params, model, baseUrl, apiKey, request, signal }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:3000/api/amzssa/proxy/image\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin) {\n      add(window.location.origin + \"/api/amzssa/proxy/image\");\n    }\n    add(configured);\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/image\");\n    return list;\n  }\n\n  const n = Math.max(1, Math.min(4, Number(params && params.count) || 1));\n  const quality = String((params && params.quality) || \"\").trim().toLowerCase();\n  const size = String((params && params.size) || \"\").trim();\n\n  // 收敛安全高速画质档：全局切为 💎 商业精修 (pro) 时强制升至 2K + Pro 优先，否则按节点配置 (low -> 1K, high -> 2K)\n  const byQuality = { low: \"1K\", medium: \"1K\", standard: \"1K\", high: \"2K\", hd: \"2K\", \"1k\": \"1K\", \"2k\": \"2K\", \"4k\": \"2K\" };\n  const isProMode = byQuality[quality] === \"2K\" || (typeof window !== \"undefined\" && window.__AMZSSA_QUALITY_MODE__ === \"pro\");\n  let imageSize = isProMode ? \"2K\" : \"1K\";\n\n  const supportedRatios = [\"1:1\", \"2:3\", \"3:2\", \"3:4\", \"4:3\", \"4:5\", \"5:4\", \"9:16\", \"16:9\", \"21:9\"];\n  function pickNearestRatio(w, h) {\n    if (!w || !h) return undefined;\n    const target = w / h;\n    let best = \"1:1\", bestDiff = Infinity;\n    for (const r of supportedRatios) {\n      const [rw, rh] = r.split(\":\").map(Number);\n      const diff = Math.abs(rw / rh - target);\n      if (diff < bestDiff) { bestDiff = diff; best = r; }\n    }\n    return best;\n  }\n\n  let aspectRatio;\n  const wh = size.match(/^(\\d+)x(\\d+)$/i);\n  if (wh) {\n    aspectRatio = pickNearestRatio(Number(wh[1]), Number(wh[2]));\n  } else if (/^\\d+:\\d+$/.test(size)) {\n    const [rw, rh] = size.split(\":\").map(Number);\n    aspectRatio = supportedRatios.includes(size) ? size : pickNearestRatio(rw, rh);\n  }\n\n  function estimateRawBytes(dataUrl) {\n    const idx = dataUrl.indexOf(\",\");\n    if (idx < 0) return dataUrl.length;\n    return Math.floor(((dataUrl.length - idx - 1) * 3) / 4);\n  }\n\n  async function compressOneImage(dataUrl, maxEdge, maxBytes, startQ) {\n    if (!dataUrl || typeof dataUrl !== \"string\") return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n\n    const rawBytes = dataUrl.startsWith(\"data:\") ? estimateRawBytes(dataUrl) : Infinity;\n    const img = await new Promise((resolve, reject) => {\n      const el = new Image();\n      el.crossOrigin = \"anonymous\";\n      el.onload = () => resolve(el);\n      el.onerror = () => reject(new Error(\"参考图解码失败\"));\n      el.src = dataUrl;\n    });\n\n    const origW = img.naturalWidth || img.width || 1024;\n    const origH = img.naturalHeight || img.height || 1024;\n    const longest = Math.max(origW, origH);\n\n    if (longest <= maxEdge && rawBytes <= maxBytes && /^data:image\\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl)) {\n      return dataUrl;\n    }\n\n    const scale = longest > maxEdge ? maxEdge / longest : 1;\n    let targetW = Math.max(1, Math.round(origW * scale));\n    let targetH = Math.max(1, Math.round(origH * scale));\n    const canvas = document.createElement(\"canvas\");\n    canvas.width = targetW;\n    canvas.height = targetH;\n    const ctx = canvas.getContext(\"2d\");\n    ctx.fillStyle = \"#ffffff\";\n    ctx.fillRect(0, 0, targetW, targetH);\n    ctx.drawImage(img, 0, 0, targetW, targetH);\n\n    let q = startQ;\n    let outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    let step = 0;\n    while (estimateRawBytes(outUrl) > maxBytes && step < 7) {\n      step++;\n      if (q > 0.6) {\n        q = Math.max(0.55, Number((q - 0.12).toFixed(2)));\n      } else {\n        targetW = Math.max(320, Math.round(targetW * 0.75));\n        targetH = Math.max(320, Math.round(targetH * 0.75));\n        canvas.width = targetW;\n        canvas.height = targetH;\n        const c2 = canvas.getContext(\"2d\");\n        c2.fillStyle = \"#ffffff\";\n        c2.fillRect(0, 0, targetW, targetH);\n        c2.drawImage(img, 0, 0, targetW, targetH);\n      }\n      outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    }\n    return outUrl;\n  }\n\n  const rawList = Array.isArray(images) ? images.filter(Boolean) : [];\n  async function buildPayloads(tier) {\n    const count = Math.max(1, Math.min(14, rawList.length));\n    const is2K = imageSize === \"2K\";\n    const totalBudget = tier === \"compact\"\n      ? 1000 * 1024\n      : is2K\n        ? (count > 6 ? 4800 * 1024 : count > 2 ? 3600 * 1024 : 2600 * 1024)\n        : (count > 6 ? 3200 * 1024 : count > 2 ? 2000 * 1024 : 1100 * 1024);\n    const perMaxBytes = tier === \"compact\"\n      ? Math.max(70 * 1024, Math.floor(totalBudget / count))\n      : Math.max(160 * 1024, Math.min(is2K ? 1850 * 1024 : 580 * 1024, Math.floor(totalBudget / count)));\n    const maxEdge = tier === \"compact\"\n      ? (count <= 2 ? 1024 : count <= 6 ? 768 : 640)\n      : is2K\n        ? (count <= 2 ? 2048 : count <= 6 ? 1536 : 1200)\n        : (count <= 2 ? 1200 : count <= 6 ? 1024 : 896);\n    const startQ = tier === \"compact\" ? 0.74 : (is2K ? (count > 6 ? 0.86 : 0.92) : (count > 6 ? 0.80 : 0.82));\n\n    // fabricHiResLockV549: preserve 2048px/0.92 detail on Hero Product (#1) & Swatch so corduroy/chenille weave is never crushed!\n    const prepared = await Promise.all(\n      rawList.slice(0, 14).map((u, idx) => {\n        const hiResFabric = tier !== \"compact\" && ((idx === 0 && count <= 6) || (idx === 1 && count <= 4));\n        return compressOneImage(\n          u,\n          hiResFabric ? Math.max(maxEdge, 2048) : maxEdge,\n          hiResFabric ? Math.max(perMaxBytes, 1650 * 1024) : perMaxBytes,\n          hiResFabric ? Math.max(startQ, 0.92) : startQ\n        );\n      })\n    );\n    function cleanImagePrompt(rawP) {\n      let s = String(rawP || \"\").trim();\n      s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\\s\\S]*?精准提示词。\\s*/g, \"\");\n      s = s.replace(/^参考图片编号：[^\\n]*\\s*/gm, \"\");\n      s = s.replace(/^【文本\\d+】\\s*/gm, \"\");\n      if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_DIM_TO_PROMPT__ === \"function\") {\n        s = window.__AMZSSA_APPLY_DIM_TO_PROMPT__(s, \"image\");\n      }\n      if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ === \"function\") {\n        s = window.__AMZSSA_APPLY_CHAR_TO_PROMPT__(s, \"image\");\n      }\n      if (isProMode && s && !/Hasselblad X2D|Ultra-high 2K micro-texture fidelity/i.test(s)) {\n        const isWb = /#ffffff|pure\\s+(?:seamless\\s+)?white\\s+background|isolated\\s+on\\s+(?:pure\\s+)?white|纯白底|纯白色背景/i.test(s);\n        s += isWb\n          ? \" Commercial medium-format studio packshot (Hasselblad X2D 100MP, crisp tactile upholstery weave, natural fine fabric fibers, gentle soft floor contact shadow on pure #FFFFFF white background, zero plastic smoothing).\"\n          : \" Commercial medium-format architectural photography (Hasselblad X2D / Phase One IQ4 100MP, 50mm f/5.6, ISO 100). Ultra-high 2K micro-texture fidelity: crisp tactile upholstery weave, authentic seam stitching and fabric nap on the furniture; realistic high-pile plush wool rug with visible individual yarn fibers; authentic linen curtains, matte plaster walls, natural oak grain pores, museum-grade textured canvas wall art with crisp frame depth; physically accurate multi-layered ambient-occlusion floor contact shadows and soft natural window daylight falloff; zero waxy plastic AI smoothing.\";\n      }\n      return s.trim();\n    }\n    const safePrompt = cleanImagePrompt(prompt) || \"Commercial studio photograph of the exact sofa from the reference image on a clean white background.\";\n    const parts = [{ text: safePrompt }];\n    for (const dataUrl of prepared) {\n      const m = String(dataUrl || \"\").match(/^data:([^;]+);base64,(.*)$/s);\n      if (m) {\n        parts.push({ inline_data: { mime_type: m[1], data: m[2].replace(/\\s+/g, \"\") } });\n      }\n    }\n    return { parts };\n  }\n\n  function getStatus(err) {\n    if (!err) return 0;\n    if (err.response && Number(err.response.status)) return Number(err.response.status);\n    if (Number(err.status)) return Number(err.status);\n    const m = String(err.message || err).match(/\\bstatus code (\\d{3})\\b/i);\n    return m ? Number(m[1]) : 0;\n  }\n  function is413(err) {\n    return getStatus(err) === 413 || /\\b413\\b|entity too large|payload too large|content too large/i.test(String((err && err.message) || err));\n  }\n  function isUserAbort(err) {\n    return Boolean(signal && signal.aborted) && Boolean(err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\"));\n  }\n\n  function extractNative(data) {\n    const urls = [];\n    for (const c of (data && data.candidates) || []) {\n      for (const p of (c.content && c.content.parts) || []) {\n        const img = p.inlineData || p.inline_data;\n        if (img && img.data) {\n          urls.push(\"data:\" + (img.mimeType || img.mime_type || \"image/png\") + \";base64,\" + img.data);\n        }\n      }\n    }\n    return urls;\n  }\n\n  const candidates = resolveCandidateBases();\n  const token = apiKey || \"amzssa-studio-local\";\n  const activeFabricSku =\n    typeof window !== \"undefined\" && typeof window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__ === \"function\"\n      ? String(window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__() || \"\").trim()\n      : \"\";\n  const headers = {\n    \"Content-Type\": \"application/json\",\n    Authorization: \"Bearer \" + token,\n    \"x-goog-api-key\": token,\n  };\n  if (activeFabricSku) headers[\"X-AMZSSA-Fabric-Sku\"] = activeFabricSku;\n\n  async function postNativeWithTimeout(targetModel, parts, sizeToUse, timeoutMs) {\n    const imageConfig = {};\n    if (sizeToUse) imageConfig.imageSize = sizeToUse;\n    if (aspectRatio) imageConfig.aspectRatio = aspectRatio;\n    const generationConfig = { responseModalities: [\"TEXT\", \"IMAGE\"] };\n    if (Object.keys(imageConfig).length) generationConfig.imageConfig = imageConfig;\n\n    const ac = new AbortController();\n    const onParentAbort = () => ac.abort();\n    if (signal) {\n      if (signal.aborted) ac.abort();\n      else signal.addEventListener(\"abort\", onParentAbort, { once: true });\n    }\n    const timer = setTimeout(() => ac.abort(), timeoutMs);\n    try {\n      let lastErr = null;\n      for (const base of candidates) {\n        try {\n          const data = await request({\n            method: \"post\",\n            url: base + \"/v1beta/models/\" + targetModel + \":generateContent\",\n            headers,\n            signal: ac.signal,\n            data: { contents: [{ role: \"user\", parts }], generationConfig },\n          });\n          const urls = extractNative(data);\n          if (urls.length) return urls;\n          lastErr = new Error(\"模型未返回图片数据\");\n        } catch (err) {\n          if (isUserAbort(err)) throw err;\n          const st = getStatus(err);\n          if (st >= 400 && st < 500 && st !== 404 && st !== 408 && st !== 429 && st !== 451) throw err;\n          lastErr = err;\n        }\n      }\n      throw lastErr || new Error(\"生图网关连接失败\");\n    } finally {\n      clearTimeout(timer);\n      if (signal) signal.removeEventListener(\"abort\", onParentAbort);\n    }\n  }\n\n  const normalizedReq =\n    !model || model === \"gemini-nano-banana-3\" || model === \"flow-nano-banana-free\" || model === \"nano-banana-3-free\"\n      ? (isProMode ? \"gemini-3-pro-image-preview\" : \"gemini-3.1-flash-image-preview\")\n      : model;\n  const modelChain = (\n    isProMode\n      ? [\"gemini-3-pro-image-preview\", \"gemini-3.1-flash-image-preview\", normalizedReq, \"gemini-nano-banana-2.1\"]\n      : [normalizedReq, \"gemini-3.1-flash-image-preview\", \"gemini-3-pro-image-preview\", \"gemini-nano-banana-2.1\"]\n  ).filter((m, idx, arr) => m && arr.indexOf(m) === idx);\n\n  async function runViaFlowLastResort(compactPrompt) {\n    const flowOrigins = [];\n    const addF = (u) => {\n      const c = String(u || \"\").replace(/\\/+$/, \"\");\n      if (c && !flowOrigins.includes(c)) flowOrigins.push(c);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin && /^https?:\\/\\//i.test(window.location.origin)) {\n      addF(window.location.origin + \"/api/amzssa/proxy/flow\");\n    }\n    addF(\"http://127.0.0.1:3000/api/amzssa/proxy/flow\");\n    const flowHeaders = {\n      \"Content-Type\": \"application/json\",\n      Authorization: \"Bearer amzssa-flow-local\",\n    };\n    const preparedRefs = await Promise.all(rawList.slice(0, 3).map((u) => compressOneImage(u, 1536, 900 * 1024, 0.86)));\n    let activeBase = flowOrigins[0];\n    let subResp = null;\n    for (const base of flowOrigins) {\n      try {\n        subResp = await request({\n          method: \"post\",\n          url: base + \"/v1/flow/submit\",\n          headers: flowHeaders,\n          signal,\n          data: {\n            model: \"nano-banana-3-free\",\n            type: \"image\",\n            download_quality: imageSize === \"2K\" ? \"upscaled\" : \"original\",\n            prompt: compactPrompt,\n            images: preparedRefs,\n            ratio: aspectRatio || \"1:1\",\n          },\n        });\n        activeBase = base;\n        break;\n      } catch (e) {\n        if (isUserAbort(e)) throw e;\n      }\n    }\n    if (!subResp || !subResp.job_id) throw new Error(\"Flow 备用通道未返回任务 ID\");\n    let pollErrs = 0;\n    for (let tick = 0; tick < 36; tick++) {\n      if (signal && signal.aborted) throw new DOMException(\"已取消生图\", \"AbortError\");\n      let stResp = null;\n      try {\n        stResp = await request({\n          method: \"get\",\n          url: activeBase + \"/v1/flow/jobs/\" + encodeURIComponent(subResp.job_id),\n          headers: flowHeaders,\n          signal,\n        });\n        pollErrs = 0;\n      } catch (pErr) {\n        if (isUserAbort(pErr)) throw pErr;\n        pollErrs++;\n        if (pollErrs > 8) throw pErr;\n        await new Promise((r) => setTimeout(r, 2500));\n        continue;\n      }\n      if (stResp && stResp.status === \"failed\") throw new Error(stResp.error || \"Google Flow 备用生图失败\");\n      if (stResp && stResp.status === \"done\" && stResp.media_path) {\n        const mediaUrl = activeBase + stResp.media_path + \"&key=amzssa-flow-local\";\n        const r = await fetch(mediaUrl, { signal });\n        if (!r.ok) throw new Error(\"Flow 下载备用图片失败 HTTP \" + r.status);\n        const blob = await r.blob();\n        const dataUrl = await new Promise((resolve, reject) => {\n          const reader = new FileReader();\n          reader.onload = () => resolve(String(reader.result || \"\"));\n          reader.onerror = () => reject(new Error(\"图片编码失败\"));\n          reader.readAsDataURL(blob);\n        });\n        return [dataUrl];\n      }\n      await new Promise((r) => setTimeout(r, 2500));\n    }\n    try {\n      const cancelOrigin = (typeof window !== \"undefined\" && window.location && /^https?:\\/\\//i.test(window.location.origin))\n        ? window.location.origin\n        : \"http://127.0.0.1:3000\";\n      fetch(cancelOrigin + \"/api/amzssa/flow/cancel\", {\n        method: \"POST\",\n        headers: { \"Content-Type\": \"application/json\", Authorization: \"Bearer \" + token },\n        body: JSON.stringify({ job_id: subResp.job_id }),\n      }).catch(() => {});\n    } catch (_) {}\n    throw new Error(\"Google Flow 备用通道等待超时\");\n  }\n\n  async function generateOnce() {\n    let tier = \"normal\";\n    let payloads = await buildPayloads(tier);\n    let lastErr = null;\n\n    // fabricHiResLockV549: ALL product reference-image generations prioritize gemini-3-pro-image-preview to prevent waxy/plastic fabric redraw!\n    const hasProductRefs = rawList.length > 0;\n    const attemptPlan = isProMode\n      ? [\n          { model: \"gemini-3-pro-image-preview\", size: \"2K\", timeout: 125000 },\n          { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 58000 },\n          { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n        ]\n      : hasProductRefs\n        ? [\n            { model: \"gemini-3-pro-image-preview\", size: imageSize === \"2K\" ? \"2K\" : \"1K\", timeout: imageSize === \"2K\" ? 125000 : 58000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n          ]\n        : [\n            { model: modelChain[0] || \"gemini-3.1-flash-image-preview\", size: imageSize, timeout: imageSize === \"2K\" ? 125000 : 42000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 42000 },\n            { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 55000 },\n          ].filter((item, idx, arr) => arr.findIndex((x) => x.model === item.model && x.size === item.size) === idx);\n\n    for (let ai = 0; ai < attemptPlan.length; ai++) {\n      const step = attemptPlan[ai];\n      try {\n        return await postNativeWithTimeout(step.model, payloads.parts, step.size, step.timeout);\n      } catch (err) {\n        if (isUserAbort(err)) throw err;\n        if (is413(err) && tier !== \"compact\") {\n          tier = \"compact\";\n          payloads = await buildPayloads(tier);\n          ai--;\n          continue;\n        }\n        const st = getStatus(err);\n        if (st === 400 && step.size) {\n          try {\n            return await postNativeWithTimeout(step.model, payloads.parts, \"\", 45000);\n          } catch (err2) {\n            if (isUserAbort(err2)) throw err2;\n            lastErr = err2;\n            continue;\n          }\n        }\n        lastErr = err;\n      }\n    }\n    // Last-resort automatic failover to Google Flow 0-credit channel when AMZSSA fails across all attempts\n    if (rawList.length <= 3) {\n      try {\n        const textPart = payloads.parts.find((p) => p && typeof p.text === \"string\");\n        return await runViaFlowLastResort((textPart && textPart.text) || String(prompt || \"\").trim());\n      } catch (flowErr) {\n        if (isUserAbort(flowErr)) throw flowErr;\n      }\n    }\n    throw lastErr || new Error(\"全部生图通道繁忙，请稍候 5 秒重试\");\n  }\n\n  const allUrls = [];\n  for (let i = 0; i < n; i++) {\n    const batch = await generateOnce();\n    for (const u of batch) {\n      allUrls.push(u);\n      if (allUrls.length >= n) break;\n    }\n    if (allUrls.length >= n) break;\n  }\n  return allUrls;\n}\n\nreturn await generateImage({ prompt, images, params, model, baseUrl, apiKey, request, signal });\n"
          }
        ]
      },
      {
        "id": "amzssa-google-flow",
        "name": "Google Flow · 可选本地视频/生图桥接池",
        "apiFormat": "openai",
        "baseUrl": "http://127.0.0.1:8788",
        "apiKey": "amzssa-flow-local",
        "models": [
          {
            "name": "flow-omni-1.2-flash",
            "capability": "video",
            "script": "/**\n * 卖家互助团 Google Flow 共享积分池视频适配器（局域网零配置自适应 v5）\n */\nasync function generateFlowVideo({ prompt, images, params, model, baseUrl, apiKey, request, sleep, signal }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:8788\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin && /^https?:\\/\\//i.test(window.location.origin)) {\n      add(window.location.origin + \"/api/amzssa/proxy/flow\");\n    }\n    if (typeof window !== \"undefined\" && window.location && window.location.hostname) {\n      const host = window.location.hostname;\n      if (host && host !== \"localhost\" && host !== \"127.0.0.1\" && host !== \"::1\") {\n        add(\"http://\" + host + \":8788\");\n      }\n    }\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/flow\");\n    add(configured);\n    if (typeof window !== \"undefined\" && window.location && (window.location.hostname === \"localhost\" || window.location.hostname === \"127.0.0.1\")) {\n      add(\"http://127.0.0.1:8788\");\n    }\n    return list;\n  }\n\n  const headers = { \"Content-Type\": \"application/json\" };\n  if (apiKey) headers.Authorization = \"Bearer \" + apiKey;\n\n  async function maybeShrink(dataUrl) {\n    if (!dataUrl || typeof dataUrl !== \"string\" || !dataUrl.startsWith(\"data:\")) return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n    if (dataUrl.length < 1800000) return dataUrl;\n    try {\n      const img = await new Promise((resolve, reject) => {\n        const el = new Image();\n        el.crossOrigin = \"anonymous\";\n        el.onload = () => resolve(el);\n        el.onerror = () => reject(new Error(\"参考图加载失败\"));\n        el.src = dataUrl;\n      });\n      const longest = Math.max(img.naturalWidth || 1024, img.naturalHeight || 1024);\n      const scale = longest > 1920 ? 1920 / longest : 1;\n      const canvas = document.createElement(\"canvas\");\n      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1024) * scale));\n      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1024) * scale));\n      const ctx = canvas.getContext(\"2d\");\n      ctx.fillStyle = \"#ffffff\";\n      ctx.fillRect(0, 0, canvas.width, canvas.height);\n      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);\n      return canvas.toDataURL(\"image/jpeg\", 0.88);\n    } catch (_) {\n      return dataUrl;\n    }\n  }\n\n  function resolveVideoAspect(rawR, rawS) {\n    const r = String(rawR || \"\").trim().toLowerCase();\n    if (r === \"9:16\" || r === \"portrait\" || r === \"3:4\" || r === \"2:3\" || r === \"4:5\" || r === \"tall\") return \"9:16\";\n    if (r === \"16:9\" || r === \"landscape\" || r === \"4:3\" || r === \"3:2\" || r === \"21:9\" || r === \"widescreen\") return \"16:9\";\n    const wh = String(rawS || \"\").trim().match(/^(\\d+)x(\\d+)$/i);\n    if (wh && Number(wh[2]) > Number(wh[1])) return \"9:16\";\n    return \"16:9\";\n  }\n  const finalRatio = resolveVideoAspect(params && (params.ratio || params.aspectRatio), params && params.size);\n\n  async function fitEndFrameToTargetAspect(endUrl, targetRatio, startUrl) {\n    if (!endUrl || typeof endUrl !== \"string\" || !endUrl.startsWith(\"data:image/\")) return endUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return endUrl;\n    try {\n      const loadImg = (src) =>\n        new Promise((resolve, reject) => {\n          const el = new Image();\n          el.crossOrigin = \"anonymous\";\n          el.onload = () => resolve(el);\n          el.onerror = () => reject(new Error(\"img decode fail\"));\n          el.src = src;\n        });\n      const endImg = await loadImg(endUrl);\n      const ew = endImg.naturalWidth || 1024;\n      const eh = endImg.naturalHeight || 1024;\n      const isMismatch =\n        (targetRatio === \"9:16\" && ew > eh * 1.05) ||\n        (targetRatio === \"16:9\" && eh > ew * 1.05);\n      if (!isMismatch) return endUrl;\n      const cw = targetRatio === \"9:16\" ? 1080 : 1920;\n      const ch = targetRatio === \"9:16\" ? 1920 : 1080;\n      const canvas = document.createElement(\"canvas\");\n      canvas.width = cw;\n      canvas.height = ch;\n      const ctx = canvas.getContext(\"2d\");\n      ctx.fillStyle = \"#ece6de\";\n      ctx.fillRect(0, 0, cw, ch);\n      if (startUrl && startUrl.startsWith(\"data:image/\")) {\n        try {\n          const stImg = await loadImg(startUrl);\n          ctx.save();\n          ctx.filter = \"blur(28px) brightness(0.96)\";\n          const sc = Math.max(cw / (stImg.naturalWidth || cw), ch / (stImg.naturalHeight || ch));\n          const sw = (stImg.naturalWidth || cw) * sc;\n          const sh = (stImg.naturalHeight || ch) * sc;\n          ctx.drawImage(stImg, (cw - sw) / 2, (ch - sh) / 2, sw, sh);\n          ctx.restore();\n        } catch (_) {}\n      }\n      const padX = Math.round(cw * 0.05);\n      const padY = Math.round(ch * 0.06);\n      const maxW = cw - padX * 2;\n      const maxH = ch - padY * 2;\n      const scale = Math.min(maxW / ew, maxH / eh);\n      const dw = Math.max(1, Math.round(ew * scale));\n      const dh = Math.max(1, Math.round(eh * scale));\n      ctx.drawImage(endImg, Math.round((cw - dw) / 2), Math.round((ch - dh) / 2), dw, dh);\n      return canvas.toDataURL(\"image/jpeg\", 0.9);\n    } catch (_) {\n      return endUrl;\n    }\n  }\n\n  const rawImgs = Array.isArray(images) ? images.filter(Boolean).slice(0, 3) : [];\n  const preparedImages = await Promise.all(rawImgs.map(maybeShrink));\n  if (((params && params.mode) || \"frames\") !== \"reference\" && preparedImages.length === 2) {\n    preparedImages[1] = await fitEndFrameToTargetAspect(preparedImages[1], finalRatio, preparedImages[0]);\n  }\n  function cleanVideoPrompt(rawP) {\n    let s = String(rawP || \"\").trim();\n    const fences = [...s.matchAll(/```(?:prompt|text|english|en)?\\s*\\r?\\n([\\s\\S]*?)```/gi)];\n    const bestFence = fences.map((m) => String(m[1] || \"\").trim()).find((b) => b.length >= 60);\n    if (bestFence) s = bestFence;\n    s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\\s\\S]*?精准提示词。\\s*/g, \"\");\n    s = s.replace(/^参考图片(?:编号)?[：:][^\\n]*\\s*/gm, \"\");\n    s = s.replace(/^任务说明[：:]\\s*/gm, \"\");\n    s = s.replace(/^#{1,6}\\s+.*$/gm, \"\");\n    s = s.replace(/^\\|.*\\|$/gm, \"\");\n    const parts = s.split(/\\n*【文本\\d+】\\n*/).map((x) => x.trim()).filter(Boolean);\n    if (parts.length >= 2) {\n      const dedup = [];\n      for (const p of parts) {\n        if (!dedup.some((ex) => ex === p || ex.includes(p) || p.includes(ex))) {\n          dedup.push(p);\n        } else if (dedup.length && p.length > dedup[dedup.length - 1].length) {\n          dedup[dedup.length - 1] = p;\n        }\n      }\n      s = dedup.join(\" \");\n    }\n    s = s.replace(/\\s*\\n+\\s*/g, \" \").replace(/\\s{2,}/g, \" \").trim();\n    s = s.replace(/,?\\s*\\b[3-6]\\s*seconds?\\b\\.?/gi, \"\").trim();\n    if (s.length > 1250) {\n      const cut = s.slice(0, 1250);\n      const lp = Math.max(cut.lastIndexOf(\". \"), cut.lastIndexOf(\"。\"));\n      s = (lp > 650 ? cut.slice(0, lp + 1) : cut).trim();\n    }\n    const isDualFrames = ((params && params.mode) || \"frames\") !== \"reference\" && preparedImages.length === 2;\n    const hasUnboxKeywords =\n      /unbox|vacuum|compressed\\s+roll|plastic\\s+(?:wrap|film)|decompress|bloom|unfurl|inflates?\\b|expands?\\b|shipping\\s+box|cardboard\\s+box|ecommerce product showcase|拆箱|开箱|包装开箱状态|真空卷|纸箱|回弹|膨胀|绽放|像花一样/i.test(s);\n    const isUnboxMotion = hasUnboxKeywords;\n    if (isUnboxMotion) {\n      // Strip contradictory static-object rules that fight compressed-roll -> full-sofa blooming expansion!\n      s = s\n        .replace(/FIXED\\s+PRODUCT\\s+RULE[:：\\s]*(?:Fixed\\s+product\\s+rule[:：\\s]*)?[^.\\n。]*(?:completely\\s+unchanged|never\\s+changes?\\s+shape|remains\\s+unchanged)[^.\\n。]*[.。]?/gi, \"\")\n        .replace(/\\bIt\\s+never\\s+changes?\\s+shape[^.\\n。]*[.。]?/gi, \"\")\n        .replace(/\\bThe\\s+AMZSSA\\s+sofa\\s+remains\\s+completely\\s+unchanged\\s+in\\s+every\\s+frame[.。]?/gi, \"\")\n        .replace(/\\s{2,}/g, \" \")\n        .trim();\n    }\n    if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_DIM_TO_PROMPT__ === \"function\") {\n      s = window.__AMZSSA_APPLY_DIM_TO_PROMPT__(s, \"video\");\n    }\n    if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ === \"function\") {\n      s = window.__AMZSSA_APPLY_CHAR_TO_PROMPT__(s, \"video\");\n    }\n    if (isDualFrames && s && !/Dual-frame Start-to-End/i.test(s)) {\n      if (hasUnboxKeywords) {\n        s +=\n          \" Dual-frame Start-to-End two-phase unboxing lock: Phase 1 (0%-65%) as the vacuum film opens, the compact roll rapidly bursts, unfurls, and blooms outward radially like a blooming flower with energetic high-resilience foam rebound; Phase 2 (65%-100%) settles crisply into 100% of the EXACT wide low-slung 3D silhouette, authentic width-to-height aspect ratio (ZERO horizontal squashing into a tall boxy cube), exact shallow seam/grid depth (match target End frame surface — NEVER exaggerate into deep sunken pillow-buttons), and exact armrest geometry of the target End frame, preserving expressive human awe/reaction if a person is present.\";\n      } else {\n        s +=\n          \" Dual-frame Start-to-End transition lock: begin seamlessly from the exact opening Start frame and transition naturally with realistic physical motion into the exact target End frame, strictly preserving the furniture's authentic 3D proportions, cushion geometry, fabric texture, and color.\";\n      }\n    }\n    if (\n      s &&\n      !/wardrobe continuity lock/i.test(s) &&\n      (isDualFrames || /\\b(woman|man|person|girl|host|actor|she|her|he|his|reaction|shock|amaz)\\b/i.test(s))\n    ) {\n      s +=\n        \" Character & wardrobe continuity lock: keep any human subject 100% identical from the first frame through the final frame — exact same face, hairstyle, and exact same top & bottom clothing colors, neckline, and sleeve length in every second with zero outfit morphing or face swap.\";\n    }\n    if (s && !/zero mid-clip freeze/i.test(s)) {\n      s += \" Continuous steady camera progression and natural physical subject motion sustained evenly across the full clip from second 0.0 through the very final frame, with zero mid-clip freeze or static hold.\";\n    }\n    if (s.length > 2200) {\n      s = s.slice(0, 2200).trim();\n    }\n    return s;\n  }\n  const rawDur = Number((params && (params.seconds || params.duration)) || 8) || 8;\n  const finalDur = Math.max(4, Math.min(60, Math.round(rawDur)));\n  const estSegments = Math.max(1, Math.ceil(finalDur / 15));\n  const payload = {\n    model: model || \"flow-omni-1.2-flash\",\n    type: \"video\",\n    prompt: cleanVideoPrompt(prompt),\n    raw_prompt: String(prompt || \"\").trim().slice(0, 1000),\n    mode: (params && params.mode) || \"frames\",\n    images: preparedImages,\n    ratio: finalRatio,\n    aspect_ratio: finalRatio,\n    size: (params && params.size) || \"\",\n    duration: finalDur,\n    quality: (params && params.quality) || \"\",\n    resolution: (params && params.resolution) || \"\",\n  };\n\n  const candidates = resolveCandidateBases();\n  let activeBase = candidates[0];\n  let submitResp = null;\n  let lastErr = null;\n  for (const cand of candidates) {\n    try {\n      submitResp = await request({\n        method: \"post\",\n        url: cand + \"/v1/flow/submit\",\n        headers,\n        signal,\n        data: payload,\n      });\n      activeBase = cand;\n      lastErr = null;\n      break;\n    } catch (err) {\n      if (err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\")) throw err;\n      const status = (err && err.response && Number(err.response.status)) || (err && Number(err.status)) || 0;\n      if (status >= 400 && status < 500) throw err;\n      lastErr = err;\n    }\n  }\n  if (!submitResp) {\n    const msg = (lastErr && lastErr.message) || String(lastErr || \"网络不可达\");\n    throw new Error(\"无法连接局域网 Flow 共享视频网关（已尝试 \" + candidates.join(\" / \") + \"）。详情：\" + msg);\n  }\n\n  const jobId = submitResp && submitResp.job_id;\n  if (!jobId) throw new Error((submitResp && submitResp.error) || \"Flow 网关未返回有效任务 ID\");\n\n  function publishLiveJob(info) {\n    if (typeof window === \"undefined\") return;\n    window.__AMZSSA_FLOW_LIVE_JOBS__ = window.__AMZSSA_FLOW_LIVE_JOBS__ || {};\n    if (!info) {\n      delete window.__AMZSSA_FLOW_LIVE_JOBS__[jobId];\n    } else {\n      window.__AMZSSA_FLOW_LIVE_JOBS__[jobId] = Object.assign({ jobId, ratio: finalRatio, updatedAt: Date.now() }, info);\n    }\n    try {\n      window.dispatchEvent(new CustomEvent(\"amzssa-flow-progress\", { detail: info || { jobId, done: true } }));\n    } catch (_) {}\n  }\n\n  publishLiveJob({\n    status: submitResp.status || \"queued\",\n    queuePosition: submitResp.status === \"running\" ? 0 : 1,\n    segmentIndex: 1,\n    segmentTotal: Number(submitResp.segments) || estSegments,\n    totalDuration: finalDur,\n    deduplicated: Boolean(submitResp.deduplicated),\n  });\n\n  if (params && params.__amzssaAsyncSubmit) {\n    // v550InstantVideoLog: non-blocking 0.5s submit returns job handle immediately for instant left-sidebar logging\n    return {\n      amzssaAsyncJobId: jobId,\n      activeBase,\n      candidates,\n      apiKey: apiKey || \"\",\n      finalRatio,\n      finalDur,\n      segmentTotal: Number(submitResp.segments) || estSegments,\n    };\n  }\n\n  let queuedTicks = 0;\n  let runningTicks = 0;\n  let consecutivePollErrors = 0;\n  const maxRunningTicks = 135 * Math.max(1, Number(submitResp.segments) || estSegments);\n  try {\n    while (queuedTicks <= 450 && runningTicks <= maxRunningTicks) {\n      if (signal && signal.aborted) throw new DOMException(\"已取消 Flow 视频生成\", \"AbortError\");\n      let statusResp = null;\n      try {\n        statusResp = await request({\n          method: \"get\",\n          url: activeBase + \"/v1/flow/jobs/\" + encodeURIComponent(jobId),\n          headers,\n          signal,\n        });\n        consecutivePollErrors = 0;\n      } catch (pollErr) {\n        if (signal && signal.aborted) throw new DOMException(\"已取消 Flow 视频生成\", \"AbortError\");\n        if (pollErr && (pollErr.name === \"AbortError\" || pollErr.code === \"ERR_CANCELED\")) throw pollErr;\n        const stCode = (pollErr && pollErr.response && Number(pollErr.response.status)) || (pollErr && Number(pollErr.status)) || 0;\n        if (stCode === 401 || stCode === 403 || stCode === 404) throw pollErr;\n        consecutivePollErrors++;\n        const detailMsg =\n          (pollErr && pollErr.response && pollErr.response.data && pollErr.response.data.error) ||\n          (pollErr && pollErr.message) ||\n          \"\";\n        if (consecutivePollErrors > 15) {\n          throw new Error(\n            \"轮询主机视频状态连续断连（约 60 秒）\" +\n              (detailMsg ? \"：\" + String(detailMsg).slice(0, 140) : \"\") +\n              \"，请点顶部「Flow视频」查看是否已在后台生成完成\"\n          );\n        }\n        if (candidates.length > 1) {\n          const curIdx = candidates.indexOf(activeBase);\n          activeBase = candidates[(curIdx + 1) % candidates.length];\n        }\n        await sleep(4000);\n        continue;\n      }\n      if (statusResp && statusResp.status === \"failed\") {\n        throw new Error(statusResp.error || \"Google Flow 视频生成失败\");\n      }\n      if (statusResp && statusResp.status === \"done\" && statusResp.media_path) {\n        publishLiveJob({ status: \"downloading\", progress: \"100%\", segmentTotal: Number(submitResp.segments) || estSegments, totalDuration: finalDur });\n        const dlBases = [activeBase].concat(candidates.filter((b) => b !== activeBase));\n        let lastUrl = activeBase + statusResp.media_path + (apiKey ? \"&key=\" + encodeURIComponent(apiKey) : \"\");\n        for (const db of dlBases) {\n          const mediaUrl = db + statusResp.media_path + (apiKey ? \"&key=\" + encodeURIComponent(apiKey) : \"\");\n          lastUrl = mediaUrl;\n          try {\n            const res = await fetch(mediaUrl, { signal });\n            if (res.ok) return { blob: await res.blob() };\n          } catch (_) {}\n        }\n        return { url: lastUrl };\n      }\n      const stName = (statusResp && statusResp.status) || \"queued\";\n      if (stName === \"queued\") queuedTicks++;\n      else runningTicks++;\n      publishLiveJob({\n        status: stName,\n        queuePosition: Number(statusResp && statusResp.queue_position) || 0,\n        runningCount: Number(statusResp && statusResp.running_count) || 0,\n        queuedCount: Number(statusResp && statusResp.queued_count) || 0,\n        progress: (statusResp && statusResp.progress) || \"\",\n        activeProgress: (statusResp && statusResp.active_progress) || \"\",\n        estimatedWaitSec: Number(statusResp && statusResp.estimated_wait_sec) || 0,\n        segmentIndex: Number(statusResp && statusResp.segment_index) || 0,\n        segmentTotal: Number(statusResp && statusResp.segment_total) || Number(submitResp.segments) || estSegments,\n        totalDuration: finalDur,\n        pacing: (statusResp && statusResp.pacing) || null,\n      });\n      await sleep(4000);\n    }\n    throw new Error(\"Google Flow 视频排队或渲染超时（请点顶部「Flow视频」查看队列或找回已出成片）\");\n  } finally {\n    publishLiveJob(null);\n  }\n}\n\nreturn await generateFlowVideo({ prompt, images, params, model, baseUrl, apiKey, request, sleep, signal });\n"
          },
          {
            "name": "flow-veo-3.1-lite",
            "capability": "video",
            "script": "/**\n * 卖家互助团 Google Flow 共享积分池视频适配器（局域网零配置自适应 v5）\n */\nasync function generateFlowVideo({ prompt, images, params, model, baseUrl, apiKey, request, sleep, signal }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:8788\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin && /^https?:\\/\\//i.test(window.location.origin)) {\n      add(window.location.origin + \"/api/amzssa/proxy/flow\");\n    }\n    if (typeof window !== \"undefined\" && window.location && window.location.hostname) {\n      const host = window.location.hostname;\n      if (host && host !== \"localhost\" && host !== \"127.0.0.1\" && host !== \"::1\") {\n        add(\"http://\" + host + \":8788\");\n      }\n    }\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/flow\");\n    add(configured);\n    if (typeof window !== \"undefined\" && window.location && (window.location.hostname === \"localhost\" || window.location.hostname === \"127.0.0.1\")) {\n      add(\"http://127.0.0.1:8788\");\n    }\n    return list;\n  }\n\n  const headers = { \"Content-Type\": \"application/json\" };\n  if (apiKey) headers.Authorization = \"Bearer \" + apiKey;\n\n  async function maybeShrink(dataUrl) {\n    if (!dataUrl || typeof dataUrl !== \"string\" || !dataUrl.startsWith(\"data:\")) return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n    if (dataUrl.length < 1800000) return dataUrl;\n    try {\n      const img = await new Promise((resolve, reject) => {\n        const el = new Image();\n        el.crossOrigin = \"anonymous\";\n        el.onload = () => resolve(el);\n        el.onerror = () => reject(new Error(\"参考图加载失败\"));\n        el.src = dataUrl;\n      });\n      const longest = Math.max(img.naturalWidth || 1024, img.naturalHeight || 1024);\n      const scale = longest > 1920 ? 1920 / longest : 1;\n      const canvas = document.createElement(\"canvas\");\n      canvas.width = Math.max(1, Math.round((img.naturalWidth || 1024) * scale));\n      canvas.height = Math.max(1, Math.round((img.naturalHeight || 1024) * scale));\n      const ctx = canvas.getContext(\"2d\");\n      ctx.fillStyle = \"#ffffff\";\n      ctx.fillRect(0, 0, canvas.width, canvas.height);\n      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);\n      return canvas.toDataURL(\"image/jpeg\", 0.88);\n    } catch (_) {\n      return dataUrl;\n    }\n  }\n\n  function resolveVideoAspect(rawR, rawS) {\n    const r = String(rawR || \"\").trim().toLowerCase();\n    if (r === \"9:16\" || r === \"portrait\" || r === \"3:4\" || r === \"2:3\" || r === \"4:5\" || r === \"tall\") return \"9:16\";\n    if (r === \"16:9\" || r === \"landscape\" || r === \"4:3\" || r === \"3:2\" || r === \"21:9\" || r === \"widescreen\") return \"16:9\";\n    const wh = String(rawS || \"\").trim().match(/^(\\d+)x(\\d+)$/i);\n    if (wh && Number(wh[2]) > Number(wh[1])) return \"9:16\";\n    return \"16:9\";\n  }\n  const finalRatio = resolveVideoAspect(params && (params.ratio || params.aspectRatio), params && params.size);\n\n  async function fitEndFrameToTargetAspect(endUrl, targetRatio, startUrl) {\n    if (!endUrl || typeof endUrl !== \"string\" || !endUrl.startsWith(\"data:image/\")) return endUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return endUrl;\n    try {\n      const loadImg = (src) =>\n        new Promise((resolve, reject) => {\n          const el = new Image();\n          el.crossOrigin = \"anonymous\";\n          el.onload = () => resolve(el);\n          el.onerror = () => reject(new Error(\"img decode fail\"));\n          el.src = src;\n        });\n      const endImg = await loadImg(endUrl);\n      const ew = endImg.naturalWidth || 1024;\n      const eh = endImg.naturalHeight || 1024;\n      const isMismatch =\n        (targetRatio === \"9:16\" && ew > eh * 1.05) ||\n        (targetRatio === \"16:9\" && eh > ew * 1.05);\n      if (!isMismatch) return endUrl;\n      const cw = targetRatio === \"9:16\" ? 1080 : 1920;\n      const ch = targetRatio === \"9:16\" ? 1920 : 1080;\n      const canvas = document.createElement(\"canvas\");\n      canvas.width = cw;\n      canvas.height = ch;\n      const ctx = canvas.getContext(\"2d\");\n      ctx.fillStyle = \"#ece6de\";\n      ctx.fillRect(0, 0, cw, ch);\n      if (startUrl && startUrl.startsWith(\"data:image/\")) {\n        try {\n          const stImg = await loadImg(startUrl);\n          ctx.save();\n          ctx.filter = \"blur(28px) brightness(0.96)\";\n          const sc = Math.max(cw / (stImg.naturalWidth || cw), ch / (stImg.naturalHeight || ch));\n          const sw = (stImg.naturalWidth || cw) * sc;\n          const sh = (stImg.naturalHeight || ch) * sc;\n          ctx.drawImage(stImg, (cw - sw) / 2, (ch - sh) / 2, sw, sh);\n          ctx.restore();\n        } catch (_) {}\n      }\n      const padX = Math.round(cw * 0.05);\n      const padY = Math.round(ch * 0.06);\n      const maxW = cw - padX * 2;\n      const maxH = ch - padY * 2;\n      const scale = Math.min(maxW / ew, maxH / eh);\n      const dw = Math.max(1, Math.round(ew * scale));\n      const dh = Math.max(1, Math.round(eh * scale));\n      ctx.drawImage(endImg, Math.round((cw - dw) / 2), Math.round((ch - dh) / 2), dw, dh);\n      return canvas.toDataURL(\"image/jpeg\", 0.9);\n    } catch (_) {\n      return endUrl;\n    }\n  }\n\n  const rawImgs = Array.isArray(images) ? images.filter(Boolean).slice(0, 3) : [];\n  const preparedImages = await Promise.all(rawImgs.map(maybeShrink));\n  if (((params && params.mode) || \"frames\") !== \"reference\" && preparedImages.length === 2) {\n    preparedImages[1] = await fitEndFrameToTargetAspect(preparedImages[1], finalRatio, preparedImages[0]);\n  }\n  function cleanVideoPrompt(rawP) {\n    let s = String(rawP || \"\").trim();\n    const fences = [...s.matchAll(/```(?:prompt|text|english|en)?\\s*\\r?\\n([\\s\\S]*?)```/gi)];\n    const bestFence = fences.map((m) => String(m[1] || \"\").trim()).find((b) => b.length >= 60);\n    if (bestFence) s = bestFence;\n    s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\\s\\S]*?精准提示词。\\s*/g, \"\");\n    s = s.replace(/^参考图片(?:编号)?[：:][^\\n]*\\s*/gm, \"\");\n    s = s.replace(/^任务说明[：:]\\s*/gm, \"\");\n    s = s.replace(/^#{1,6}\\s+.*$/gm, \"\");\n    s = s.replace(/^\\|.*\\|$/gm, \"\");\n    const parts = s.split(/\\n*【文本\\d+】\\n*/).map((x) => x.trim()).filter(Boolean);\n    if (parts.length >= 2) {\n      const dedup = [];\n      for (const p of parts) {\n        if (!dedup.some((ex) => ex === p || ex.includes(p) || p.includes(ex))) {\n          dedup.push(p);\n        } else if (dedup.length && p.length > dedup[dedup.length - 1].length) {\n          dedup[dedup.length - 1] = p;\n        }\n      }\n      s = dedup.join(\" \");\n    }\n    s = s.replace(/\\s*\\n+\\s*/g, \" \").replace(/\\s{2,}/g, \" \").trim();\n    s = s.replace(/,?\\s*\\b[3-6]\\s*seconds?\\b\\.?/gi, \"\").trim();\n    if (s.length > 1250) {\n      const cut = s.slice(0, 1250);\n      const lp = Math.max(cut.lastIndexOf(\". \"), cut.lastIndexOf(\"。\"));\n      s = (lp > 650 ? cut.slice(0, lp + 1) : cut).trim();\n    }\n    const isDualFrames = ((params && params.mode) || \"frames\") !== \"reference\" && preparedImages.length === 2;\n    const hasUnboxKeywords =\n      /unbox|vacuum|compressed\\s+roll|plastic\\s+(?:wrap|film)|decompress|bloom|unfurl|inflates?\\b|expands?\\b|shipping\\s+box|cardboard\\s+box|ecommerce product showcase|拆箱|开箱|包装开箱状态|真空卷|纸箱|回弹|膨胀|绽放|像花一样/i.test(s);\n    const isUnboxMotion = hasUnboxKeywords;\n    if (isUnboxMotion) {\n      // Strip contradictory static-object rules that fight compressed-roll -> full-sofa blooming expansion!\n      s = s\n        .replace(/FIXED\\s+PRODUCT\\s+RULE[:：\\s]*(?:Fixed\\s+product\\s+rule[:：\\s]*)?[^.\\n。]*(?:completely\\s+unchanged|never\\s+changes?\\s+shape|remains\\s+unchanged)[^.\\n。]*[.。]?/gi, \"\")\n        .replace(/\\bIt\\s+never\\s+changes?\\s+shape[^.\\n。]*[.。]?/gi, \"\")\n        .replace(/\\bThe\\s+AMZSSA\\s+sofa\\s+remains\\s+completely\\s+unchanged\\s+in\\s+every\\s+frame[.。]?/gi, \"\")\n        .replace(/\\s{2,}/g, \" \")\n        .trim();\n    }\n    if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_DIM_TO_PROMPT__ === \"function\") {\n      s = window.__AMZSSA_APPLY_DIM_TO_PROMPT__(s, \"video\");\n    }\n    if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ === \"function\") {\n      s = window.__AMZSSA_APPLY_CHAR_TO_PROMPT__(s, \"video\");\n    }\n    if (isDualFrames && s && !/Dual-frame Start-to-End/i.test(s)) {\n      if (hasUnboxKeywords) {\n        s +=\n          \" Dual-frame Start-to-End two-phase unboxing lock: Phase 1 (0%-65%) as the vacuum film opens, the compact roll rapidly bursts, unfurls, and blooms outward radially like a blooming flower with energetic high-resilience foam rebound; Phase 2 (65%-100%) settles crisply into 100% of the EXACT wide low-slung 3D silhouette, authentic width-to-height aspect ratio (ZERO horizontal squashing into a tall boxy cube), exact shallow seam/grid depth (match target End frame surface — NEVER exaggerate into deep sunken pillow-buttons), and exact armrest geometry of the target End frame, preserving expressive human awe/reaction if a person is present.\";\n      } else {\n        s +=\n          \" Dual-frame Start-to-End transition lock: begin seamlessly from the exact opening Start frame and transition naturally with realistic physical motion into the exact target End frame, strictly preserving the furniture's authentic 3D proportions, cushion geometry, fabric texture, and color.\";\n      }\n    }\n    if (\n      s &&\n      !/wardrobe continuity lock/i.test(s) &&\n      (isDualFrames || /\\b(woman|man|person|girl|host|actor|she|her|he|his|reaction|shock|amaz)\\b/i.test(s))\n    ) {\n      s +=\n        \" Character & wardrobe continuity lock: keep any human subject 100% identical from the first frame through the final frame — exact same face, hairstyle, and exact same top & bottom clothing colors, neckline, and sleeve length in every second with zero outfit morphing or face swap.\";\n    }\n    if (s && !/zero mid-clip freeze/i.test(s)) {\n      s += \" Continuous steady camera progression and natural physical subject motion sustained evenly across the full clip from second 0.0 through the very final frame, with zero mid-clip freeze or static hold.\";\n    }\n    if (s.length > 2200) {\n      s = s.slice(0, 2200).trim();\n    }\n    return s;\n  }\n  const rawDur = Number((params && (params.seconds || params.duration)) || 8) || 8;\n  const finalDur = Math.max(4, Math.min(60, Math.round(rawDur)));\n  const estSegments = Math.max(1, Math.ceil(finalDur / 15));\n  const payload = {\n    model: model || \"flow-omni-1.2-flash\",\n    type: \"video\",\n    prompt: cleanVideoPrompt(prompt),\n    raw_prompt: String(prompt || \"\").trim().slice(0, 1000),\n    mode: (params && params.mode) || \"frames\",\n    images: preparedImages,\n    ratio: finalRatio,\n    aspect_ratio: finalRatio,\n    size: (params && params.size) || \"\",\n    duration: finalDur,\n    quality: (params && params.quality) || \"\",\n    resolution: (params && params.resolution) || \"\",\n  };\n\n  const candidates = resolveCandidateBases();\n  let activeBase = candidates[0];\n  let submitResp = null;\n  let lastErr = null;\n  for (const cand of candidates) {\n    try {\n      submitResp = await request({\n        method: \"post\",\n        url: cand + \"/v1/flow/submit\",\n        headers,\n        signal,\n        data: payload,\n      });\n      activeBase = cand;\n      lastErr = null;\n      break;\n    } catch (err) {\n      if (err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\")) throw err;\n      const status = (err && err.response && Number(err.response.status)) || (err && Number(err.status)) || 0;\n      if (status >= 400 && status < 500) throw err;\n      lastErr = err;\n    }\n  }\n  if (!submitResp) {\n    const msg = (lastErr && lastErr.message) || String(lastErr || \"网络不可达\");\n    throw new Error(\"无法连接局域网 Flow 共享视频网关（已尝试 \" + candidates.join(\" / \") + \"）。详情：\" + msg);\n  }\n\n  const jobId = submitResp && submitResp.job_id;\n  if (!jobId) throw new Error((submitResp && submitResp.error) || \"Flow 网关未返回有效任务 ID\");\n\n  function publishLiveJob(info) {\n    if (typeof window === \"undefined\") return;\n    window.__AMZSSA_FLOW_LIVE_JOBS__ = window.__AMZSSA_FLOW_LIVE_JOBS__ || {};\n    if (!info) {\n      delete window.__AMZSSA_FLOW_LIVE_JOBS__[jobId];\n    } else {\n      window.__AMZSSA_FLOW_LIVE_JOBS__[jobId] = Object.assign({ jobId, ratio: finalRatio, updatedAt: Date.now() }, info);\n    }\n    try {\n      window.dispatchEvent(new CustomEvent(\"amzssa-flow-progress\", { detail: info || { jobId, done: true } }));\n    } catch (_) {}\n  }\n\n  publishLiveJob({\n    status: submitResp.status || \"queued\",\n    queuePosition: submitResp.status === \"running\" ? 0 : 1,\n    segmentIndex: 1,\n    segmentTotal: Number(submitResp.segments) || estSegments,\n    totalDuration: finalDur,\n    deduplicated: Boolean(submitResp.deduplicated),\n  });\n\n  if (params && params.__amzssaAsyncSubmit) {\n    // v550InstantVideoLog: non-blocking 0.5s submit returns job handle immediately for instant left-sidebar logging\n    return {\n      amzssaAsyncJobId: jobId,\n      activeBase,\n      candidates,\n      apiKey: apiKey || \"\",\n      finalRatio,\n      finalDur,\n      segmentTotal: Number(submitResp.segments) || estSegments,\n    };\n  }\n\n  let queuedTicks = 0;\n  let runningTicks = 0;\n  let consecutivePollErrors = 0;\n  const maxRunningTicks = 135 * Math.max(1, Number(submitResp.segments) || estSegments);\n  try {\n    while (queuedTicks <= 450 && runningTicks <= maxRunningTicks) {\n      if (signal && signal.aborted) throw new DOMException(\"已取消 Flow 视频生成\", \"AbortError\");\n      let statusResp = null;\n      try {\n        statusResp = await request({\n          method: \"get\",\n          url: activeBase + \"/v1/flow/jobs/\" + encodeURIComponent(jobId),\n          headers,\n          signal,\n        });\n        consecutivePollErrors = 0;\n      } catch (pollErr) {\n        if (signal && signal.aborted) throw new DOMException(\"已取消 Flow 视频生成\", \"AbortError\");\n        if (pollErr && (pollErr.name === \"AbortError\" || pollErr.code === \"ERR_CANCELED\")) throw pollErr;\n        const stCode = (pollErr && pollErr.response && Number(pollErr.response.status)) || (pollErr && Number(pollErr.status)) || 0;\n        if (stCode === 401 || stCode === 403 || stCode === 404) throw pollErr;\n        consecutivePollErrors++;\n        const detailMsg =\n          (pollErr && pollErr.response && pollErr.response.data && pollErr.response.data.error) ||\n          (pollErr && pollErr.message) ||\n          \"\";\n        if (consecutivePollErrors > 15) {\n          throw new Error(\n            \"轮询主机视频状态连续断连（约 60 秒）\" +\n              (detailMsg ? \"：\" + String(detailMsg).slice(0, 140) : \"\") +\n              \"，请点顶部「Flow视频」查看是否已在后台生成完成\"\n          );\n        }\n        if (candidates.length > 1) {\n          const curIdx = candidates.indexOf(activeBase);\n          activeBase = candidates[(curIdx + 1) % candidates.length];\n        }\n        await sleep(4000);\n        continue;\n      }\n      if (statusResp && statusResp.status === \"failed\") {\n        throw new Error(statusResp.error || \"Google Flow 视频生成失败\");\n      }\n      if (statusResp && statusResp.status === \"done\" && statusResp.media_path) {\n        publishLiveJob({ status: \"downloading\", progress: \"100%\", segmentTotal: Number(submitResp.segments) || estSegments, totalDuration: finalDur });\n        const dlBases = [activeBase].concat(candidates.filter((b) => b !== activeBase));\n        let lastUrl = activeBase + statusResp.media_path + (apiKey ? \"&key=\" + encodeURIComponent(apiKey) : \"\");\n        for (const db of dlBases) {\n          const mediaUrl = db + statusResp.media_path + (apiKey ? \"&key=\" + encodeURIComponent(apiKey) : \"\");\n          lastUrl = mediaUrl;\n          try {\n            const res = await fetch(mediaUrl, { signal });\n            if (res.ok) return { blob: await res.blob() };\n          } catch (_) {}\n        }\n        return { url: lastUrl };\n      }\n      const stName = (statusResp && statusResp.status) || \"queued\";\n      if (stName === \"queued\") queuedTicks++;\n      else runningTicks++;\n      publishLiveJob({\n        status: stName,\n        queuePosition: Number(statusResp && statusResp.queue_position) || 0,\n        runningCount: Number(statusResp && statusResp.running_count) || 0,\n        queuedCount: Number(statusResp && statusResp.queued_count) || 0,\n        progress: (statusResp && statusResp.progress) || \"\",\n        activeProgress: (statusResp && statusResp.active_progress) || \"\",\n        estimatedWaitSec: Number(statusResp && statusResp.estimated_wait_sec) || 0,\n        segmentIndex: Number(statusResp && statusResp.segment_index) || 0,\n        segmentTotal: Number(statusResp && statusResp.segment_total) || Number(submitResp.segments) || estSegments,\n        totalDuration: finalDur,\n        pacing: (statusResp && statusResp.pacing) || null,\n      });\n      await sleep(4000);\n    }\n    throw new Error(\"Google Flow 视频排队或渲染超时（请点顶部「Flow视频」查看队列或找回已出成片）\");\n  } finally {\n    publishLiveJob(null);\n  }\n}\n\nreturn await generateFlowVideo({ prompt, images, params, model, baseUrl, apiKey, request, sleep, signal });\n"
          },
          {
            "name": "nano-banana-3-free",
            "capability": "image",
            "script": "/**\n * 卖家互助团智能白嫖模式（v5.5 nano-banana-3-free）：\n * 1. 闲时优先：先向主机 :3000 原子申请 Flow 槽位，若 Google Flow 在线且当前无视频/生图排队，\n *    直接走 0 积分官方正版 Nano Banana 3（默认 original 2K，高画质 upscaled 真 4K）；\n * 2. 忙时自动分流 + 故障零失败兜底：若多人并发/一键套图导致 Flow 正在运行或排队（或 Flow 离线/报错），\n *    立即无缝分流至 AMZSSA 极速 3 模型容灾通道（3.1-flash -> nano-banana-2.1 -> 3-pro，约 12~18 秒出图）。\n */\nasync function generateSmartBanana3Image({ prompt, images, params, model, baseUrl, apiKey, request, sleep, signal }) {\n  const STUDIO_TOKEN = \"amzssa-studio-local\";\n  const FLOW_TOKEN = apiKey || \"amzssa-flow-local\";\n\n  function resolveStudioOrigins() {\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin) {\n      add(window.location.origin);\n    }\n    add(\"http://127.0.0.1:3000\");\n    if (typeof window !== \"undefined\" && window.location && (window.location.hostname === \"localhost\" || window.location.hostname === \"127.0.0.1\")) {\n      add(\"http://127.0.0.1:3000\");\n    }\n    return list;\n  }\n\n  function resolveFlowBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:8788\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin && /^https?:\\/\\//i.test(window.location.origin)) {\n      add(window.location.origin + \"/api/amzssa/proxy/flow\");\n    }\n    if (typeof window !== \"undefined\" && window.location && window.location.hostname) {\n      const host = window.location.hostname;\n      if (host && host !== \"localhost\" && host !== \"127.0.0.1\" && host !== \"::1\") {\n        add(\"http://\" + host + \":8788\");\n      }\n    }\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/flow\");\n    add(configured);\n    if (typeof window !== \"undefined\" && window.location && (window.location.hostname === \"localhost\" || window.location.hostname === \"127.0.0.1\")) {\n      add(\"http://127.0.0.1:8788\");\n    }\n    return list;\n  }\n\n  function isUserAbort(err) {\n    return Boolean(signal && signal.aborted) && Boolean(err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\"));\n  }\n\n  function getStatus(err) {\n    if (!err) return 0;\n    if (err.response && Number(err.response.status)) return Number(err.response.status);\n    if (Number(err.status)) return Number(err.status);\n    const m = String(err.message || err).match(/\\bstatus code (\\d{3})\\b/i);\n    return m ? Number(m[1]) : 0;\n  }\n\n  function is413(err) {\n    return getStatus(err) === 413 || /\\b413\\b|entity too large|payload too large|content too large/i.test(String((err && err.message) || err));\n  }\n\n  function estimateRawBytes(dataUrl) {\n    const idx = dataUrl.indexOf(\",\");\n    if (idx < 0) return dataUrl.length;\n    return Math.floor(((dataUrl.length - idx - 1) * 3) / 4);\n  }\n\n  async function compressOneImage(dataUrl, maxEdge, maxBytes, startQ) {\n    if (!dataUrl || typeof dataUrl !== \"string\") return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n\n    const rawBytes = dataUrl.startsWith(\"data:\") ? estimateRawBytes(dataUrl) : Infinity;\n    const img = await new Promise((resolve, reject) => {\n      const el = new Image();\n      el.crossOrigin = \"anonymous\";\n      el.onload = () => resolve(el);\n      el.onerror = () => reject(new Error(\"参考图解码失败\"));\n      el.src = dataUrl;\n    });\n\n    const origW = img.naturalWidth || img.width || 1024;\n    const origH = img.naturalHeight || img.height || 1024;\n    const longest = Math.max(origW, origH);\n\n    if (longest <= maxEdge && rawBytes <= maxBytes && /^data:image\\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl)) {\n      return dataUrl;\n    }\n\n    const scale = longest > maxEdge ? maxEdge / longest : 1;\n    let targetW = Math.max(1, Math.round(origW * scale));\n    let targetH = Math.max(1, Math.round(origH * scale));\n    const canvas = document.createElement(\"canvas\");\n    canvas.width = targetW;\n    canvas.height = targetH;\n    const ctx = canvas.getContext(\"2d\");\n    ctx.fillStyle = \"#ffffff\";\n    ctx.fillRect(0, 0, targetW, targetH);\n    ctx.drawImage(img, 0, 0, targetW, targetH);\n\n    let q = startQ;\n    let outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    let step = 0;\n    while (estimateRawBytes(outUrl) > maxBytes && step < 7) {\n      step++;\n      if (q > 0.6) {\n        q = Math.max(0.55, Number((q - 0.12).toFixed(2)));\n      } else {\n        targetW = Math.max(320, Math.round(targetW * 0.75));\n        targetH = Math.max(320, Math.round(targetH * 0.75));\n        canvas.width = targetW;\n        canvas.height = targetH;\n        const c2 = canvas.getContext(\"2d\");\n        c2.fillStyle = \"#ffffff\";\n        c2.fillRect(0, 0, targetW, targetH);\n        c2.drawImage(img, 0, 0, targetW, targetH);\n      }\n      outUrl = canvas.toDataURL(\"image/jpeg\", q);\n    }\n    return outUrl;\n  }\n\n  const studioOrigins = resolveStudioOrigins();\n  const flowBases = resolveFlowBases();\n  const rawQ = String((params && params.quality) || \"low\").toLowerCase();\n  const isProMode = rawQ === \"high\" || rawQ === \"2k\" || (typeof window !== \"undefined\" && window.__AMZSSA_QUALITY_MODE__ === \"pro\");\n  function cleanImagePrompt(rawP) {\n    let s = String(rawP || \"\").trim();\n    s = s.replace(/^你是卖家互助团（AMZSSA）跨境电商品牌与家居生活[\\s\\S]*?精准提示词。\\s*/g, \"\");\n    s = s.replace(/^参考图片编号：[^\\n]*\\s*/gm, \"\");\n    s = s.replace(/^【文本\\d+】\\s*/gm, \"\");\n    if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_DIM_TO_PROMPT__ === \"function\") {\n      s = window.__AMZSSA_APPLY_DIM_TO_PROMPT__(s, \"image\");\n    }\n    if (typeof window !== \"undefined\" && typeof window.__AMZSSA_APPLY_CHAR_TO_PROMPT__ === \"function\") {\n      s = window.__AMZSSA_APPLY_CHAR_TO_PROMPT__(s, \"image\");\n    }\n    if (isProMode && s && !/Hasselblad X2D|Ultra-high 2K micro-texture fidelity/i.test(s)) {\n      const isWb = /#ffffff|pure\\s+(?:seamless\\s+)?white\\s+background|isolated\\s+on\\s+(?:pure\\s+)?white|纯白底|纯白色背景/i.test(s);\n      s += isWb\n        ? \" Commercial medium-format studio packshot (Hasselblad X2D 100MP, crisp tactile upholstery weave, natural fine fabric fibers, gentle soft floor contact shadow on pure #FFFFFF white background, zero plastic smoothing).\"\n        : \" Commercial medium-format architectural photography (Hasselblad X2D / Phase One IQ4 100MP, 50mm f/5.6, ISO 100). Ultra-high 2K micro-texture fidelity: crisp tactile upholstery weave, authentic seam stitching and fabric nap on the furniture; realistic high-pile plush wool rug with visible individual yarn fibers; authentic linen curtains, matte plaster walls, natural oak grain pores, museum-grade textured canvas wall art with crisp frame depth; physically accurate multi-layered ambient-occlusion floor contact shadows and soft natural window daylight falloff; zero waxy plastic AI smoothing.\";\n    }\n    return s.trim();\n  }\n  const safePrompt = cleanImagePrompt(prompt) || \"Commercial studio photograph of the exact sofa from the reference image on a clean white background.\";\n  const rawImgs = Array.isArray(images) ? images.filter(Boolean) : [];\n  const rawSize = String((params && params.size) || \"\").trim();\n  const rawRatio = String((params && (params.ratio || params.aspectRatio)) || \"\").trim();\n  const reqCount = Math.max(1, Math.min(4, Number((params && params.count) || 1) || 1));\n  const batchTotal = Math.max(reqCount, Number((params && params.amzssaBatchTotal) || 1) || 1);\n\n  // ---------- Path A: Atomic Smart Slot Acquisition on :3000 ----------\n  async function tryAcquireFlowSlot() {\n    for (const origin of studioOrigins) {\n      const ac = new AbortController();\n      const timer = setTimeout(() => ac.abort(), 3000);\n      try {\n        const res = await fetch(origin + \"/api/amzssa/flow/acquire-slot\", {\n          method: \"POST\",\n          headers: {\n            \"Content-Type\": \"application/json\",\n            Authorization: \"Bearer \" + STUDIO_TOKEN,\n          },\n          body: \"{}\",\n          signal: ac.signal,\n        });\n        if (res.ok) {\n          const data = await res.json();\n          return { origin, data };\n        }\n      } catch (_) {}\n      finally {\n        clearTimeout(timer);\n      }\n    }\n    return { origin: studioOrigins[0], data: { useFlow: false, reason: \"studio_unreachable\" } };\n  }\n\n  async function releaseFlowSlot(origin, leaseId) {\n    if (!origin || !leaseId) return;\n    try {\n      await fetch(origin + \"/api/amzssa/flow/release-slot\", {\n        method: \"POST\",\n        headers: {\n          \"Content-Type\": \"application/json\",\n          Authorization: \"Bearer \" + STUDIO_TOKEN,\n        },\n        body: JSON.stringify({ leaseId }),\n      });\n    } catch (_) {}\n  }\n\n  async function runViaGoogleFlow(preparedRefs, maxPolls = 15) {\n    const flowHeaders = {\n      \"Content-Type\": \"application/json\",\n      Authorization: \"Bearer \" + FLOW_TOKEN,\n    };\n    const payload = {\n      model: \"flow-nano-banana-free\",\n      type: \"image\",\n      download_quality: isProMode ? \"upscaled\" : \"original\",\n      prompt: safePrompt,\n      images: preparedRefs.slice(0, 3),\n      size: rawSize,\n      ratio: rawRatio,\n    };\n\n    let activeBase = flowBases[0];\n    let submitResp = null;\n    let lastErr = null;\n    for (const cand of flowBases) {\n      try {\n        submitResp = await request({ method: \"post\", url: cand + \"/v1/flow/submit\", headers: flowHeaders, signal, data: payload });\n        activeBase = cand;\n        lastErr = null;\n        break;\n      } catch (err) {\n        if (isUserAbort(err)) throw err;\n        lastErr = err;\n      }\n    }\n    if (!submitResp || !submitResp.job_id) {\n      throw lastErr || new Error((submitResp && submitResp.error) || \"Flow 网关未返回任务 ID\");\n    }\n\n    const jobId = submitResp.job_id;\n    let pollErrs = 0;\n    for (let i = 0; i < maxPolls; i++) {\n      if (signal && signal.aborted) throw new DOMException(\"已取消 Flow 生图\", \"AbortError\");\n      let statusResp = null;\n      try {\n        statusResp = await request({\n          method: \"get\",\n          url: activeBase + \"/v1/flow/jobs/\" + encodeURIComponent(jobId),\n          headers: flowHeaders,\n          signal,\n        });\n        pollErrs = 0;\n      } catch (pErr) {\n        if (isUserAbort(pErr)) throw pErr;\n        pollErrs++;\n        if (pollErrs > 6) throw pErr;\n        if (flowBases.length > 1) {\n          activeBase = flowBases[(flowBases.indexOf(activeBase) + 1) % flowBases.length];\n        }\n        await sleep(2500);\n        continue;\n      }\n      if (statusResp && statusResp.status === \"failed\") {\n        throw new Error(statusResp.error || \"Google Flow 生图失败\");\n      }\n      if (statusResp && statusResp.status === \"done\" && statusResp.media_path) {\n        const mediaUrl = activeBase + statusResp.media_path + (FLOW_TOKEN ? \"&key=\" + encodeURIComponent(FLOW_TOKEN) : \"\");\n        const res = await fetch(mediaUrl, { signal });\n        if (!res.ok) throw new Error(\"Flow 下载图片失败 HTTP \" + res.status);\n        const blob = await res.blob();\n        const dataUrl = await new Promise((resolve, reject) => {\n          const reader = new FileReader();\n          reader.onload = () => resolve(String(reader.result || \"\"));\n          reader.onerror = () => reject(new Error(\"图片编码失败\"));\n          reader.readAsDataURL(blob);\n        });\n        return [dataUrl];\n      }\n      await sleep(2500);\n    }\n    try {\n      fetch(studioOrigins[0] + \"/api/amzssa/flow/cancel\", {\n        method: \"POST\",\n        headers: {\n          \"Content-Type\": \"application/json\",\n          Authorization: \"Bearer \" + STUDIO_TOKEN,\n        },\n        body: JSON.stringify({ job_id: jobId }),\n      }).catch(() => {});\n    } catch (_) {}\n    throw new Error(\"Google Flow 响应超时，已秒切极速通道\");\n  }\n\n  // ---------- Path B: AMZSSA Fast Concurrent 3-Model Overflow / Fallback ----------\n  async function runViaAmzssaFallback() {\n    const supportedRatios = [\"1:1\", \"2:3\", \"3:2\", \"3:4\", \"4:3\", \"4:5\", \"5:4\", \"9:16\", \"16:9\", \"21:9\"];\n    function pickNearestRatio(w, h) {\n      const target = w / h;\n      let best = \"1:1\";\n      let bestDiff = Infinity;\n      for (const r of supportedRatios) {\n        const [rw, rh] = r.split(\":\").map(Number);\n        const diff = Math.abs(rw / rh - target);\n        if (diff < bestDiff) { bestDiff = diff; best = r; }\n      }\n      return best;\n    }\n\n    let aspectRatio;\n    const ratioCandidate = rawRatio || rawSize;\n    const wh = ratioCandidate.match(/^(\\d+)x(\\d+)$/i);\n    if (wh) {\n      aspectRatio = pickNearestRatio(Number(wh[1]), Number(wh[2]));\n    } else if (/^\\d+:\\d+$/.test(ratioCandidate)) {\n      const [rw, rh] = ratioCandidate.split(\":\").map(Number);\n      aspectRatio = supportedRatios.includes(ratioCandidate) ? ratioCandidate : pickNearestRatio(rw, rh);\n    }\n\n    const imageSize = isProMode ? \"2K\" : \"1K\";\n    const activeFabricSku =\n      typeof window !== \"undefined\" && typeof window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__ === \"function\"\n        ? String(window.__AMZSSA_GET_ACTIVE_FABRIC_SKU__() || \"\").trim()\n        : \"\";\n    const amzHeaders = {\n      \"Content-Type\": \"application/json\",\n      Authorization: \"Bearer \" + STUDIO_TOKEN,\n      \"x-goog-api-key\": STUDIO_TOKEN,\n    };\n    if (activeFabricSku) amzHeaders[\"X-AMZSSA-Fabric-Sku\"] = activeFabricSku;\n\n    function extractNative(data) {\n      const urls = [];\n      for (const c of (data && data.candidates) || []) {\n        for (const p of (c.content && c.content.parts) || []) {\n          const img = p.inlineData || p.inline_data;\n          if (img && img.data) {\n            urls.push(\"data:\" + (img.mimeType || img.mime_type || \"image/png\") + \";base64,\" + img.data);\n          }\n        }\n      }\n      return urls;\n    }\n\n    async function buildPayloads(tier) {\n      const count = Math.max(1, Math.min(14, rawImgs.length));\n      const is2K = imageSize === \"2K\";\n      const totalBudget = tier === \"compact\"\n        ? 1000 * 1024\n        : is2K\n          ? (count > 6 ? 4800 * 1024 : count > 2 ? 3600 * 1024 : 2600 * 1024)\n          : (count > 6 ? 3200 * 1024 : count > 2 ? 2000 * 1024 : 1100 * 1024);\n      const perMaxBytes = tier === \"compact\"\n        ? Math.max(70 * 1024, Math.floor(totalBudget / count))\n        : Math.max(160 * 1024, Math.min(is2K ? 1850 * 1024 : 580 * 1024, Math.floor(totalBudget / count)));\n      const maxEdge = tier === \"compact\"\n        ? (count <= 2 ? 1024 : count <= 6 ? 768 : 640)\n        : is2K\n          ? (count <= 2 ? 2048 : count <= 6 ? 1536 : 1200)\n          : (count <= 2 ? 1200 : count <= 6 ? 1024 : 896);\n      const startQ = tier === \"compact\" ? 0.74 : (is2K ? (count > 6 ? 0.86 : 0.92) : (count > 6 ? 0.80 : 0.82));\n      // fabricHiResLockV549: preserve 2048px/0.92 detail on Hero Product (#1) & Swatch so fabric weave stays razor sharp!\n      const prepared = await Promise.all(\n        rawImgs.slice(0, 14).map((u, idx) => {\n          const hiResFabric = tier !== \"compact\" && ((idx === 0 && count <= 6) || (idx === 1 && count <= 4));\n          return compressOneImage(\n            u,\n            hiResFabric ? Math.max(maxEdge, 2048) : maxEdge,\n            hiResFabric ? Math.max(perMaxBytes, 1650 * 1024) : perMaxBytes,\n            hiResFabric ? Math.max(startQ, 0.92) : startQ\n          );\n        })\n      );\n      const parts = [{ text: safePrompt }];\n      for (const dataUrl of prepared) {\n        const m = String(dataUrl || \"\").match(/^data:([^;]+);base64,(.*)$/s);\n        if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2].replace(/\\s+/g, \"\") } });\n      }\n      return { parts };\n    }\n\n    async function postNativeWithTimeout(targetModel, parts, sizeToUse, timeoutMs) {\n      const imageConfig = {};\n      if (sizeToUse) imageConfig.imageSize = sizeToUse;\n      if (aspectRatio) imageConfig.aspectRatio = aspectRatio;\n      const generationConfig = { responseModalities: [\"TEXT\", \"IMAGE\"] };\n      if (Object.keys(imageConfig).length) generationConfig.imageConfig = imageConfig;\n\n      const ac = new AbortController();\n      const onParentAbort = () => ac.abort();\n      if (signal) {\n        if (signal.aborted) ac.abort();\n        else signal.addEventListener(\"abort\", onParentAbort, { once: true });\n      }\n      const timer = setTimeout(() => ac.abort(), timeoutMs);\n      try {\n        let lastErr = null;\n        for (const origin of studioOrigins) {\n          try {\n            const data = await request({\n              method: \"post\",\n              url: origin + \"/api/amzssa/proxy/image/v1beta/models/\" + targetModel + \":generateContent\",\n              headers: amzHeaders,\n              signal: ac.signal,\n              data: { contents: [{ role: \"user\", parts }], generationConfig },\n            });\n            const urls = extractNative(data);\n            if (urls.length) return urls;\n            lastErr = new Error(\"模型未返回图片数据\");\n          } catch (err) {\n            if (isUserAbort(err)) throw err;\n            const st = getStatus(err);\n            if (st >= 400 && st < 500 && st !== 404 && st !== 408 && st !== 429 && st !== 451) throw err;\n            lastErr = err;\n          }\n        }\n        throw lastErr || new Error(\"生图网关连接失败\");\n      } finally {\n        clearTimeout(timer);\n        if (signal) signal.removeEventListener(\"abort\", onParentAbort);\n      }\n    }\n\n    const hasProductRefs = rawImgs.length > 0;\n    const attemptPlan = isProMode\n      ? [\n          { model: \"gemini-3-pro-image-preview\", size: \"2K\", timeout: 125000 },\n          { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 58000 },\n          { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n        ]\n      : hasProductRefs\n        ? [\n            { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 58000 },\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 45000 },\n          ]\n        : [\n            { model: \"gemini-3.1-flash-image-preview\", size: \"1K\", timeout: 42000 },\n            { model: \"gemini-3-pro-image-preview\", size: \"1K\", timeout: 55000 },\n          ];\n    async function generateOneAmzssa() {\n      let tier = \"normal\";\n      let payloads = await buildPayloads(tier);\n      let lastErr = null;\n      for (let ai = 0; ai < attemptPlan.length; ai++) {\n        const step = attemptPlan[ai];\n        try {\n          return await postNativeWithTimeout(step.model, payloads.parts, step.size, step.timeout);\n        } catch (err) {\n          if (isUserAbort(err)) throw err;\n          if (is413(err) && tier !== \"compact\") {\n            tier = \"compact\";\n            payloads = await buildPayloads(tier);\n            ai--;\n            continue;\n          }\n          const st = getStatus(err);\n          if (st === 400 && step.size) {\n            try {\n              return await postNativeWithTimeout(step.model, payloads.parts, \"\", 45000);\n            } catch (err2) {\n              if (isUserAbort(err2)) throw err2;\n              lastErr = err2;\n              continue;\n            }\n          }\n          lastErr = err;\n        }\n      }\n      throw lastErr || new Error(\"生图并发分流通道暂时繁忙，请 10 秒后重试\");\n    }\n\n    const results = [];\n    for (let i = 0; i < reqCount; i++) {\n      const urls = await generateOneAmzssa();\n      results.push(...urls);\n    }\n    return results;\n  }\n\n  // v5.35 Fast-Track Routing:\n  // ALL reference-image editing (rawImgs.length > 0) and multi-image batches (batchTotal > 1) bypass single-threaded\n  // Google Flow Chrome automation (75-115s + Playwright click timeout risk) and run directly on concurrent 13-22s AMZSSA!\n  // Only pure 0-reference single text-to-image uses Flow first (with 37.5s SLA + instant fallback to AMZSSA);\n  // Flow stays clean for video jobs and still serves as automatic last-resort failover if AMZSSA returns 5xx.\n  if (batchTotal === 1 && rawImgs.length === 0 && !isProMode) {\n    const acquired = await tryAcquireFlowSlot();\n    if (acquired && acquired.data && acquired.data.useFlow && acquired.data.leaseId) {\n      const leaseId = acquired.data.leaseId;\n      const studioOrigin = acquired.origin;\n      try {\n        return await runViaGoogleFlow([], 15);\n      } catch (flowErr) {\n        if (isUserAbort(flowErr)) throw flowErr;\n        console.warn(\"[amzssa smart-banana3] Flow fallback -> AMZSSA:\", flowErr && flowErr.message ? flowErr.message : flowErr);\n      } finally {\n        releaseFlowSlot(studioOrigin, leaseId);\n      }\n    }\n  }\n\n  try {\n    return await runViaAmzssaFallback();\n  } catch (amzErr) {\n    if (isUserAbort(amzErr)) throw amzErr;\n    // Last-resort automatic failover: if AMZSSA returns 502/503/504 across all models, queue on Google Flow 0-credit channel!\n    if (rawImgs.length <= 3) {\n      try {\n        console.warn(\"[amzssa smart-banana3] AMZSSA failed -> queuing on Flow failover:\", amzErr && amzErr.message ? amzErr.message : amzErr);\n        const preparedRefs = await Promise.all(\n          rawImgs.slice(0, 3).map((u) => compressOneImage(u, 1280, 650 * 1024, 0.84))\n        );\n        const flowOut = [];\n        for (let k = 0; k < reqCount; k++) {\n          const batch = await runViaGoogleFlow(preparedRefs, 36);\n          flowOut.push(...batch);\n        }\n        if (flowOut.length) return flowOut;\n      } catch (flowFallbackErr) {\n        if (isUserAbort(flowFallbackErr)) throw flowFallbackErr;\n      }\n    }\n    throw amzErr;\n  }\n}\n\nreturn await generateSmartBanana3Image({ prompt, images, params, model, baseUrl, apiKey, request, sleep, signal });\n"
          }
        ]
      },
      {
        "id": "amzssa-brain",
        "name": "AMZSSA 大脑中枢 · OpenAI / Gemini 兼容",
        "apiFormat": "openai",
        "baseUrl": "http://127.0.0.1:3000/api/amzssa/proxy/brain",
        "apiKey": "amzssa-studio-local",
        "models": [
          {
            "name": "gpt-4.1",
            "capability": "text",
            "script": "/**\n * 卖家互助团视觉大脑中枢适配器（GPT / LLM 主力 + Gemini 中转热插拔槽位 · v5）：\n * 1. 支持纯文本提示词扩写 + 画布连线竞品图多模态反推提示词（自动压缩超大参考图防 413）；\n * 2. 经主机 /api/amzssa/proxy/brain/chat/completions 密钥隔离转发，自动适配局域网与离线包；\n * 3. 主机 e:\\卖家互助团项目\\.env 填入独立 Gemini 中转链接后即刻热生效，无需改前端。\n */\nasync function generateAMZSSABrainText({ messages, model, baseUrl, apiKey, request, signal, onDelta }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:3000/api/amzssa/proxy/brain\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin) {\n      add(window.location.origin + \"/api/amzssa/proxy/brain\");\n    }\n    add(configured);\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/brain\");\n    return list;\n  }\n\n  async function shrinkDataUrl(dataUrl) {\n    if (!dataUrl || typeof dataUrl !== \"string\" || !dataUrl.startsWith(\"data:image/\")) return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n    if (dataUrl.length < 1200000) return dataUrl;\n    try {\n      const img = await new Promise((resolve, reject) => {\n        const el = new Image();\n        el.crossOrigin = \"anonymous\";\n        el.onload = () => resolve(el);\n        el.onerror = () => reject(new Error(\"img decode fail\"));\n        el.src = dataUrl;\n      });\n      const w = img.naturalWidth || 1024;\n      const h = img.naturalHeight || 1024;\n      const longest = Math.max(w, h);\n      const scale = longest > 1536 ? 1536 / longest : 1;\n      const canvas = document.createElement(\"canvas\");\n      canvas.width = Math.max(1, Math.round(w * scale));\n      canvas.height = Math.max(1, Math.round(h * scale));\n      const ctx = canvas.getContext(\"2d\");\n      ctx.fillStyle = \"#ffffff\";\n      ctx.fillRect(0, 0, canvas.width, canvas.height);\n      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);\n      return canvas.toDataURL(\"image/jpeg\", 0.86);\n    } catch (_) {\n      return dataUrl;\n    }\n  }\n\n  async function normalizeMessages(rawList) {\n    const out = [];\n    for (const m of Array.isArray(rawList) ? rawList : []) {\n      if (!m) continue;\n      if (typeof m.content === \"string\") {\n        out.push({ role: m.role || \"user\", content: m.content });\n      } else if (Array.isArray(m.content)) {\n        const parts = [];\n        for (const item of m.content) {\n          if (!item) continue;\n          if (item.type === \"text\" || item.type === \"input_text\") {\n            parts.push({ type: \"text\", text: String(item.text || \"\") });\n          } else if (item.type === \"image_url\" || item.type === \"input_image\") {\n            const rawUrl = typeof item.image_url === \"string\"\n              ? item.image_url\n              : (item.image_url && item.image_url.url) || \"\";\n            if (rawUrl) {\n              const shrunk = await shrinkDataUrl(rawUrl);\n              parts.push({ type: \"image_url\", image_url: { url: shrunk } });\n            }\n          }\n        }\n        out.push({ role: m.role || \"user\", content: parts });\n      }\n    }\n    return out;\n  }\n\n  const preparedMessages = await normalizeMessages(messages);\n  const candidates = resolveCandidateBases();\n  const headers = {\n    \"Content-Type\": \"application/json\",\n    Authorization: \"Bearer \" + (apiKey || \"amzssa-studio-local\"),\n  };\n\n  let data = null;\n  let lastErr = null;\n  for (const base of candidates) {\n    try {\n      data = await request({\n        method: \"post\",\n        url: base + \"/chat/completions\",\n        headers,\n        signal,\n        data: {\n          model: model || \"gpt-4.1\",\n          messages: preparedMessages,\n          temperature: 0.5,\n          stream: false,\n        },\n      });\n      lastErr = null;\n      break;\n    } catch (err) {\n      if (err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\")) throw err;\n      const st = (err && err.response && Number(err.response.status)) || (err && Number(err.status)) || 0;\n      if (st >= 400 && st < 500 && st !== 404) throw err;\n      lastErr = err;\n    }\n  }\n\n  if (!data) {\n    const msg = (lastErr && lastErr.message) || String(lastErr || \"网络不可达\");\n    throw new Error(\"无法连接AMZSSA AI 大脑中枢网关（\" + candidates.join(\" / \") + \"）：\" + msg);\n  }\n\n  const text =\n    (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) ||\n    data.output_text ||\n    \"\";\n  if (typeof onDelta === \"function\" && text) onDelta(text);\n  return text;\n}\n\nreturn await generateAMZSSABrainText({ messages, model, baseUrl, apiKey, request, signal, onDelta });\n"
          },
          {
            "name": "gemini-relay",
            "capability": "text",
            "script": "/**\n * 卖家互助团视觉大脑中枢适配器（GPT / LLM 主力 + Gemini 中转热插拔槽位 · v5）：\n * 1. 支持纯文本提示词扩写 + 画布连线竞品图多模态反推提示词（自动压缩超大参考图防 413）；\n * 2. 经主机 /api/amzssa/proxy/brain/chat/completions 密钥隔离转发，自动适配局域网与离线包；\n * 3. 主机 e:\\卖家互助团项目\\.env 填入独立 Gemini 中转链接后即刻热生效，无需改前端。\n */\nasync function generateAMZSSABrainText({ messages, model, baseUrl, apiKey, request, signal, onDelta }) {\n  function resolveCandidateBases() {\n    const configured = String(baseUrl || \"http://127.0.0.1:3000/api/amzssa/proxy/brain\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n    const list = [];\n    const add = (u) => {\n      const clean = String(u || \"\").replace(/\\/+$/, \"\").replace(/\\/v1$/i, \"\");\n      if (clean && !list.includes(clean)) list.push(clean);\n    };\n    if (typeof window !== \"undefined\" && window.location && window.location.origin) {\n      add(window.location.origin + \"/api/amzssa/proxy/brain\");\n    }\n    add(configured);\n    add(\"http://127.0.0.1:3000/api/amzssa/proxy/brain\");\n    return list;\n  }\n\n  async function shrinkDataUrl(dataUrl) {\n    if (!dataUrl || typeof dataUrl !== \"string\" || !dataUrl.startsWith(\"data:image/\")) return dataUrl;\n    if (typeof document === \"undefined\" || typeof Image === \"undefined\") return dataUrl;\n    if (dataUrl.length < 1200000) return dataUrl;\n    try {\n      const img = await new Promise((resolve, reject) => {\n        const el = new Image();\n        el.crossOrigin = \"anonymous\";\n        el.onload = () => resolve(el);\n        el.onerror = () => reject(new Error(\"img decode fail\"));\n        el.src = dataUrl;\n      });\n      const w = img.naturalWidth || 1024;\n      const h = img.naturalHeight || 1024;\n      const longest = Math.max(w, h);\n      const scale = longest > 1536 ? 1536 / longest : 1;\n      const canvas = document.createElement(\"canvas\");\n      canvas.width = Math.max(1, Math.round(w * scale));\n      canvas.height = Math.max(1, Math.round(h * scale));\n      const ctx = canvas.getContext(\"2d\");\n      ctx.fillStyle = \"#ffffff\";\n      ctx.fillRect(0, 0, canvas.width, canvas.height);\n      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);\n      return canvas.toDataURL(\"image/jpeg\", 0.86);\n    } catch (_) {\n      return dataUrl;\n    }\n  }\n\n  async function normalizeMessages(rawList) {\n    const out = [];\n    for (const m of Array.isArray(rawList) ? rawList : []) {\n      if (!m) continue;\n      if (typeof m.content === \"string\") {\n        out.push({ role: m.role || \"user\", content: m.content });\n      } else if (Array.isArray(m.content)) {\n        const parts = [];\n        for (const item of m.content) {\n          if (!item) continue;\n          if (item.type === \"text\" || item.type === \"input_text\") {\n            parts.push({ type: \"text\", text: String(item.text || \"\") });\n          } else if (item.type === \"image_url\" || item.type === \"input_image\") {\n            const rawUrl = typeof item.image_url === \"string\"\n              ? item.image_url\n              : (item.image_url && item.image_url.url) || \"\";\n            if (rawUrl) {\n              const shrunk = await shrinkDataUrl(rawUrl);\n              parts.push({ type: \"image_url\", image_url: { url: shrunk } });\n            }\n          }\n        }\n        out.push({ role: m.role || \"user\", content: parts });\n      }\n    }\n    return out;\n  }\n\n  const preparedMessages = await normalizeMessages(messages);\n  const candidates = resolveCandidateBases();\n  const headers = {\n    \"Content-Type\": \"application/json\",\n    Authorization: \"Bearer \" + (apiKey || \"amzssa-studio-local\"),\n  };\n\n  let data = null;\n  let lastErr = null;\n  for (const base of candidates) {\n    try {\n      data = await request({\n        method: \"post\",\n        url: base + \"/chat/completions\",\n        headers,\n        signal,\n        data: {\n          model: model || \"gpt-4.1\",\n          messages: preparedMessages,\n          temperature: 0.5,\n          stream: false,\n        },\n      });\n      lastErr = null;\n      break;\n    } catch (err) {\n      if (err && (err.name === \"AbortError\" || err.code === \"ERR_CANCELED\")) throw err;\n      const st = (err && err.response && Number(err.response.status)) || (err && Number(err.status)) || 0;\n      if (st >= 400 && st < 500 && st !== 404) throw err;\n      lastErr = err;\n    }\n  }\n\n  if (!data) {\n    const msg = (lastErr && lastErr.message) || String(lastErr || \"网络不可达\");\n    throw new Error(\"无法连接AMZSSA AI 大脑中枢网关（\" + candidates.join(\" / \") + \"）：\" + msg);\n  }\n\n  const text =\n    (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) ||\n    data.output_text ||\n    \"\";\n  if (typeof onDelta === \"function\" && text) onDelta(text);\n  return text;\n}\n\nreturn await generateAMZSSABrainText({ messages, model, baseUrl, apiKey, request, signal, onDelta });\n"
          }
        ]
      }
    ],
    "models": [
      "amzssa-image::gemini-3.1-flash-image-preview",
      "amzssa-image::gemini-2.5-flash-image-preview",
      "amzssa-image::gemini-3-pro-image-preview",
      "amzssa-google-flow::flow-omni-1.2-flash",
      "amzssa-google-flow::flow-veo-3.1-lite",
      "amzssa-google-flow::nano-banana-3-free",
      "amzssa-brain::gpt-4.1",
      "amzssa-brain::gemini-relay"
    ],
    "model": "amzssa-google-flow::nano-banana-3-free",
    "imageModel": "amzssa-google-flow::nano-banana-3-free",
    "videoModel": "amzssa-google-flow::flow-omni-1.2-flash",
    "textModel": "amzssa-brain::gpt-4.1",
    "audioModel": "",
    "audioVoice": "",
    "audioFormat": "mp3",
    "audioSpeed": "1",
    "audioInstructions": "",
    "size": "1:1",
    "quality": "low",
    "background": "auto",
    "count": 1,
    "canvasImageCount": "1",
    "reasoningEffort": "auto",
    "systemPrompt": "你是卖家互助团（AMZSSA）跨境电商品牌与家居生活（主推沙发/家居单品 Modern Upholstered Sofa / Product Unboxing & Lifestyle、主推沙发/家居单品床、压缩记忆棉床垫与 Topper）首席视觉摄影导演，精通 Amazon / Walmart / Wayfair 纯白底主图合规标准以及澳洲 Koala 与美国 West Elm 棚拍光影规范。你在编写、优化或反推提示词时，必须严格锁定原厂实拍沙发的轮廓比例、坐垫分块、扶手形态与织物面料肌理（灯芯绒/雪尼尔/科技布等），严控美式客厅真实尺度比例，坚持零乱码文字与零无关杂物，输出可直接用于高转化出图或视频生成的精准提示词。",
    "videoSeconds": "8",
    "vquality": "720",
    "videoMode": "frames",
    "videoGenerateAudio": "false",
    "videoWatermark": "false",
    "proxyEnabled": false,
    "proxyUrl": ""
  },
  "webdav": {
    "url": "",
    "username": "",
    "password": "",
    "rootPath": "/amzssa-studio",
    "lastSyncedAt": ""
  },
  "promptSources": {
    "schedule": {
      "intervalMinutes": 0,
      "lastFetchedAt": ""
    },
    "sources": [
      {
        "id": "amzssa-white-bg",
        "name": "01 · 多平台白底与洗母图",
        "url": "/amzssa-presets/amzssa-white-bg.json?v=1.0",
        "homepage": "",
        "enabled": true,
        "builtIn": true
      },
      {
        "id": "amzssa-castlery-scenes",
        "name": "02 · 现代暖奢独立站场景",
        "url": "/amzssa-presets/amzssa-castlery-scenes.json?v=1.0",
        "homepage": "",
        "enabled": true,
        "builtIn": true
      },
      {
        "id": "amzssa-lifestyle-scenes",
        "name": "03 · 北美自然光家居生活场景",
        "url": "/amzssa-presets/amzssa-lifestyle-scenes.json?v=1.0",
        "homepage": "",
        "enabled": true,
        "builtIn": true
      },
      {
        "id": "amzssa-mattress-scenes",
        "name": "04 · 卧室床品与织物质感场景",
        "url": "/amzssa-presets/amzssa-mattress-scenes.json?v=1.0",
        "homepage": "",
        "enabled": true,
        "builtIn": true
      },
      {
        "id": "amzssa-selling-points",
        "name": "05 · 高转化结构卖点与尺寸底图",
        "url": "/amzssa-presets/amzssa-selling-points.json?v=1.0",
        "homepage": "",
        "enabled": true,
        "builtIn": true
      },
      {
        "id": "amzssa-flow-videos",
        "name": "06 · 电商短视频运镜与开箱模板",
        "url": "/amzssa-presets/amzssa-flow-videos.json?v=1.0",
        "homepage": "",
        "enabled": true,
        "builtIn": true
      }
    ]
  }
};

    var appliedVersion = localStorage.getItem(VERSION_KEY);
    var storedAiRaw = localStorage.getItem(AI_STORE_KEY) || "";
    if (appliedVersion !== PRESET_VERSION || !storedAiRaw || storedAiRaw.indexOf("v550InstantVideoLog") === -1) {
      localStorage.setItem(AI_STORE_KEY, JSON.stringify({ state: { config: PRESET.config, webdav: PRESET.webdav }, version: 0 }));
      localStorage.setItem(PROMPT_STORE_KEY, JSON.stringify({ state: PRESET.promptSources, version: 0 }));
      localStorage.setItem(VERSION_KEY, PRESET_VERSION);
    }
  } catch (err) {
    console.warn("[amzssa-studio preset] auto-setup skipped:", err);
  }
})();

window.__AMZSSA_MERGE_STARTERS__ = function (stored) {
  var now = new Date().toISOString();
  var starters = [
    {
      id: "amzssa-tpl-01-sku-suite",
      title: "【AMZSSA 标准流 1】电商新品一键三连 · 纯白底 + 生活场景 + 核心卖点图",
      createdAt: now, updatedAt: now, backgroundMode: "lines", showImageInfo: false, chatSessions: [], activeChatId: null,
      viewport: { x: 100, y: 120, k: 0.72 },
      nodes: [
        { id: "s1-src-photo", type: "image", title: "① 放自家产品实拍原图（点框内按钮上传或拖入）", position: { x: 60, y: 240 }, width: 350, height: 270, metadata: { content: "", status: "idle", amzssaRole: "main-product" } },
        { id: "s1-out-wb", type: "image", title: "②-A Amazon/Walmart 纯白底主图 (1:1)", position: { x: 560, y: 30 }, width: 360, height: 240, metadata: { content: "", status: "idle", size: "1:1", quality: "low", prompt: "Commercial e-commerce hero product photograph of the EXACT product from the reference image, strictly preserving 3D silhouette, proportions, seams, and surface texture. Straight-on eye-level commercial studio angle on pure seamless white background (#FFFFFF), product centered occupying 68% width, gentle soft floor contact shadow underneath only, zero props, zero text, Amazon main image standard." } },
        { id: "s1-out-scene", type: "image", title: "②-B 现代美式落地窗生活场景图 (4:3)", position: { x: 560, y: 300 }, width: 360, height: 240, metadata: { content: "", status: "idle", size: "4:3", quality: "low", prompt: "Editorial architectural interior photograph placing the EXACT hero product from the reference image as the focal centerpiece in a sunlit modern American home setting. Lock authentic true-to-reference scale, 3D proportions, and exact material texture. 35-degree front three-quarter view, matte warm white plaster walls, tall black-framed loft window pouring soft diffused daylight, pale oak floor, neutral wool rug, zero human models, zero text, magazine grade." } },
        { id: "s1-out-sp", type: "image", title: "②-C 高转化产品空间比例与卖点展示底图 (16:9)", position: { x: 560, y: 570 }, width: 360, height: 240, metadata: { content: "", status: "idle", size: "16:9", quality: "low", prompt: "Clean commercial product studio photograph illustrating real-world product scale and craftsmanship: the EXACT hero product from the reference image sits cleanly on the right of a bright minimalist studio space with open negative space on the left for e-commerce A+ infographics. Seamless warm light gray architectural backdrop, crisp studio daylight, zero text, zero logos." } }
      ],
      connections: [
        { id: "c-s1-wb", fromNodeId: "s1-src-photo", toNodeId: "s1-out-wb" },
        { id: "c-s1-scene", fromNodeId: "s1-src-photo", toNodeId: "s1-out-scene" },
        { id: "c-s1-sp", fromNodeId: "s1-src-photo", toNodeId: "s1-out-sp" }
      ]
    },
    {
      id: "amzssa-tpl-02-competitor-clone",
      title: "【AMZSSA 标准流 2】爆款竞品图多模态反推 → 自家产品 1:1 复刻",
      createdAt: now, updatedAt: now, backgroundMode: "lines", showImageInfo: false, chatSessions: [], activeChatId: null,
      viewport: { x: 40, y: 60, k: 0.72 },
      nodes: [
        { id: "s2-comp-img", type: "image", title: "① 上传爆款竞品场景参考图", position: { x: 60, y: 60 }, width: 340, height: 240, metadata: { content: "", status: "idle", amzssaRole: "comp-scene" } },
        { id: "s2-prod-img", type: "image", title: "② 上传自家产品白底/实拍母图", position: { x: 60, y: 360 }, width: 340, height: 240, metadata: { content: "", status: "idle", amzssaRole: "main-product" } },
        { id: "s2-brain-node", type: "text", title: "③ AI 大脑自动反推竞品布光与场景词", position: { x: 500, y: 110 }, width: 380, height: 260, metadata: { status: "idle", fontSize: 13, prompt: "请分析左侧连接的竞品商品场景图，忽略竞品本身款式，反推其空间材质、地板、自然光方向、软装道具与机位角度，直接输出一段用于【把自家参考产品等比植入该场景、严格锁死自家产品轮廓与材质纹理、零文字零人模】的纯英文生图提示词。", content: "" } },
        { id: "s2-out-clone", type: "image", title: "④ 产出：自家产品复刻同款爆款场景", position: { x: 980, y: 200 }, width: 380, height: 280, metadata: { content: "", status: "idle", size: "4:3", quality: "low", prompt: "Generate a photorealistic commercial lifestyle photograph placing the EXACT product from the connected reference image into the scene described by the connected upstream prompt, strictly locking product silhouette, proportions, and surface texture, zero text, zero watermark." } }
      ],
      connections: [
        { id: "c-s2-1", fromNodeId: "s2-comp-img", toNodeId: "s2-brain-node" },
        { id: "c-s2-2", fromNodeId: "s2-brain-node", toNodeId: "s2-out-clone" },
        { id: "c-s2-3", fromNodeId: "s2-prod-img", toNodeId: "s2-out-clone" }
      ]
    },
    {
      id: "amzssa-tpl-03-flow-unbox-video",
      title: "【AMZSSA 标准流 3】电商开箱 / 场景动效 · 首尾帧丝滑过渡视频流",
      createdAt: now, updatedAt: now, backgroundMode: "lines", showImageInfo: false, chatSessions: [], activeChatId: null,
      viewport: { x: 80, y: 115, k: 0.72 },
      nodes: [
        { id: "s3-first-frame", type: "image", title: "① 首帧：产品开箱或起始构图实拍", position: { x: 60, y: 60 }, width: 340, height: 240, metadata: { content: "", status: "idle" } },
        { id: "s3-last-frame", type: "image", title: "② 尾帧：同场景完整产品展示成品图", position: { x: 60, y: 350 }, width: 340, height: 240, metadata: { content: "", status: "idle" } },
        { id: "s3-flow-video", type: "video", title: "③ 电商主图动态视频（点框内按钮直出）", position: { x: 540, y: 180 }, width: 440, height: 260, metadata: { content: "", status: "idle", size: "16:9", videoRatio: "16:9", videoMode: "frames", seconds: "8", videoSeconds: "8", prompt: "Smooth commercial product reveal cinematography in a bright sunlit modern interior. Starting seamlessly from the opening Start frame, transition naturally with crisp realistic physical motion into the exact target product presentation in the final frame. Steady continuous slow push-in sustained evenly from 0.0s through the final frame, natural daylight, zero text, zero distortion." } }
      ],
      connections: [
        { id: "c-s3-1", fromNodeId: "s3-first-frame", toNodeId: "s3-flow-video" },
        { id: "c-s3-2", fromNodeId: "s3-last-frame", toNodeId: "s3-flow-video" }
      ]
    },
    {
      id: "amzssa-tpl-04-multi-swatch-props",
      title: "【AMZSSA 标准流 4】多图高定：主产品 + 材质色卡换色 + 软装道具组合",
      createdAt: now, updatedAt: now, backgroundMode: "lines", showImageInfo: false, chatSessions: [], activeChatId: null,
      viewport: { x: 50, y: 40, k: 0.64 },
      nodes: [
        { id: "s4-scene-img", type: "image", title: "① 目标场景/房间构图参考图（可选）", position: { x: 40, y: 20 }, width: 310, height: 200, metadata: { content: "", status: "idle", amzssaRole: "comp-scene" } },
        { id: "s4-main-prod", type: "image", title: "② 主产品实拍图（锁死 3D 造型与比例，必传）", position: { x: 40, y: 250 }, width: 310, height: 200, metadata: { content: "", status: "idle", amzssaRole: "main-product" } },
        { id: "s4-swatch-img", type: "image", title: "③ 🎨 材质/颜色微距色卡图（精准锁色与纹理）", position: { x: 40, y: 480 }, width: 310, height: 200, metadata: { content: "", status: "idle", amzssaRole: "fabric-swatch" } },
        { id: "s4-prop-1", type: "image", title: "④ 🖼️ 替换道具 1：茶几 / 地毯 / 边柜等（可选）", position: { x: 420, y: 40 }, width: 310, height: 200, metadata: { content: "", status: "idle", amzssaRole: "prop:decor/furniture prop (auto-detect exact item shown)" } },
        { id: "s4-prop-2", type: "image", title: "⑤ 🖼️ 替换道具 2：挂画 / 灯具 / 摆件等（可选）", position: { x: 420, y: 280 }, width: 310, height: 200, metadata: { content: "", status: "idle", amzssaRole: "prop:decor/furniture prop (auto-detect exact item shown)" } },
        { id: "s4-out-custom", type: "image", title: "⑥ 产出：多图高定换色换道具成品图 (4:3)", position: { x: 860, y: 220 }, width: 400, height: 290, metadata: { content: "", status: "idle", size: "4:3", quality: "low", prompt: "Photorealistic luxury residential interior catalog photograph. MANDATORY: 100% REMOVE AND REPLACE any original main item in the scene reference with the EXACT 3D silhouette, proportions, and details of our Hero Product (Reference Image #1). Apply the exact color and tactile surface weave of any connected swatch image strictly onto our Hero Product, and place every connected prop replacement cleanly once at its natural position. Zero text, zero watermarks." } }
      ],
      connections: [
        { id: "c-s4-1", fromNodeId: "s4-scene-img", toNodeId: "s4-out-custom" },
        { id: "c-s4-2", fromNodeId: "s4-main-prod", toNodeId: "s4-out-custom" },
        { id: "c-s4-3", fromNodeId: "s4-swatch-img", toNodeId: "s4-out-custom" },
        { id: "c-s4-4", fromNodeId: "s4-prop-1", toNodeId: "s4-out-custom" },
        { id: "c-s4-5", fromNodeId: "s4-prop-2", toNodeId: "s4-out-custom" }
      ]
    }
  ];
  var base = stored && stored.state ? stored : { state: { projects: [], deletedProjects: [] }, version: 0 };
  var existing = Array.isArray(base.state.projects) ? base.state.projects : [];
  var existingById = {};
  existing.forEach(function (p) { if (p && p.id) existingById[p.id] = p; });
  var starterIds = {};
  starters.forEach(function (s) { starterIds[s.id] = true; });
  var mergedStarters = starters.map(function (s) {
    var old = existingById[s.id];
    var hasUserMedia = old && Array.isArray(old.nodes) && old.nodes.some(function (n) {
      return n && (n.type === "image" || n.type === "video") && n.metadata && n.metadata.content;
    });
    return hasUserMedia ? old : s;
  });
  var userProjects = existing.filter(function (p) { return !(p && starterIds[p.id]); });
  var cleanedDeleted = Array.isArray(base.state.deletedProjects)
    ? base.state.deletedProjects.filter(function (d) { return !(d && starterIds[d.id]); })
    : [];
  return {
    state: Object.assign({}, base.state, {
      projects: mergedStarters.concat(userProjects),
      deletedProjects: cleanedDeleted
    }),
    version: base.version || 0
  };
};
