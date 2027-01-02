// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(
      await _compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

let _isCompileStreamingSupported;
async function _compileStreaming(source, builtins) {
  _isCompileStreamingSupported ??= WebAssembly.compileStreaming(
    new Response(
      new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,23,1,14,119,97,115,109,58,106,115,45,115,116,114,105,110,103,4,99,97,115,116,0,0]),
      {headers: {'Content-Type': 'application/wasm'}},
    ),
    builtins,
  ).then(() => false, (e) => e instanceof WebAssembly.CompileError);
  if (await _isCompileStreamingSupported) {
    return WebAssembly.compileStreaming(source, builtins);
  }
  return WebAssembly.compile(await (await source).arrayBuffer(), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: (x0,x1) => { x0.lastIndex = x1 },
      AC: Function.prototype.call.bind(DataView.prototype.setFloat64),
      AD: (o, i) => o[i],
      AE: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      AF: (x0,x1) => { x0.className = x1 },
      AG: (x0,x1) => x0.observe(x1),
      AH: x0 => x0.height,
      AI: x0 => x0.offsetHeight,
      AJ: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      AK: x0 => x0.assetManifest,
      B: s => printToConsole(s),
      BB: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      BC: o => o.byteOffset,
      BD: o => o.length,
      BE: (x0,x1) => x0.removeProperty(x1),
      BF: (x0,x1) => { x0.tabIndex = x1 },
      BG: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      BH: x0 => x0.width,
      BI: x0 => x0.offsetWidth,
      BJ: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      BK: x0 => x0.buildConfig,
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: o => o instanceof RegExp,
      CC: o => o.buffer,
      CD: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      CE: (x0,x1) => x0.appendChild(x1),
      CF: (x0,x1) => { x0.action = x1 },
      CG: x0 => new ResizeObserver(x0),
      CH: x0 => x0.clientHeight,
      CI: x0 => x0.stopPropagation(),
      CJ: (x0,x1) => x0.getContext(x1),
      CK: x0 => x0.length,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: o => o,
      DC: (b, o) => new DataView(b, o),
      DD: x0 => x0.state,
      DE: x0 => x0.debugShowSemanticsNodes,
      DF: (x0,x1) => { x0.method = x1 },
      DG: x0 => globalThis.parseFloat(x0),
      DH: x0 => x0.clientWidth,
      DI: x0 => x0.disabled,
      DJ: (x0,x1) => { x0.height = x1 },
      DK: x0 => x0.getReader(),
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      EC: (b, o, l) => new DataView(b, o, l),
      ED: x0 => x0.hash,
      EE: (o, c) => o instanceof c,
      EF: (x0,x1) => { x0.noValidate = x1 },
      EG: (x0,x1) => x0.getComputedStyle(x1),
      EH: x0 => x0.innerWidth,
      EI: (x0,x1) => { x0.min = x1 },
      EJ: (x0,x1) => { x0.width = x1 },
      EK: x0 => x0.value,
      F: () => new Error().stack,
      FB: x0 => x0.dotAll,
      FC: Function.prototype.call.bind(DataView.prototype.getUint8),
      FD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      FE: x0 => x0.vendor,
      FF: x0 => x0.isConnected,
      FG: x0 => x0.documentElement,
      FH: (x0,x1) => x0.removeChild(x1),
      FI: (x0,x1) => { x0.max = x1 },
      FJ: (x0,x1) => x0.transferFromImageBitmap(x1),
      FK: x0 => x0.done,
      G: s => JSON.stringify(s),
      GB: x0 => x0.unicode,
      GC: Function.prototype.call.bind(DataView.prototype.setUint8),
      GD: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      GE: (x0,x1) => x0.createTextNode(x1),
      GF: x0 => x0.click(),
      GG: x0 => x0.computedStyleMap(),
      GH: x0 => x0.firstChild,
      GI: (x0,x1) => { x0.disabled = x1 },
      GJ: x0 => x0.height,
      GK: x0 => x0.read(),
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: x0 => x0.ignoreCase,
      HC: Function.prototype.call.bind(DataView.prototype.getFloat64),
      HD: x0 => x0.state,
      HE: (x0,x1) => { x0.nonce = x1 },
      HF: (x0,x1) => x0.getElementsByClassName(x1),
      HG: (x0,x1) => x0.get(x1),
      HH: x0 => x0.viewConstraints,
      HI: (x0,x1) => { x0.scrollLeft = x1 },
      HJ: x0 => x0.width,
      HK: x0 => x0.body,
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => x0.multiline,
      IC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      ID: (x0,x1,x2) => x0.addEventListener(x1,x2),
      IE: x0 => x0.nonce,
      IF: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      IG: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      IH: x0 => x0.hostElement,
      II: (x0,x1) => { x0.spellcheck = x1 },
      IJ: x0 => x0.rasterEndMilliseconds,
      IK: (x0,x1) => new OffscreenCanvas(x0,x1),
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (o, p, r) => o.replace(p, () => r),
      JC: (t, s) => t.set(s),
      JD: (x0,x1) => x0.go(x1),
      JE: () => globalThis.window.flutterConfiguration,
      JF: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      JG: x0 => x0.matches,
      JH: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JI: (x0,x1) => { x0.disabled = x1 },
      JJ: x0 => x0.rasterStartMilliseconds,
      JK: x0 => x0.assetBase,
      K: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      KB: s => s.toUpperCase(),
      KC: Function.prototype.call.bind(DataView.prototype.setFloat32),
      KD: (x0,x1) => x0.append(x1),
      KE: (x0,x1) => x0.attachShadow(x1),
      KF: (x0,x1) => x0.contains(x1),
      KG: (x0,x1) => x0.matchMedia(x1),
      KH: x0 => ({runApp: x0}),
      KI: (a, i) => a.splice(i, 1),
      KJ: x0 => x0.imageBitmaps,
      KK: x0 => x0.loader,
      L: o => o === undefined,
      LB: Object.is,
      LC: Function.prototype.call.bind(DataView.prototype.getFloat32),
      LD: (x0,x1) => { x0.textContent = x1 },
      LE: x0 => x0.preventDefault(),
      LF: (s) => +s,
      LG: x0 => x0.matches,
      LH: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      LI: a => a.pop(),
      LJ: x0 => x0.canvasKitMaximumSurfaces,
      LK: () => globalThis._flutter,
      M: o => String(o),
      MB: (x0,x1) => x0.test(x1),
      MC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      MD: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      ME: (x0,x1) => x0.contains(x1),
      MF: x0 => x0.target,
      MG: x0 => x0.timeStamp,
      MH: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      MI: x0 => new WeakRef(x0),
      MJ: x0 => x0.hostElement,
      N: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      NB: (a, i, v) => a[i] = v,
      NC: Function.prototype.call.bind(DataView.prototype.getUint32),
      ND: x0 => x0.parentElement,
      NE: (x0,x1) => x0.focus(x1),
      NF: (x0,x1) => x0.dispatchEvent(x1),
      NG: (x0,x1) => x0.hasAttribute(x1),
      NH: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      NI: x0 => x0.deref(),
      NJ: x0 => x0.location,
      O: (l, r) => l === r,
      OB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      OC: Function.prototype.call.bind(DataView.prototype.setUint32),
      OD: (x0,x1) => x0.querySelectorAll(x1),
      OE: (x0,x1) => x0.closest(x1),
      OF: (x0,x1) => x0.createEvent(x1),
      OG: x0 => x0.type,
      OH: () => typeof dartUseDateNowForTicks !== "undefined",
      OI: () => globalThis.WeakRef,
      OJ: (x0,x1) => x0.getModifierState(x1),
      P: x0 => x0.random(),
      PB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      PC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      PD: x0 => x0.length,
      PE: (x0,x1) => x0.getAttribute(x1),
      PF: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      PG: (x0,x1) => x0.getModifierState(x1),
      PH: () => Date.now(),
      PI: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      PJ: x0 => x0.metaKey,
      Q: o => o,
      QB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      QC: Function.prototype.call.bind(DataView.prototype.getInt32),
      QD: (x0,x1) => x0.item(x1),
      QE: x0 => x0.activeElement,
      QF: x0 => x0.readText(),
      QG: x0 => x0.buttons,
      QH: () => 1000 * performance.now(),
      QI: (a, s, e) => a.slice(s, e),
      QJ: x0 => x0.altKey,
      R: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      RB: Function.prototype.call.bind(String.prototype.toLowerCase),
      RC: Function.prototype.call.bind(DataView.prototype.setInt32),
      RD: x0 => x0.userAgent,
      RE: (x0,x1) => x0.add(x1),
      RF: x0 => x0.clipboard,
      RG: x0 => x0.ctrlKey,
      RH: x0 => new Uint8Array(x0),
      RI: Function.prototype.call.bind(DataView.prototype.getBigUint64),
      RJ: x0 => x0.ctrlKey,
      S: () => globalThis.Math,
      SB: (o, p, r) => o.replaceAll(p, () => r),
      SC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      SD: x0 => x0.maxTouchPoints,
      SE: x0 => x0.classList,
      SF: (x0,x1) => x0.writeText(x1),
      SG: x0 => x0.getBoundingClientRect(),
      SH: (x0,x1,x2) => x0.slice(x1,x2),
      SI: (x0,x1,x2) => x0.slice(x1,x2),
      SJ: x0 => x0.isComposing,
      T: (x0,x1) => x0.didCreateEngineInitializer(x1),
      TB: x0 => x0.length,
      TC: o => o instanceof Uint16Array,
      TD: x0 => x0.platform,
      TE: x0 => x0.data,
      TF: x0 => x0.unlock(),
      TG: x0 => x0.y,
      TH: (x0,x1) => x0.decode(x1),
      TI: x0 => x0.arrayBuffer(),
      TJ: x0 => x0.code,
      U: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      UB: x0 => x0.flags,
      UC: Function.prototype.call.bind(DataView.prototype.getUint16),
      UD: x0 => x0.navigator,
      UE: x0 => x0.scrollTop,
      UF: (x0,x1) => x0.lock(x1),
      UG: x0 => x0.x,
      UH: (x0,x1) => x0.adoptText(x1),
      UI: x0 => x0.lastModified,
      UJ: x0 => x0.repeat,
      V: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      VB: s => s.trim(),
      VC: Function.prototype.call.bind(DataView.prototype.setUint16),
      VD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      VE: (handle) => clearTimeout(handle),
      VF: x0 => x0.orientation,
      VG: x0 => x0.top,
      VH: x0 => x0.first(),
      VI: x0 => x0.size,
      VJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      W: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      WB: (a, s) => a.join(s),
      WC: o => o instanceof Int16Array,
      WD: Date.now,
      WE: (x0,x1) => x0.removeAttribute(x1),
      WF: (x0,x1) => x0.querySelector(x1),
      WG: x0 => x0.left,
      WH: x0 => x0.next(),
      WI: (x0,x1) => x0.createElement(x1),
      WJ: (x0,x1) => x0.querySelector(x1),
      X: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      XB: (x0,x1) => x0.error(x1),
      XC: Function.prototype.call.bind(DataView.prototype.getInt16),
      XD: (x0,x1,x2) => x0.setAttribute(x1,x2),
      XE: (x0,x1) => { x0.value = x1 },
      XF: (x0,x1) => { x0.content = x1 },
      XG: x0 => x0.offsetTop,
      XH: x0 => x0.current(),
      XI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      XJ: (o, a) => o + a,
      Y: x0 => new Promise(x0),
      YB: () => globalThis.console,
      YC: Function.prototype.call.bind(DataView.prototype.setInt16),
      YD: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      YE: (x0,x1) => { x0.value = x1 },
      YF: x0 => x0.head,
      YG: x0 => x0.scrollLeft,
      YH: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      YI: x0 => x0.click(),
      YJ: x0 => x0.children,
      Z: (x0,x1,x2) => x0.call(x1,x2),
      ZB: s => s.trimRight(),
      ZC: o => o instanceof Uint8ClampedArray,
      ZD: x0 => x0.style,
      ZE: x0 => x0.value,
      ZF: (x0,x1) => { x0.name = x1 },
      ZG: x0 => x0.offsetLeft,
      ZH: x0 => x0.v8BreakIterator,
      ZI: (x0,x1) => { x0.onchange = x1 },
      ZJ: (x0,x1) => { x0.id = x1 },
      a: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      aB: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      aC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      aD: (x0,x1) => x0.createElement(x1),
      aE: x0 => x0.selectionDirection,
      aF: (x0,x1) => { x0.title = x1 },
      aG: x0 => x0.offsetParent,
      aH: () => globalThis.Intl,
      aI: (x0,x1) => x0.item(x1),
      aJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      b: x0 => new Array(x0),
      bB: () => ({}),
      bC: Function.prototype.call.bind(DataView.prototype.setInt8),
      bD: x0 => x0.body,
      bE: x0 => x0.selectionStart,
      bF: () => globalThis.document,
      bG: x0 => x0.offsetY,
      bH: (x0,x1) => x0.segment(x1),
      bI: x0 => x0.name,
      bJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      c: o => [o],
      cB: (o, p, v) => o[p] = v,
      cC: Function.prototype.call.bind(DataView.prototype.getInt8),
      cD: x0 => x0.remove(),
      cE: x0 => x0.selectionEnd,
      cF: (x0,x1) => x0.vibrate(x1),
      cG: x0 => x0.offsetX,
      cH: x0 => x0.index,
      cI: x0 => x0.length,
      cJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      d: (o0, o1) => [o0, o1],
      dB: () => [],
      dC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      dD: (x0,x1) => x0.getPropertyValue(x1),
      dE: x0 => x0.value,
      dF: (o, p) => p in o,
      dG: x0 => x0.deltaMode,
      dH: x0 => x0.next(),
      dI: x0 => x0.files,
      dJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      e: (o0, o1, o2) => [o0, o1, o2],
      eB: (a, i) => a.push(i),
      eC: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      eD: (x0,x1) => x0.warn(x1),
      eE: x0 => x0.selectionDirection,
      eF: x0 => x0.arrayBuffer(),
      eG: x0 => x0.deltaY,
      eH: x0 => x0.value,
      eI: (x0,x1) => { x0.display = x1 },
      eJ: x0 => x0.clientY,
      f: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      fB: b => !!b,
      fC: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      fD: x0 => x0.console,
      fE: x0 => x0.selectionStart,
      fF: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      fG: x0 => x0.deltaX,
      fH: x0 => x0.done,
      fI: x0 => x0.style,
      fJ: x0 => x0.clientX,
      g: (x0,x1,x2) => { x0[x1] = x2 },
      gB: x0 => new Int8Array(x0),
      gC: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      gD: (x0,x1) => { x0.id = x1 },
      gE: x0 => x0.selectionEnd,
      gF: x0 => x0.status,
      gG: x0 => x0.wheelDeltaY,
      gH: (o, m, a) => o[m].apply(o, a),
      gI: (x0,x1) => { x0.accept = x1 },
      gJ: x0 => x0.pop(),
      h: o => o,
      hB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      hC: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      hD: (x0,x1) => x0.requestAnimationFrame(x1),
      hE: (x0,x1) => { x0.name = x1 },
      hF: (x0,x1) => x0.fetch(x1),
      hG: x0 => x0.wheelDeltaX,
      hH: x0 => x0.iterator,
      hI: (x0,x1) => { x0.type = x1 },
      hJ: x0 => x0.webkitGetAsEntry(),
      i: (o, p) => o[p],
      iB: x0 => new Uint8Array(x0),
      iC: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      iD: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      iE: (x0,x1) => { x0.placeholder = x1 },
      iF: x0 => x0.content,
      iG: x0 => x0.bottom,
      iH: () => globalThis.Symbol,
      iI: () => globalThis.document,
      iJ: x0 => x0.createReader(),
      j: () => globalThis,
      jB: x0 => new Uint8ClampedArray(x0),
      jC: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      jD: x0 => x0.now(),
      jE: (x0,x1) => { x0.autocomplete = x1 },
      jF: x0 => x0.document,
      jG: x0 => x0.right,
      jH: (x0,x1) => new Intl.Segmenter(x0,x1),
      jI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      jJ: () => new Blob(),
      k: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      kB: x0 => new Int16Array(x0),
      kC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      kD: x0 => x0.performance,
      kE: (x0,x1) => { x0.type = x1 },
      kF: x0 => x0.language,
      kG: x0 => x0.clientY,
      kH: x0 => x0.Segmenter,
      kI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      kJ: (x0,x1,x2,x3) => x0.slice(x1,x2,x3),
      l: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      lC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      lD: (x0,x1) => x0.unregister(x1),
      lE: (x0,x1) => { x0.name = x1 },
      lF: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      lG: x0 => x0.clientX,
      lH: x0 => x0.buffer,
      lI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lJ: x0 => globalThis.URL.createObjectURL(x0),
      m: (x0,x1) => ({addView: x0,removeView: x1}),
      mB: x0 => new Uint16Array(x0),
      mC: x0 => x0.history,
      mD: () => globalThis.window.FinalizationRegistry,
      mE: (x0,x1) => { x0.placeholder = x1 },
      mF: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      mG: x0 => x0.changedTouches,
      mH: x0 => x0.wasmMemory,
      mI: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      mJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      n: (string, token) => string.split(token),
      nB: x0 => new Int32Array(x0),
      nC: () => globalThis.window,
      nD: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      nE: (x0,x1) => { x0.scrollTop = x1 },
      nF: (x0,x1) => x0.querySelector(x1),
      nG: x0 => x0.key,
      nH: () => globalThis.window._flutter_skwasmInstance,
      nI: (x0,x1,x2) => x0.addEventListener(x1,x2),
      nJ: (x0,x1) => x0.file(x1),
      o: o => o instanceof Array,
      oB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      oC: x0 => x0.search,
      oD: x0 => new window.FinalizationRegistry(x0),
      oE: x0 => x0.tagName,
      oF: (x0,x1) => x0.querySelectorAll(x1),
      oG: x0 => x0.identifier,
      oH: () => new TextDecoder(),
      oI: x0 => x0.preventDefault(),
      oJ: x0 => x0.type,
      p: (a, i) => a[i],
      pB: x0 => new Uint32Array(x0),
      pC: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      pD: x0 => x0.scale,
      pE: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      pF: x0 => x0.tabIndex,
      pG: x0 => x0.touches,
      pH: (map, o, v) => map.set(o, v),
      pI: x0 => x0.files,
      pJ: x0 => x0.fullPath,
      q: a => a.length,
      qB: x0 => new Float32Array(x0),
      qC: x0 => x0.location,
      qD: x0 => x0.visualViewport,
      qE: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      qF: x0 => x0.parentNode,
      qG: x0 => x0.pressure,
      qH: (map, o) => map.get(o),
      qI: x0 => x0.dataTransfer,
      qJ: x0 => x0.name,
      r: (string, times) => string.repeat(times),
      rB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      rC: x0 => x0.pathname,
      rD: x0 => x0.devicePixelRatio,
      rE: x0 => x0.visibilityState,
      rF: x0 => x0.clientY,
      rG: x0 => x0.tiltY,
      rH: () => new WeakMap(),
      rI: (x0,x1) => { x0.ondrop = x1 },
      rJ: (a, l) => a.length = l,
      s: (decoder, codeUnits) => decoder.decode(codeUnits),
      sB: x0 => new Float64Array(x0),
      sC: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      sD: (d, digits) => d.toFixed(digits),
      sE: x0 => x0.hasFocus(),
      sF: x0 => x0.clientX,
      sG: x0 => x0.tiltX,
      sH: x0 => x0.debugSkipFontRetryDelay,
      sI: (x0,x1) => { x0.ondragleave = x1 },
      sJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      t: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      tB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      tC: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      tD: x0 => x0.maxHeight,
      tE: x0 => x0.relatedTarget,
      tF: x0 => x0.shiftKey,
      tG: x0 => x0.pointerType,
      tH: (x0,x1,x2) => x0.set(x1,x2),
      tI: (x0,x1) => { x0.ondragover = x1 },
      tJ: (x0,x1) => x0.readEntries(x1),
      u: () => new TextDecoder("utf-8", {fatal: true}),
      uB: x0 => new ArrayBuffer(x0),
      uC: o => Object.keys(o),
      uD: x0 => x0.maxWidth,
      uE: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      uF: x0 => x0.disconnect(),
      uG: x0 => x0.pointerId,
      uH: x0 => x0.fontFallbackBaseUrl,
      uI: (x0,x1) => { x0.ondragenter = x1 },
      uJ: x0 => x0.isDirectory,
      v: () => new TextDecoder("utf-8", {fatal: false}),
      vB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      vC: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      vD: x0 => x0.minHeight,
      vE: x0 => x0.keyCode,
      vF: x0 => new Intl.Locale(x0),
      vG: x0 => x0.getCoalescedEvents(),
      vH: (handle) => clearInterval(handle),
      vI: () => globalThis.window,
      vJ: (x0,x1) => x0[x1],
      w: s => s.trimLeft(),
      wB: (x0,x1,x2) => new DataView(x0,x1,x2),
      wC: f => f.dartFunction,
      wD: x0 => x0.minWidth,
      wE: (x0,x1) => x0.scrollIntoView(x1),
      wF: x0 => x0.region,
      wG: x0 => x0.blur(),
      wH: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      wI: (x0,x1,x2) => x0.open(x1,x2),
      wJ: x0 => x0.length,
      x: (x0,x1) => x0[x1],
      xB: (o, p) => o[p],
      xC: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      xD: x0 => x0.height,
      xE: x0 => x0.multiViewEnabled,
      xF: x0 => x0.script,
      xG: x0 => x0.button,
      xH: () => Date.now(),
      xI: (x0,x1,x2) => x0.setItem(x1,x2),
      xJ: x0 => x0.items,
      y: x0 => x0.index,
      yB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      yC: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      yD: x0 => x0.width,
      yE: x0 => x0.parent,
      yF: x0 => x0.language,
      yG: (x0,x1) => x0.prepend(x1),
      yH: (x0,x1,x2) => x0.insertBefore(x1,x2),
      yI: x0 => x0.localStorage,
      yJ: x0 => x0.extraAssets,
      z: (x0,x1) => x0.exec(x1),
      zB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      zC: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      zD: x0 => x0.screen,
      zE: (x0,x1) => x0.replaceWith(x1),
      zF: x0 => x0.languages,
      zG: x0 => x0.innerHeight,
      zH: x0 => x0.id,
      zI: (x0,x1) => x0.getItem(x1),
      zJ: x0 => x0.fontManifest,

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
