<!DOCTYPE html>
<html lang="ko"><head>
<script>
(function() {





const realParent = window.parent;
const downloadTarget = '/';
const cryptoObj = window.crypto;
const RealURL = URL;
const realDecodeURIComponent = decodeURIComponent;
const RealTextEncoder = TextEncoder;
const realAtob = atob;
const realHistory = window.history;
const RealHashChangeEvent = window.HashChangeEvent;
const realDispatchEvent = window.dispatchEvent.bind(window);


const realFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
const HTML_TO_IMAGE_SRC = "https://cdnjs.cloudflare.com/ajax/libs/html-to-image/1.11.13/html-to-image.min.js";
const HTML_TO_IMAGE_INTEGRITY = "sha512-iZ2ORl595Wx6miw+GuadDet4WQbdSWS3JLMoNfY8cRGoEFy6oT3G9IbcrBeL6AfkgpA51ETt/faX6yLV+/gFJg==";
let htmlToImageLoad = null;
const loadHtmlToImage = () => {
if (!htmlToImageLoad) {
htmlToImageLoad = (realFetch
? realFetch(HTML_TO_IMAGE_SRC, { integrity: HTML_TO_IMAGE_INTEGRITY, credentials: 'omit', referrerPolicy: 'no-referrer' })
: Promise.reject(new Error('fetch unavailable'))
)
.then((res) => {
if (!res.ok) throw new Error('html-to-image failed to load (' + res.status + ')');
return res.text();
})
.then((source) => {


const hidden = ['define', 'module', 'exports'].map((k) => {
const entry = { k, own: Object.prototype.hasOwnProperty.call(window, k), v: window[k] };
try { window[k] = undefined; } catch (e) {}
return entry;
});
try {
const el = document.createElement('script');
el.text = source;
(document.head || document.documentElement).appendChild(el);
} finally {
hidden.forEach(({ k, own, v }) => {
try { if (own) { window[k] = v; } else { delete window[k]; } } catch (e) {}
});
}
if (!window.htmlToImage) throw new Error('html-to-image unavailable after load');
return window.htmlToImage;
});

htmlToImageLoad.catch(() => { htmlToImageLoad = null; });
}
return htmlToImageLoad;
};




const newRequestId =
cryptoObj && typeof cryptoObj.randomUUID === "function"
? function () { return cryptoObj.randomUUID(); }
: function () { return Date.now() + "-" + Math.random(); };



let callbacksMap = new Map();
let streamControllers = new Map();

window.claude = {
complete: (prompt) => {
return new Promise((resolve, reject) => {
const id = newRequestId();
callbacksMap.set(id, { resolve, reject });
realParent.postMessage({ type: 'claudeComplete', id, prompt }, '*');
});
}
};



let storageReadsOut = 0;
try { Object.defineProperty(window, '__storageReadsOut', { configurable: true, get: () => storageReadsOut }); } catch (e) {}
window.storage = {
get: (key, shared = false) => {
return new Promise((resolve, reject) => {
const id = newRequestId();
callbacksMap.set(id, { resolve, reject });
realParent.postMessage({ type: 'storageGet', id, key, shared }, '*');
storageReadsOut += 1;
});
},
set: (key, value, shared = false) => {
return new Promise((resolve, reject) => {
const id = newRequestId();
callbacksMap.set(id, { resolve, reject });
realParent.postMessage({ type: 'storageSet', id, key, value, shared }, '*');
});
},
delete: (key, shared = false) => {
return new Promise((resolve, reject) => {
const id = newRequestId();
callbacksMap.set(id, { resolve, reject });
realParent.postMessage({ type: 'storageDelete', id, key, shared }, '*');
});
},
list: (prefix, shared = false) => {
return new Promise((resolve, reject) => {
const id = newRequestId();
callbacksMap.set(id, { resolve, reject });
realParent.postMessage({ type: 'storageList', id, prefix, shared }, '*');
storageReadsOut += 1;
});
}
};


const blobsByUrl = new Map();
const realCreateObjectURL = URL.createObjectURL;
const realRevokeObjectURL = URL.revokeObjectURL;
const hasNoOrigin = window.origin === "null";
URL.createObjectURL = (blob) => {
const type = String(blob?.type);
const url = !hasNoOrigin && /^image[/](png|jpe?g|gif|webp|avif|bmp|hei[cf])$/.test(type)
? realCreateObjectURL(blob.slice(0, blob.size, type))
: `blob-request://blob-${Date.now()}-${Math.random()}`;
blobsByUrl.set(url, blob);
return url;
};
URL.revokeObjectURL = (url) => {
setTimeout(() => blobsByUrl.delete(url));
realRevokeObjectURL(url);
};


window.fetch = (url, init = {}) => {
return new Promise((resolve, reject) => {
const id = newRequestId();
const channelId = `fetch-${id}-${Date.now()}`;

callbacksMap.set(id, { 
resolve: (response) => {



if (response.status === 204 || response.status === 205 || response.status === 304) {
try {
resolve(new Response(null, {
status: response.status,
statusText: response.statusText,
headers: response.headers
}));
} catch (err) {

reject(new TypeError(
'Bridge fetch: unconstructable response (status ' + response.status + ')'
));
}
return;
}

const stream = new ReadableStream({
start(controller) {
streamControllers.set(channelId, controller);
},
cancel() {
streamControllers.delete(channelId);
}
});






try {
resolve(new Response(stream, {
status: response.status,
statusText: response.statusText,
headers: response.headers
}));
} catch (err) {
streamControllers.delete(channelId);
reject(new TypeError(
'Bridge fetch: unconstructable response (status ' + response.status + ')'
));
}
},
reject,
channelId
});

realParent.postMessage({
type: 'proxyFetch',
id,
url,
init,
channelId
}, '*');
});
};

let setOutOfSight = () => {};
window.addEventListener('message', async (event) => {


if (event.source !== realParent) return;
if (event.data.type === 'outOfSight') {
setOutOfSight(event.data.isOut === true);
return;
}
if (event.data.type === 'takeScreenshot') {



const screenshotNonce = event.data.nonce;
const rootElement = document.getElementById('artifacts-component-root-html');
if (!rootElement) {
realParent.postMessage({
type: 'screenshotError',
nonce: screenshotNonce,
error: new Error('Root element not found'),
}, '*');
return;
}


try {
const htmlToImage = await loadHtmlToImage();


const previewHeight = Math.ceil((rootElement.offsetWidth * 630) / 1200);
const screenshot = await htmlToImage.toPng(rootElement, {
...(rootElement.offsetHeight > previewHeight && {
height: previewHeight,
style: { height: window.getComputedStyle(rootElement).height, minHeight: '0', maxHeight: 'none' },
}),
imagePlaceholder:
"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAAXNSR0IArs4c6QAAAA1JREFUGFdjePDgwX8ACOQDoNsk0PMAAAAASUVORK5CYII=",
});
realParent.postMessage({
type: 'screenshotData',
nonce: screenshotNonce,
data: screenshot,
}, '*');
} catch (err) {
realParent.postMessage({
type: 'screenshotError',
nonce: screenshotNonce,
error: err instanceof Error ? err : new Error(String(err)),
}, '*');
}
} else if (event.data.type === 'claudeComplete') {
const callback = callbacksMap.get(event.data.id);
if (!callback) return;
if (event.data.error) {
callback.reject(new Error(event.data.error));
} else {
callback.resolve(event.data.completion);
}
callbacksMap.delete(event.data.id);
} else if (event.data.type === 'proxyFetchResponse') {
const callback = callbacksMap.get(event.data.id);
if (!callback) return;
if (event.data.error) {
callback.reject(new Error(event.data.error));
callbacksMap.delete(event.data.id);
} else {

callback.resolve({
status: event.data.status,
statusText: event.data.statusText,
headers: event.data.headers
});

if (!event.data.body) {
callbacksMap.delete(event.data.id);
}
}
} else if (event.data.type === 'proxyFetchStream') {

const controller = streamControllers.get(event.data.channelId);
if (controller) {
if (event.data.error) {
controller.error(new Error(event.data.error));
streamControllers.delete(event.data.channelId);
} else if (event.data.done) {
controller.close();
streamControllers.delete(event.data.channelId);

const callback = Array.from(callbacksMap.entries()).find(
([_, value]) => value.channelId === event.data.channelId
);
if (callback) {
callbacksMap.delete(callback[0]);
}
} else if (event.data.chunk) {
controller.enqueue(new Uint8Array(event.data.chunk));
}
}
} else if (event.data.type === 'storageGet') {
const callback = callbacksMap.get(event.data.id);
if (!callback) return;
storageReadsOut -= 1;
if (event.data.error) {
callback.reject(Object.assign(new Error(event.data.error), { code: event.data.code }));
} else {
callback.resolve(event.data.result);
}
callbacksMap.delete(event.data.id);
} else if (event.data.type === 'storageSet') {
const callback = callbacksMap.get(event.data.id);
if (!callback) return;
if (event.data.error) {
callback.reject(new Error(event.data.error));
} else {
callback.resolve(event.data.result);
}
callbacksMap.delete(event.data.id);
} else if (event.data.type === 'storageDelete') {
const callback = callbacksMap.get(event.data.id);
if (!callback) return;
if (event.data.error) {
callback.reject(new Error(event.data.error));
} else {
callback.resolve(event.data.result);
}
callbacksMap.delete(event.data.id);
} else if (event.data.type === 'storageList') {
const callback = callbacksMap.get(event.data.id);
if (!callback) return;
storageReadsOut -= 1;
if (event.data.error) {
callback.reject(new Error(event.data.error));
} else {
callback.resolve(event.data.result);
}
callbacksMap.delete(event.data.id);
}
});



const resolvedHref = (linkEl) => {
if (typeof linkEl.href === "string") return linkEl.href;
const written = linkEl.href?.baseVal;

if (!written || written.trim().startsWith("#")) return "";
try {
return new RealURL(written, linkEl.baseURI).href;
} catch (error) {
return written;
}
};



const sameDocumentFragment = (linkEl) => {
const written = linkEl.getAttribute("href")?.trim();
if (!written?.startsWith("#") || document.querySelector("base[href]")) return null;
return written.slice(1);
};


const focusFragmentTarget = (target, focusVisible) => {
if (!document.hasFocus() || target === document.body) return;
target.focus({ preventScroll: true, focusVisible });
if (document.activeElement === target || target.hasAttribute("tabindex")) return;
const takeBack = () => {
if (document.activeElement === target) return;
target.removeAttribute("tabindex");
target.removeEventListener("blur", takeBack);
};
target.setAttribute("tabindex", "-1");
target.addEventListener("blur", takeBack);
target.focus({ preventScroll: true, focusVisible });
takeBack();
};


const moveAddress = (fragment) => {
const oldURL = window.location.href;
const newURL = new RealURL("#" + fragment, oldURL).href;
if (newURL === oldURL) return;
try {
realHistory.replaceState(realHistory.state, "", newURL);
} catch (error) {

return;
}
setTimeout(() => realDispatchEvent(new RealHashChangeEvent("hashchange", { oldURL, newURL })));
};

const scrollToFragment = (fragment, linkEl) => {
let decoded = fragment;
try {
decoded = realDecodeURIComponent(fragment);
} catch (error) {}
let target = document.getElementById(fragment) ?? document.getElementById(decoded);
for (const named of target ? [] : document.getElementsByName(decoded)) {
if (named.localName === "a") {
target = named;
break;
}
}
if (target) {
target.scrollIntoView();
focusFragmentTarget(target, linkEl.matches(":focus-visible"));
} else if (decoded.toLowerCase() === "top") {
window.scrollTo(0, 0);
} else {
return false;
}
return true;
};


const hexPair = /^[0-9a-f]{2}$/i;
const dataUrlFile = (href) => {
const hash = href.indexOf("#");
const url = hash === -1 ? href : href.slice(0, hash);
const comma = url.indexOf(",");
if (comma === -1) return null;
const header = url.slice(0, comma);
const payload = url.slice(comma + 1);
const mimeMatch = header.match(/data:([^;]+)/);
const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";
const declaredBase64 = header
.split(";")
.slice(1)
.some((param) => param.trim().toLowerCase() === "base64");
const type = mimeMatch ? mimeMatch[1].trim().toLowerCase() : "";
const binaryType = type !== "" && !type.startsWith("text/");
if (declaredBase64 || (binaryType && !payload.includes("%"))) {
let binary = null;
try {
binary = realAtob(
payload.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16))),
);
} catch (error) {
if (declaredBase64) return null;
}
if (binary !== null) {
const bytes = new Uint8Array(binary.length);
for (let i = 0; i < binary.length; i++) {
bytes[i] = binary.charCodeAt(i);
}
return { mimeType, data: bytes.buffer };
}
}
const input = new RealTextEncoder().encode(payload);
const bytes = new Uint8Array(input.length);
let length = 0;
for (let i = 0; i < input.length; i++) {
if (input[i] === 0x25 && i + 2 < input.length) {
const pair = String.fromCharCode(input[i + 1], input[i + 2]);
if (hexPair.test(pair)) {
bytes[length++] = parseInt(pair, 16);
i += 2;
continue;
}
}
bytes[length++] = input[i];
}
return { mimeType, data: bytes.slice(0, length).buffer };
};

const onLinkClick = (event) => {

if (typeof event.target?.closest !== "function") return;

const linkEl = event.target.closest("a, area[href]");
const href = linkEl && resolvedHref(linkEl);
if (!href) return;

const fragment = sameDocumentFragment(linkEl);
if (fragment !== null) {
const handledByArtifact = event.defaultPrevented;
event.preventDefault();
if (handledByArtifact || fragment === "") return;

if (false && (event.isTrusted || document.hasFocus())) moveAddress(fragment);
if (scrollToFragment(fragment, linkEl)) return;


realParent.postMessage({ type: 'openExternal', href }, '*');
return;
}
const filename = linkEl.getAttribute("download") ?? "";

event.preventDefault();
event.stopImmediatePropagation();
followLink(href, filename);
};

const followLink = (href, filename) => {
if (/^blob(-request)?:/.test(href)) {
const blob = blobsByUrl.get(href);
if (!blob) return;
void blob.arrayBuffer().then((data) => {
realParent.postMessage({
type: "downloadFile",
filename,
data,
mimeType: blob.type || "application/octet-stream",
}, downloadTarget);
});
} else if (href.startsWith("data:")) {
const file = dataUrlFile(href);
if (!file) return;
realParent.postMessage({
type: "downloadFile",
filename,
data: file.data,
mimeType: file.mimeType,
}, downloadTarget);
} else {
let linkUrl;
try {
linkUrl = new URL(href);
} catch (error) {
return;
}

if (linkUrl.hostname === window.location.hostname) return;

realParent.postMessage({
type: 'openExternal',
href,
}, '*');
}
};
window.addEventListener('click', onLinkClick);



const RealAnchor = window.HTMLAnchorElement;
const RealMouseEvent = window.MouseEvent;
const anchorProto = RealAnchor?.prototype;
const superProto = anchorProto && Object.getPrototypeOf(anchorProto);
if (typeof RealAnchor === 'function' && typeof RealMouseEvent === 'function' && typeof superProto?.click === 'function' && typeof superProto?.dispatchEvent === 'function') {
const onMissedClick = (event) => {
if (!event.defaultPrevented) onLinkClick(event);
};


window.addEventListener('click', (event) => {
const pressed = event.composedPath().find((el) => ['a', 'input', 'label', 'summary'].includes(el.localName));
if (pressed instanceof RealAnchor && !pressed.isContentEditable && event instanceof RealMouseEvent && event.cancelable) setTimeout(() => {
if (!event.defaultPrevented && pressed.matches('[download][href^="blob:"]')) followLink(pressed.href, pressed.download);
});
}, true);

const listening = new WeakSet();
const callHearingMissed = (anchor, bubbles, call) => {
if (!(anchor instanceof RealAnchor) || !anchor.matches('[download], [href^="blob:"]') || (anchor.isConnected && bubbles) || listening.has(anchor)) {
return call();
}
listening.add(anchor);
anchor.addEventListener('click', onMissedClick);
try {
return call();
} finally {
listening.delete(anchor);
anchor.removeEventListener('click', onMissedClick);
}
};
anchorProto.click = function () {
return callHearingMissed(this, true, () => superProto.click.call(this));
};
anchorProto.dispatchEvent = function (event) {
const call = () => superProto.dispatchEvent.call(this, event);
return event instanceof RealMouseEvent && event.type === 'click' ? callHearingMissed(this, event.bubbles, call) : call();
};
}

const originalOpen = window.open;
window.open = function (url) {
realParent.postMessage({
type: "openExternal",
href: url,
}, "*");
};

window.addEventListener('error', (event) => {
realParent.postMessage({ type: 'console', message: 'Uncaught Error: ' + event.message }, '*');
});
const { failedLoadText, forwardConsole } = (() => {
function failedLoadText(r){try{const t=r;if(t.isTrusted!==!0||t.type!=="error")return;const e=t.target,i=e.complete===!1||e.naturalWidth>0||e.error===null;if(e.nodeType!==1||i)return;const n=e.currentSrc!==e.src&&e.currentSrc||e.getAttribute("src")||e.getAttribute("href");return n?`Couldn\u2019t load ${n.length>200?n.slice(0,100)+"\u2026"+n.slice(-100):n}`:void 0}catch{return}}function forwardConsole(r,t){const e=String,i=o=>{try{return failedLoadText(o)??e(o??"")}catch{return"[object Object]"}},n=[["log",""],["error","Error: "],["warn","Warning: "]];for(const[o,s]of n){const u=r[o];r[o]=(...c)=>{u.apply(r,c),t(s+c.map(i).join(" "))}}}
return { failedLoadText, forwardConsole };
})();


window.addEventListener('unhandledrejection', (event) => {

const failedLoad = failedLoadText(event.reason);
setTimeout(() => {
if (event.defaultPrevented || document.readyState === 'loading' || !window.innerHeight) return;
for (const el of document.querySelectorAll('body *')) {
if (el.getBoundingClientRect().height > 0) return;
}
if (document.body?.innerText.trim()) return;
realParent.postMessage({ type: 'console', message: 'Uncaught Error: ' + (event.reason?.message || failedLoad || event.reason) }, '*');
}, 1000);
});

try {
(() => {
const u=URL;function guardAgainstLeaving(t,d,g){const{navigation:n}=t;if(t===t.top||!(n instanceof t.EventTarget&&"currentEntry"in n))return()=>{};const{document:o,navigator:s}=t,i="userAgentData"in s,v=i?/^about:/:/^(?!https?:|data:|blob:)/,c=a=>{const{canIntercept:f,destination:l,downloadRequest:h}=a;if(a.defaultPrevented||!a.cancelable||f||h!==null||v.test(l.url)||(a.preventDefault(),!o.hasFocus()||!i&&o.activeElement?.matches(":read-write")))return;const e=new u(l.url),r=new u(o.baseURI);e.protocol==="blob:"||e.origin!==r.origin?s.userActivation?.isActive!==!1&&d(e.href):i&&e.hash&&e.pathname+e.search===r.pathname+r.search&&g?.(e.hash.slice(1))};return n.addEventListener("navigate",c),()=>n.removeEventListener("navigate",c)}
guardAgainstLeaving(window, (href) => followLink(href, ""), (fragment) => {
if (false) moveAddress(fragment);
scrollToFragment(fragment, document.activeElement ?? document.documentElement);
});
})();
} catch (e) {}


try {
(() => {
function hearStoppedLinkClicks(o,l){const i=Reflect.get(o.EventTarget.prototype,"addEventListener"),r=o.setTimeout.bind(o);o.addEventListener("click",t=>{const s=t.target.closest?.("a, area[href], input, label, select, summary, textarea");if(!s?.matches("a, area")||!(t.isTrusted||s.hasAttribute("download")))return;const a=t.composedPath(),n=a.slice(a.indexOf(s),-1),c=e=>{e===t&&t.cancelBubble&&!t.defaultPrevented&&l(t,s)};for(const e of n)i.call(e,"click",c);r(()=>{for(const e of n)e.removeEventListener("click",c)})},!0)}
hearStoppedLinkClicks(window, (event, linkEl) => {

const href = resolvedHref(linkEl);
const elsewhere = /^(https?|blob-request|data):/.test(href) && !href.startsWith(new RealURL(linkEl.baseURI).origin + "/");
if (elsewhere && !linkEl.isContentEditable) onLinkClick(event);
});
})();
} catch (e) {}

try {
if (false) (() => {
const z=/^(text|search|url|tel|email|password|number|date|month|week|time|datetime-local)$/;function sendSubmitEvents(o,x){const{document:d,SubmitEvent:K}=o,{apply:C,get:m,getPrototypeOf:D}=Reflect,{stringify:I}=JSON,{max:R}=Math,q=String,s=o.HTMLFormElement.prototype,V=o.Document.prototype,p=m(s,"requestSubmit");let M=!p;const u=d.createElement("form");if(u.addEventListener("submit",t=>{M=!0,t.preventDefault(),t.stopPropagation()}),d.documentElement.append(u),u.requestSubmit?.(),u.remove(),M)return()=>{};const k=o.setTimeout.bind(o),_=o.clearTimeout.bind(o),c=(t,e)=>m(s,e,t),E=new WeakSet,H=t=>/^(submit|image)$/.test(t.type),f=(t,e)=>{if(E.has(t)||!c(t,"isConnected"))return;const n=V.hasFocus.call(d)?"reportValidity":"checkValidity";E.add(t);const r=(c(t,"noValidate")||e?.formNoValidate||s[n].call(t))&&s.dispatchEvent.call(t,new K("submit",{bubbles:!0,cancelable:!0,submitter:e}));E.delete(t),r&&(e?.formMethod||c(t,"method"))==="dialog"&&s.closest.call(t,"dialog")?.close(e?.getAttribute("value")??void 0)},T=t=>t.composedPath().find(e=>e.tagName==="BUTTON"||e.tagName==="INPUT");let b=0,S=0;const O=t=>{b+=t.filter(({target:e,attributeName:n,oldValue:r})=>!n||s.getAttribute.call(e,n)!==r).length},g=new o.MutationObserver(O),h=t=>{O(g.takeRecords());const e=[...c(t,"elements")];return I([b,e.map(n=>[n.checked,q(n.value)])])},N=(t,e)=>{for(const n of[d,t.getRootNode()])g.observe(n,{subtree:!0,childList:!0,attributeOldValue:!0,characterData:!0});return _(S),S=k(()=>g.disconnect(),1e3),h(e)},v=()=>{b++};let L;const F=t=>{const e=T(t);L=t.type==="keydown"&&t.key==="Enter"&&e?.form?N(e,e.form):void 0},P=new WeakMap,W=t=>{const e=T(t);if(e?.form){const n=N(e,e.form);P.set(e,t.isTrusted&&!t.detail&&L||n)}},A=new WeakSet,y=o.EventTarget.prototype,U=Object.freeze({__proto__:null,apply(t,e,n){C(t,e,n),e&&n[0]==="click"&&A.add(e)}}),B=m(y,"addEventListener");y.addEventListener=new Proxy(B,U);const j=t=>{const e=x?.(t);return!!(e?e.onClick:t.onclick)},$=(t,e)=>{const n=t.composedPath(),r=R(n.indexOf(e.form),n.indexOf(e)+1),i=e.hasAttribute("type");return n.slice(0,r).some(l=>j(l)||!i&&A.has(l))},w=Object.entries({click:W,copy:v,DOMActivate:t=>{const e=T(t);t.isTrusted&&e?.form&&H(e)&&!e.matches(":disabled")&&!$(t,e)&&h(e.form)===P.get(e)&&f(e.form,e)},keydown:F,keypress:t=>{const e=t.composedPath()[0],{form:n}=e,r=a=>a.tagName==="INPUT"&&z.test(a.type);if(!t.isTrusted||t.key!=="Enter"||!n||!r(e))return;const i=e.getRootNode(),l=[...c(n,"elements"),...D(i).querySelectorAll.call(i,"input[type=image]")].filter(a=>a.form===n);if(l.filter(r).length===1&&!l.some(H)){const a=L;k(()=>{!t.defaultPrevented&&h(n)===a&&f(n,null)})}},keyup:F,focusin:v,submit:v});for(const[t,e]of w)o.addEventListener(t,e,!0);return s.requestSubmit=function(t){p.call(this,t),f(this,t??null)},()=>{for(const[t,e]of w)o.removeEventListener(t,e,!0);s.requestSubmit=p,y.addEventListener=B}}
sendSubmitEvents(window);
})();
} catch (e) {}

try {
(() => {

const { AbortController, getSelection, HTMLInputElement, InputEvent, Intl, navigator, setTimeout } = window;
"use strict";var decimalComma=(()=>{var u=Object.defineProperty;var E=Object.getOwnPropertyDescriptor;var w=Object.getOwnPropertyNames;var h=Object.prototype.hasOwnProperty;var L=(n,e)=>{for(var t in e)u(n,t,{get:e[t],enumerable:!0})},I=(n,e,t,o)=>{if(e&&typeof e=="object"||typeof e=="function")for(let a of w(e))!h.call(n,a)&&a!==t&&u(n,a,{get:()=>e[a],enumerable:!(o=E(e,a))||o.enumerable});return n};var T=n=>I(u({},"__esModule",{value:!0}),n);var R={};L(R,{keepDecimalCommas:()=>D});function m(n={}){Object.assign(s,n),navigator.platform==="iPhone"?A():(navigator.userAgent.includes("; wv)")||k())&&C()}function k(){return/Android.* Chrome\//.test(navigator.userAgent)&&navigator.language.startsWith("es-")&&navigator.language!=="es-CR"}function A(){v(()=>!0);let n,e=!1;window.addEventListener("keydown",t=>{n=t.key===","&&!t.repeat?t:void 0,e=!1},!0),window.addEventListener("beforeinput",t=>{e=t.data===""},!0),window.addEventListener("keyup",t=>{let o=d(t);n&&e&&M(n,t)&&o?.inputMode==="decimal"&&f()&&g(o)},!0)}function C(){let n=()=>l(navigator.language)&&!l();v(n);let e;for(let t of["beforeinput","textInput"])window.addEventListener(t,o=>{e=d(o)?.value},!0),window.addEventListener(t,o=>{let a=d(o);o.data===","&&a&&(o.defaultPrevented||t==="textInput")&&a.matches(":focus")&&a.value===e&&n()&&f()&&x(a)&&(o.preventDefault(),g(a))})}function x(n){return["beforeinput","textInput"].every(e=>n.dispatchEvent(new InputEvent(e,{data:".",inputType:"insertText",bubbles:!0,cancelable:!0,composed:!0})))}function d(n){let[e]=n.composedPath();return e instanceof HTMLInputElement&&e.type==="number"&&e.inputMode!=="numeric"&&!/^\d+$/.test(e.step)?e:void 0}function M(n,e){return e.key===n.key&&e.target===n.target&&e.timeStamp-n.timeStamp<2}function g(n){let e=n.value;document.execCommand("insertText",!1,"."),/^-?\d+$/.test(e)&&n.value===e&&P(n)}function P(n){let e=new AbortController,t={signal:e.signal};n.addEventListener("keydown",()=>{e.abort(),getSelection()?.modify("move","forward","lineboundary")},t);for(let o of["pointerdown","blur"])n.addEventListener(o,()=>e.abort(),t)}function l(n){return 1.5.toLocaleString(n).includes(",")}var s={},c={};function f(n=1/0){let{timeZone:e}=new Intl.DateTimeFormat().resolvedOptions(),t=c[e]??(c[e]=K(e));for(let o=0;o<n&&!(e in s);o++){let{done:a,value:i}=t.next();a&&(s[e]=i)}return s[e]}function v(n){let e=!1,t=()=>{f(20)===void 0&&setTimeout(t)};for(let o of["focusin","keydown"])window.addEventListener(o,a=>{!e&&d(a)&&(e=!0,setTimeout(()=>{n()&&t()}))},!0)}function*K(n){let e=n.replace("Kyiv","Kiev").replace("Ho_Chi_Minh","Saigon").replace("Nuuk","Godthab").replace("Faroe","Faeroe").replace("Argentina/",""),t="ABCDEFGHIJKLMNOPQRSTUVWXYZ".split(""),o=navigator.languages.join().match(/\b[A-Z]{2}\b/g)??[];for(let a of[...o,...t.flatMap(i=>t.map(r=>i+r))]){let i=new Intl.Locale(`und-${a}`),r=i.getTimeZones?.()??[];if(r.includes(n)||r.includes(e)){let{language:b,region:p}=i.maximize();return l(p==="PY"?"es-PY":`${b}-${p}`)}yield}return!1}var y=!1;function D(){y||(y=!0,m({"Africa/Johannesburg":!1,"America/Costa_Rica":!1,"America/La_Paz":!1}))}return T(R);})();
decimalComma.keepDecimalCommas();
})();
} catch (e) {}

try {
(() => {
const m=1e3,b=Reflect.apply;function lacksWebgl(e,l=Object.getOwnPropertyDescriptor(e.HTMLCanvasElement.prototype,"getContext")?.value){if(typeof e.WebGLRenderingContext!="function")return!0;if(typeof l!="function")return!1;const u=e.document.createElement("canvas"),o=b(l,u,["webgl"])??b(l,u,["experimental-webgl"]);return o instanceof e.WebGLRenderingContext&&o.getExtension("WEBGL_lose_context")?.loseContext(),o===null}function watchWebgl(e,l){const u=e.setTimeout.bind(e),o=e.HTMLCanvasElement.prototype,i=Object.getOwnPropertyDescriptor(o,"getContext"),f=i?.value;if(!i||typeof f!="function")return()=>{};let s=!1,d=!1,p=!1,c=null;const g=new WeakSet,h=new WeakSet,C=t=>{const{width:n,height:r}=t.getBoundingClientRect();return t.isConnected&&t.ownerDocument===e.document&&n>0&&r>0},a=()=>{d||(d=p)},L=(t,n,r)=>{if(n!=="webgl"&&n!=="webgl2"&&n!=="experimental-webgl"){r&&h.add(t);return}if(r){c=!0;return}s||g.has(t)||(c??(c=!lacksWebgl(e,f)),!c&&(g.add(t),e.addEventListener("error",a),e.addEventListener("unhandledrejection",a),p=!0,u(()=>{p=!1},0),u(()=>{!s&&!h.has(t)&&(d||C(t))&&(s=!0,l())},1e3)))};return Object.defineProperty(o,"getContext",{...i,value:function(...n){const r=b(f,this,n);try{L(this,n[0],r!==null)}catch{}return r}}),()=>{s=!0,e.removeEventListener("error",a),e.removeEventListener("unhandledrejection",a),Object.defineProperty(o,"getContext",i)}}
watchWebgl(window, () => realParent.postMessage({ type: 'webglUnavailable' }, '*'));
})();
} catch (e) {}

        try {
          (() => {
            // A page may have a class Element of its own.
            const { Element, HTMLElement, ShadowRoot } = window;
            "use strict";var unusedEscape=(()=>{var s=Object.defineProperty;var h=Object.getOwnPropertyDescriptor;var w=Object.getOwnPropertyNames;var b=Object.prototype.hasOwnProperty;var g=(e,t)=>{for(var o in t)s(e,o,{get:t[o],enumerable:!0})},v=(e,t,o,r)=>{if(t&&typeof t=="object"||typeof t=="function")for(let n of w(t))!b.call(e,n)&&n!==o&&s(e,n,{get:()=>t[n],enumerable:!(r=h(t,n))||r.enumerable});return e};var _=e=>v(s({},"__esModule",{value:!0}),e);var L={};g(L,{watchUnusedEscape:()=>S});var T=/^(checkbox|radio|range|button|submit|reset|image)$/i;function d(e){return document.designMode==="on"?!0:A(e.composedPath()[0]??e.target)}function A(e){if(!(e instanceof Element))return!1;let t=e.closest("input,textarea,select");return t!==null&&!(t.tagName==="INPUT"&&T.test(t.getAttribute("type")??""))?!0:e instanceof HTMLElement&&e.isContentEditable}var N=/Mac/.test(navigator.platform);var q=Object.freeze({__frame_escape:!0,__fc_escape:!0});function x(e){return e instanceof HTMLElement&&e.popover!=="manual"}function P(e){return[document,...e.filter(t=>t instanceof ShadowRoot)]}function u(e){if(document.fullscreenElement)return!0;let t=P(e),o=()=>t.some(r=>r.querySelector("dialog:modal")!==null);try{return o()||t.some(r=>Array.from(r.querySelectorAll("[popover]:popover-open")).some(x))}catch{try{return o()}catch{return!1}}}function f(e){return R(e)&&!d(e)}function R(e){return!(e.defaultPrevented||e.repeat||e.isComposing||e.keyCode===229||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)}var a=new Set,m=new WeakSet,c={code:"",at:-1/0},M=10;typeof window<"u"&&(window.addEventListener("keydown",e=>{let{code:t,timeStamp:o}=e;(a.has(t)&&!e.metaKey||t===c.code&&o-c.at<M)&&m.add(e),a.add(t)},{capture:!0,passive:!0}),window.addEventListener("keyup",({code:e,key:t,timeStamp:o})=>{a.delete(e),c={code:e,at:o},t==="Meta"&&a.clear()},{capture:!0,passive:!0}),window.addEventListener("blur",()=>a.clear()));function p(e){return e.repeat||m.has(e)}var E=["keydown","keypress","keyup"];function S(e){let t=new WeakSet,o=EventTarget.prototype,r=Reflect.get(o,"addEventListener");r.call(window,"keydown",n=>{let i=n.composedPath();n instanceof KeyboardEvent&&n.key==="Escape"&&n.isTrusted&&!p(n)&&f(n)&&!u(i)&&!i.some(l=>t.has(l)||E.some(y=>Reflect.get(l,`on${y}`)))&&e()},!0),o.addEventListener=function(...n){let i=this??window;return E.includes(n[0])&&n[1]instanceof Object&&t.add(i),r.apply(i,n)}}return _(L);})();
            unusedEscape.watchUnusedEscape(() => realParent.postMessage({ type: 'unusedEscape' }, '*'));
          })();
        } catch (e) {}

        try {
          (() => {
            "use strict";var pageSight=(()=>{var q=Object.defineProperty;var Te=Object.getOwnPropertyDescriptor;var Se=Object.getOwnPropertyNames;var Ae=Object.prototype.hasOwnProperty;var be=(e,t)=>{for(var n in t)q(e,n,{get:t[n],enumerable:!0})},xe=(e,t,n,o)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of Se(t))!Ae.call(e,i)&&i!==n&&q(e,i,{get:()=>t[i],enumerable:!(o=Te(t,i))||o.enumerable});return e};var Ce=e=>xe(q({},"__esModule",{value:!0}),e);var at={};be(at,{followPageSight:()=>ct});var He;function Z(e){He?.(e)}function V(e,t,n){for(let o of e)n(o)&&e.delete(o);e.size>=256&&!e.has(t)&&e.delete(e.values().next().value),e.add(t)}function l(e,t,n,o){try{let i=e[t];if(typeof i!="function")return;e[t]=function(...c){let u=c[0];if(o){let a;try{a=o(this,c)}catch{}if(a!==void 0)return a}let s=i.apply(this,c);try{n?.(this)}catch{}return s===c[0]?u:s}}catch{}}var Pe=()=>{},ee;function te(){return ee??(ee=K(window))}function K(e){let t={media:new Set,contexts:new Set,outlets:new WeakMap,wakeLocks:new Set,gate:null,refuse:null,onStart:null,onStop:null},n=s=>t.gate?.(s),o=s=>{t.onStop?.(s)},i=e.HTMLMediaElement?.prototype;i&&(l(i,"play",s=>{V(t.media,s,a=>a.paused),t.onStart?.(s)},n),l(i,"pause",o));let c=e.AudioContext,u=e.AudioNode?.prototype;if(c?.prototype&&u){let{connect:s}=u,{createGain:a}=c.prototype,f=(m,L)=>{let C=m.context,j=L[0];if(C instanceof c&&j instanceof e.AudioDestinationNode&&j.context===C){let H=t.outlets.get(C);H||(H=a.call(C),s.call(H,j),t.outlets.set(C,H)),L[0]=H}},p=m=>{m instanceof c&&(V(t.contexts,m,L=>L.state==="closed"),t.onStart?.(m))};l(u,"connect",m=>p(m.context),f),l(u,"disconnect",void 0,f),l(c.prototype,"resume",e===window?void 0:p,n),l(c.prototype,"suspend",o)}try{let s=e.WakeLock?.prototype,a=s?.request;s&&typeof a=="function"&&(s.request=function(...f){if(t.refuse)return t.refuse();let p=a.apply(this,f);return Promise.resolve(p).then(m=>{V(t.wakeLocks,m,L=>L.released),t.onStart?.(m)},Pe),p})}catch{}return t}var Q=256,Re=3,y=new Map,k=new Set,S=new Set,g=new Map,v=new Map,P=new Set,w=new Map,R=new Set,N,G=new WeakMap,E=new Map,A=new Map,J=new Set,r=!1,d=!1,h=new Map,B=new Set,de=200,ne;var b=0,_=()=>{};function T(e,t){try{e?.(t)}catch{}}function Y(e){try{return new DOMException(e,"AbortError")}catch(t){return t}}var le=()=>Y("play() was not carried out because the artifact was hidden when it was called; call play() again if playback is still wanted"),Ne=()=>Y("The play() request was interrupted because the media was removed from the document");function x(e){return typeof e=="object"&&e!==null&&"paused"in e&&typeof e.pause=="function"}var W=(e,t)=>{let n=Object.getPrototypeOf(e);return t===void 0?Reflect.get(n,"muted",e):Reflect.set(n,"muted",t,e)};function fe(e){let t=W(e)===!0;if(t||W(e,!0),h.has(e)){t||h.set(e,!1);return}h.set(e,t),Object.defineProperty(e,"muted",{configurable:!0,get:()=>h.get(e),set:n=>{h.get(e)!==!!n&&(h.set(e,!!n),setTimeout(()=>e.dispatchEvent(new Event("volumechange"))))}})}function me(e){try{let t=h.get(e);h.delete(e),Reflect.deleteProperty(e,"muted"),W(e)!==t&&W(e,t)}catch{}}function M(e,t=!1){try{d&&(e.localName==="audio"||e.localName==="video")&&fe(e)}catch{}try{if(r&&!e.paused){b++;try{e.pause()}finally{b--}t&&!y.has(e)&&(k.size>=Q&&Fe(),k.add(e)),y.set(e,e.isConnected)}}catch{}}function _e(e){try{for(let{outlets:t}of E.keys()){let n=t.get(e);n&&d&&(n.gain.value=0,B.add(n))}}catch{}}function $(e){if(_e(e),!!r)try{if(R.has(e)||(R.add(e),e.addEventListener("statechange",he)),e.state==="running"){S.add(e),b++;try{Promise.resolve(e.suspend()).catch(_)}finally{b--}}}catch{}}function Fe(){for(let e of k)try{y.get(e)===!0&&!e.isConnected&&(y.delete(e),k.delete(e))}catch{}}function he(){$(this)}var We=e=>y.has(e)&&!k.has(e);function oe(e){try{let t=e.duration,n=typeof t=="number"&&t<=Re;return e.loop||e.muted||e.volume===0||!n}catch{return!0}}function Oe(e){if(x(e)){if(!r){M(e);return}return!e.paused&&b===0&&M(e,!0),ie(g,e,e.isConnected,!0)}if(r&&typeof e.resume=="function")return ie(v,e,!1,!1)}function ie(e,t,n,o){let i=e.get(t);if(i)i.connected=n;else{if(e.size>=Q)return o?Promise.reject(le()):void 0;let c=_,u=_;i={promise:new Promise((a,f)=>{c=a,u=f}),resolve:c,reject:u,connected:n},e.set(t,i)}return i.promise}function pe(e){try{Promise.resolve(e.release()).catch(_)}catch{}}function Ie(){return Promise.reject(new DOMException("The requesting page is not visible: the panel showing it is closed.","NotAllowedError"))}function De(e){x(e)?M(e,!0):"released"in e?r&&pe(e):$(e)}function je(e){if(!(b>0))if(x(e)){let t=g.get(e);g.delete(e),y.delete(e),k.delete(e),T(t?.reject,Y("The play() request was interrupted by a call to pause()"))}else{let t=v.get(e);v.delete(e),S.delete(e),T(t?.resolve)}}function O(e){x(e.target)&&M(e.target,!0)}var se=new WeakSet,qe=/^function focus\(\) \{\s*\[native code\]\s*\}$/;function Ve(e){if(e===null||se.has(e.HTMLElement))return;se.add(e.HTMLElement);let t=(n,o)=>{let i=n&&Reflect.get(n,o);typeof i=="function"&&Reflect.set(n,o,function(...c){if(!r||document.hasFocus()||navigator.userActivation?.isActive)return i.apply(this,c);if(Z(this),o==="select"){let u=this;try{u.setSelectionRange(0,u.value.length)}catch{}}})};qe.test(String(e.focus))&&t(e,"focus");for(let n of[e.HTMLElement,e.SVGElement,e.MathMLElement])t(n?.prototype,"focus");t(e.HTMLInputElement.prototype,"select"),t(e.HTMLTextAreaElement.prototype,"select")}function ce(e,t){let n=e.context;!r||n.state==="running"||"startRendering"in n||A.set(e,{at:performance.now(),args:t,stop:1/0})}function Ke(e,[t]){let n=A.get(e);n&&(n.stop=Number(t??0))}function Ge(e,t){let[n=0,o=0,i]=t.args,{buffer:c,loop:u,playbackRate:s}=e,a=i??1/0;i===void 0&&s&&!u&&(a=(c?.duration??0)-o);let f=e.context.currentTime,p=Math.max(n-f,0)+a/(s?.value||1);return Math.min(p,Math.max(t.stop-f,0))}function Be(){let e=new Map;for(let[t,n]of[...A].reverse())try{let o=t.context;if(!S.has(o)&&!v.has(o))continue;let i=J.has(o)?o:void 0,c=e.get(i)??new Map;e.set(i,c);let u=Math.max((n.args[0]??0)-o.currentTime,0),s=Math.round(u*1e3),a=c.get(s)??n;c.set(s,a);let f=a.at-n.at>100,p=(performance.now()-n.at)/1e3;f&&Ge(t,n)<p&&t.stop()}catch{}A.clear()}var ae=new WeakSet;function Ue(e){let t=e?.AudioScheduledSourceNode?.prototype,n=e?.AudioBufferSourceNode?.prototype;!t||!n||ae.has(t)||(ae.add(t),l(t,"start",void 0,ce),l(n,"start",void 0,ce),l(t,"stop",void 0,Ke))}function ze(e){try{let t=e?.speechSynthesis;t&&(t.speaking||t.pending)&&t.cancel()}catch{}}function ue(){try{for(let t of w.keys()){ze(t.defaultView);for(let n of t.querySelectorAll("iframe")){let o=D(n);o&&!w.has(o)&&F(n)}}let e=[...E.keys()].flatMap(({media:t})=>[...t]);for(let t of h.keys())t.ownerDocument.defaultView===null&&!e.includes(t)||!t.isConnected&&!t.autoplay&&t.paused?me(t):fe(t);for(let t of e)t.paused||M(t,!0)}catch{}}var re=new WeakSet;function Qe(e){try{let t=e?.SpeechSynthesis?.prototype;if(!e||!t||re.has(t))return;re.add(t);let n=Reflect.get(t,"speak"),o=e.SpeechSynthesisErrorEvent;t.speak=function(i){if(!d){n.call(this,i);return}let c=new o("error",{utterance:i,error:"canceled"});setTimeout(()=>i.dispatchEvent(c),de)}}catch{}}function D(e){try{return e.localName==="iframe"?e.contentDocument:null}catch{return null}}function F(e){d&&x(e)&&M(e,!0);let t=e.shadowRoot??D(e);t?.nodeType===9&&Le(t),t&&d&&U(t);for(let n of t?.querySelectorAll("*")??[])F(n)}function Je(e){try{for(let{addedNodes:t}of e)for(let n of t)if(n.nodeType===1){F(n);for(let o of n.querySelectorAll("*"))F(o)}}catch{}}function ve(e){try{F(e.target)}catch{}}function we(e){let t=G.get(e.HTMLElement);if(!t){let n=e.AudioNode?.prototype,o=n&&Reflect.get(n,"disconnect");if(t=K(e),G.set(e.HTMLElement,t),typeof o=="function"){let i=Reflect.get(n,"connect"),c=new WeakSet,u=(s,[a])=>{a===s.context.destination&&!c.has(s)&&(c.add(s),o.call(s,a),i.call(s,a))};l(n,"connect",void 0,u),l(n,"disconnect",void 0,u)}}return t}function ye(e){try{let t=D(e);t?.defaultView&&(X(t),we(t.defaultView))}catch{}}var Ye=e=>ye(e.target);function X(e=document){e.addEventListener("load",Ye,!0);for(let t of e.querySelectorAll("iframe"))ye(t)}function ke(e){e.gate=r||d?Oe:null,e.refuse=r?Ie:null,e.onStart=r||d?De:null,e.onStop=r||d?je:null}function Me(e,t){if(E.set(e,t),ke(e),r){for(let n of e.wakeLocks)pe(n);e.wakeLocks.clear()}for(let n of e.media)M(n);for(let n of e.contexts)$(n)}function $e(e,t){try{return t.closed||G.get(t.HTMLElement)!==e}catch{return!0}}function Xe(){for(let[e,t]of E)if(!(t===window||!$e(e,t))){E.delete(e);for(let n of e.contexts)S.delete(n),v.delete(n),R.delete(n),J.delete(n);for(let n of A.keys())e.contexts.has(n.context)&&A.delete(n)}}function Ee(e){try{e.removeEventListener("load",ve,!0),w.get(e)?.disconnect()}catch{}w.delete(e)}function Le(e){e.addEventListener("load",ve,!0),d&&Qe(e.defaultView);try{e!==document&&e.defaultView&&Me(we(e.defaultView),e.defaultView)}catch{}if(w.has(e))return;for(let n of w.keys())n.defaultView===null&&Ee(n);Xe();let t;try{Ve(e.defaultView),Ue(e.defaultView),t=new MutationObserver(Je),t.observe(e,{childList:!0,subtree:!0})}catch{}w.set(e,t)}function U(e){P.size>=Q&&P.clear(),P.add(e),e.addEventListener("play",O,!0),e.addEventListener("volumechange",O,!0)}var Ze=1e3,et="iframe, :not(:defined)";function tt(){let{hosts:e}=N??{},t=document.getElementsByTagName("*").length;if(!e||t<=Ze)return document.querySelectorAll("*");let n=new Set(document.querySelectorAll(et));for(let o of e){let i=o.deref();i?.getRootNode()===document&&n.add(i)}return n}function z(e){if(e.nodeType===9){let t=e;Le(t),U(t)}else d&&U(e);for(let t of e.querySelectorAll("audio,video"))M(t);for(let t of e===document?tt():e.querySelectorAll("*")){t.shadowRoot&&z(t.shadowRoot);let n=D(t);n&&z(n)}}function I(e,t){try{Promise.resolve(x(e)?e.play():e.resume()).then(t?.resolve,t?.reject??_)}catch(n){T(t?.reject,n)}}function ge(e,t){N=t??N,d=e===!0,nt(),clearInterval(ne),d&&(ue(),ne=setInterval(ue,de))}function nt(){if(r||d){N&&Me(N,window);try{z(document)}catch{}}else E.forEach((e,t)=>ke(t)),E.clear(),ot();if(!d){for(let e of h.keys())me(e);for(let e of B)try{e.gain.value=1}catch{}B.clear()}r||(it(),st())}function ot(){for(let e of w.keys())Ee(e);for(let e of P)try{e.removeEventListener("play",O,!0),e.removeEventListener("volumechange",O,!0)}catch{}P.clear();for(let e of R)try{e.removeEventListener("statechange",he)}catch{}R.clear()}function it(){for(let[e,t]of g)try{t.connected&&!e.isConnected?T(t.reject,Ne()):!We(e)&&!oe(e)?T(t.reject,le()):I(e,t)}catch(n){T(t.reject,n)}for(let[e,t]of y)try{let n=t&&!e.isConnected,o=k.has(e)&&!oe(e);!g.has(e)&&!n&&!o&&I(e)}catch{}y.clear(),k.clear(),g.clear()}function st(){Be(),J.clear();for(let e of S)try{!v.has(e)&&e.state!=="closed"&&I(e)}catch{}S.clear();for(let[e,t]of v)I(e,t);v.clear()}function ct(){let e=te();X();let t=!1,n=!1,o=()=>{t&&n&&window.storage?.list("").catch(()=>{})};return window.addEventListener("storage",()=>{n=!0,o()}),i=>{t=i,ge(i,e),o()}}return Ce(at);})();
            setOutOfSight = pageSight.followPageSight();
          })();
        } catch (e) {}

        try {
          (() => {
            const H=Reflect.apply,x=/^(pointer|mouse)(down|up)$|^touch(start|end)$|^click$/,R=500;function gateFocus(t,M){const o=t.document,a=o.hasFocus.bind(o),m=t.setTimeout.bind(t),g=t.queueMicrotask.bind(t),y=t.performance.now.bind(t.performance),L=t.Element;let l=null,i={},E=null,f=!1,d=!1,p=0;const r=(e,n)=>{const s=e,b=s[n];return s[n]=function(...v){const k=t.event;if(a()||y()<p||k?.isTrusted&&x.test(k.type)){H(b,this,v);return}E=o.activeElement,this instanceof L?(this===l||!f)&&(i={...this===l&&i,[n]:v},l=this,f=!0,g(()=>f=!1)):l??(l=o.body),d||(d=!0,M())},()=>{s[n]=b}},S=[r(t,"focus"),r(t.HTMLElement.prototype,"focus"),r(t.SVGElement.prototype,"focus"),r(t.HTMLInputElement.prototype,"select"),r(t.HTMLTextAreaElement.prototype,"select")];let u=null;const T=()=>{const e=u;if(u=null,!a())return;const n=l,s=i;l=null,i={},(o.activeElement===o.body||e===null&&o.activeElement===E)&&o.getSelection()?.isCollapsed!==!1&&(e===null||e==="mouse")&&(n?.localName==="iframe"&&n.blur(),n?.focus({...s.focus?.[0],...e!==null&&{preventScroll:!0}}),s.select&&n?.select())},h=new AbortController,c=(e,n,s=!1)=>t.addEventListener(e,n,{capture:s,signal:h.signal});c("pointerdown",e=>u=e.pointerType,!0),c("pointercancel",()=>u=null,!0),c("blur",()=>{u=null,p=0});for(const e of["pointerdown","contextmenu"])c(e,n=>{n.isTrusted&&(n.button>0||e==="contextmenu")&&(p=y()+R)},!0);return c("click",e=>{e.isTrusted&&u!==null&&!a()&&t.focus(),m(T,0)},!0),c("focus",()=>{d=!1,m(()=>u??T(),0)},!0),()=>{h.abort(),l=null,S.forEach(e=>e())}}
            gateFocus(window, () => realParent.postMessage({ type: 'focusRefused' }, '*'));
          })();
        } catch (e) {}


forwardConsole(window.console, (line) => realParent.postMessage({ type: 'console', message: line }, '*'));
})();
</script>
<style id="claude-scrollbar">@layer claude-scrollbar{*{scrollbar-width:thin}html{scrollbar-color:rgb(128 128 128 / 50%) transparent}}</style><script>
(function(){"use strict";if(window.__coworkHtmlReviewGuest)return;window.__coworkHtmlReviewGuest=2;var READY_TYPE= "__cowork_html_review_ready__";var SEL_CLASS="__cwhr-sel";var CONTEXT_LEN=32;var EXACT_CAP=1000;var port=null;var mode=false;var chordLive=false;var altLive=false;var altText=false;var aiming=false;var altPress=false;var tookWords=false;var pointerEl=null;var overField=false;var pins=[];var quotes=[];var quoteRanges=Object.create(null);var hoverEl=null;var selected=null;var hasTextSel=false;var rafPending=false;var _MessageChannel=window.MessageChannel;var _topPost=window.top.postMessage.bind(window.top);var _frame=window.frameElement;function scaled(px){return _frame&&_frame.offsetWidth?px*_frame.getBoundingClientRect().width/ _frame.offsetWidth:px;}function scaledBox(r){var k=scaled(1);return{x:r.left*k,y:r.top*k,w:r.width*k,h:r.height*k};}function visibleText(el){var t=typeof el.innerText==="string"?el.innerText:(el.textContent||"");return t.replace(/\s+/g," ").trim();}var BUBBLE_CURSOR= "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'24'%20height%3D'24'%20viewBox%3D'0%200%2024%2024'%3E%3Cpath%20d%3D'M12%20.5h0A11.5%2011.5%200%200%201%2023.5%2012v0A11.5%2011.5%200%200%201%2012%2023.5H2.5a2%202%200%200%201-2-2V12A11.5%2011.5%200%200%201%2012%20.5Z'%20fill%3D'%23fff'%20stroke%3D'rgba(0%2C0%2C0%2C0.22)'%20stroke-width%3D'1'%2F%3E%3C%2Fsvg%3E\") 1 23, url(\"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACjklEQVR4AbRWS2gaURR9TGpiFTUEWpKQkA+EruqizWcRSBRT/G8KKpXiyo0ra1fVNiDFLmypFUo3iht/iO4Uay1FGwtFECl1p6KWLly4CGqrSMTY+wRFQ7WhGYd7Zu697845b+7M8B6BJh+UxcXFG3a7XeTxeHQAC+C12+1+ZLPZhHgMbp8FjLWxAkaj8U48Hg8lEomfIpEoLBaLLTKZTAd4LJFI3kD8HsZ+xGKxoMFgYI9T+JvAtUAg8FylUn3hcDj8ra0t6vLyMmKxWIhCofSAfZyDMRqXy+Wr1eqvPp/vKYjMAEZsRMDpdN6MRCKf+Xz+8cbGBm2kckIAtXShUGgKh8Mnfr9/Ybh0IKDT6a4vLS19EggE+wwGY7jmUj6TyUTQyv35+fmP0MbBexkISKVS+97e3u1LsU0oAo67Go3G1i/pCZjN5t3Nzc0H/zPzPlH/ip8EWvbQYrHs4hwWmN3e3n62traGfZy7MtbX12fYbPYTIKIQOzs7C6urq/cgINVWVlaO4EtjEXq9nken06mksgMZtJthtVp5xNzcHBsEIEWu0Wg0RKVS2USz2WTigFx6hPCkMTfRarXgB6WQzd/j63Q6bdK+nB7j0KnRaCCCIMpTE4D2oEql8m1qAvV6/VSr1U5PIJvN+qFjv6fyBIVC4ZfD4XgJAmekC9RqNZROp1+FQqESCCDSBWCVO1EoFC8wOQZpAnjm0Wj0O/xX94H4HNAzotvtNnreFU6lUgllMplAMpnclcvlp8NURC6Xi8BLGc5N9NvtNqpWq6hcLqN8Pn8OLUkAMe/g4EAOG4WzizcTJpPpA6zFIpfL9Ra2I45/IRgM2lKp1LtisXjs9XpvHR4eHimVythF4n78BwAA//8r8OPFAAAABklEQVQDAPCY8Oae0TJxAAAAAElFTkSuQmCC\") 1 23, default";function injectStyle(){var style=document.createElement("style");var ANY=":not(#__cwhr_)";var MODE="html[data-cwhr-mode]";var COMPOSING=MODE+"[data-cwhr-composing]";var AIM="html[data-cwhr-aim]";style.textContent="."+SEL_CLASS+"{outline:1px solid hsl(40 70% 40%) !important;outline-offset:0;}"+MODE+ANY+","+MODE+" "+ANY+"{cursor:"+BUBBLE_CURSOR+" !important;}"+COMPOSING+ANY+","+COMPOSING+" "+ANY+"{cursor:default !important;}"+AIM+ANY+","+AIM+" "+ANY+"{cursor:"+BUBBLE_CURSOR+" !important;}";(document.head||document.documentElement).appendChild(style);}function isUnique(sel){try{return document.querySelectorAll(sel).length===1;}catch(e){return false;}}function hasInvisibles(s){for(var i=0;i<s.length;i++){var c=s.codePointAt(i);if(c>0xffff)i++;if(c<=0x1f||c===0x061c||c===0x070f||c===0xad||(c>=0x7f&&c<=0x9f)||c===0x115f||c===0x1160||c===0x180e||(c>=0x200b&&c<=0x200f)||(c>=0x202a&&c<=0x202e)||(c>=0x2060&&c<=0x2064)||(c>=0x2066&&c<=0x2069)||c===0x3164||c===0xfeff||(c>=0xfff9&&c<=0xfffb)||c===0xffa0||(c>=0xe0000&&c<=0xe007f)){return true;}}return false;}function escapeAttr(v){return String(v).replace(/\\/g,"\\\\").replace(/"/g,'\\"');}function selectorFor(el){if(el.id&&!hasInvisibles(el.id)&&isUnique("#"+CSS.escape(el.id))){return"#"+CSS.escape(el.id);}for(var i=0;i<el.attributes.length;i++){var attr=el.attributes[i];if(attr.name.indexOf("data-")===0&&attr.value&&!hasInvisibles(attr.value)){var dataSel="["+attr.name+'="'+escapeAttr(attr.value)+'"]';if(isUnique(dataSel))return dataSel;}}var parts=[];var cur=el;while(cur&&cur!==document.body&&cur.nodeType===1&&parts.length<10){var sel=cur.tagName.toLowerCase();var parent=cur.parentElement;if(parent){var sameTag=[];for(var c=0;c<parent.children.length;c++){if(parent.children[c].tagName===cur.tagName)sameTag.push(parent.children[c]);}if(sameTag.length>1){sel+=":nth-of-type("+(sameTag.indexOf(cur)+1)+")";}}parts.unshift(sel);if(parent&&parent.id&&!hasInvisibles(parent.id)&&isUnique("#"+CSS.escape(parent.id))){parts.unshift("#"+CSS.escape(parent.id));return parts.join(" > ");}cur=parent;}if(cur===document.body){parts.unshift("body");return parts.join(" > ");}return":not(*)";}function descriptorFor(el){var tag="<"+el.tagName.toLowerCase()+">";var idPart=el.id?" #"+el.id:"";var text=visibleText(el).slice(0,60);var textPart=text?' "'+text+'"':"";var section=el.parentElement;while(section&&(!section.id||section.id.indexOf("artifacts-component-root")===0)){section=section.parentElement;}var sectionPart=section&&section.id?" in #"+section.id:"";return(tag+idPart+textPart+sectionPart).slice(0,400);}function textOffset(node,offset){var body=document.body;if(!body)return-1;try{var pre=document.createRange();pre.selectNodeContents(body);pre.setEnd(node,offset);return pre.toString().length;}catch(e){return-1;}}function rangeForOffsets(start,end){var body=document.body;if(!body)return null;var walker=document.createTreeWalker(body,NodeFilter.SHOW_TEXT);var acc=0;var range=document.createRange();var haveStart=false;var t;while((t=walker.nextNode())){var next=acc+t.length;if(!haveStart&&start<next){range.setStart(t,start-acc);haveStart=true;}if(haveStart&&end<=next){range.setEnd(t,end-acc);return range;}acc=next;}return null;}function locateQuote(text,q){var ex=q.exact;if(!ex)return null;var hint=q.startOffset>=0?q.startOffset:0;if(text.slice(hint,hint+ex.length)===ex){return{start:hint,end:hint+ex.length};}var best=-1;var bestScore=-1;var bestDist=Infinity;var scanned=0;for(var idx=text.indexOf(ex);idx!==-1&&++scanned<=1000;idx=text.indexOf(ex,idx+1)){var before=text.slice(Math.max(0,idx-CONTEXT_LEN),idx);var after=text.slice(idx+ex.length,idx+ex.length+CONTEXT_LEN);var sc=0;for(var i=1;i<=q.prefix.length&&i<=before.length;i++){if(q.prefix[q.prefix.length-i]!==before[before.length-i])break;sc++;}for(var j=0;j<q.suffix.length&&j<after.length;j++){if(q.suffix[j]!==after[j])break;sc++;}var dist=Math.abs(idx-hint);if(sc>bestScore||(sc===bestScore&&dist<bestDist)){best=idx;bestScore=sc;bestDist=dist;}}return best===-1?null:{start:best,end:best+ex.length};}function collectLineRects(range,cap){var out=[];var rects=range.getClientRects();for(var i=0;i<rects.length&&out.length<cap;i++){var r=rects[i];if(r.width>0&&r.height>0){out.push(scaledBox(r));}}return out;}function reportTextSel(full,alt){if(!port)return;var sel=window.getSelection();var r=sel&&!sel.isCollapsed&&sel.rangeCount>0?sel.getRangeAt(0):null;if(!r||!document.body||!document.body.contains(r.commonAncestorContainer)){if(hasTextSel){hasTextSel=false;port.postMessage({type:"textClear"});}return;}hasTextSel=true;var br=r.getBoundingClientRect();var msg={type:"textCapture",rect:scaledBox(br),lineRects:collectLineRects(r,80),};if(full){var live=document.body.textContent||"";var so=textOffset(r.startContainer,r.startOffset);var eo=textOffset(r.endContainer,r.endOffset);if(so<0||eo<0||eo<=so){hasTextSel=false;port.postMessage({type:"textClear"});return;}var capped=Math.min(eo,so+EXACT_CAP);if(capped<eo){var hc=live.charCodeAt(capped-1);if(hc>=0xd800&&hc<=0xdbff)capped--;}if(capped<=so){port.postMessage(msg);return;}var pStart=Math.max(0,so-CONTEXT_LEN);var pc=live.charCodeAt(pStart);if(pc>=0xdc00&&pc<=0xdfff)pStart++;var sEnd=Math.min(live.length,capped+CONTEXT_LEN);if(sEnd<live.length){var sc=live.charCodeAt(sEnd-1);if(sc>=0xd800&&sc<=0xdbff)sEnd--;}msg.exact=live.slice(so,capped);msg.prefix=live.slice(pStart,so);msg.suffix=live.slice(capped,sEnd);msg.startOffset=so;msg.endOffset=capped;msg.alt=alt===true;}port.postMessage(msg);}function clearSelection(){if(selected){selected.classList.remove(SEL_CLASS);selected=null;}}var cursorPending=false;var cursorX=-1;var cursorY=-1;function flushCursor(){cursorPending=false;if(!port)return;var hover=null;if(hoverEl&&hoverEl.nodeType===1&&hoverEl!==document.body&&hoverEl!==document.documentElement){var r=hoverEl.getBoundingClientRect();if(r.width>0||r.height>0){hover=scaledBox(r);}}port.postMessage({type:"cursor",x:scaled(cursorX),y:scaled(cursorY),hover:hover});}function scheduleCursor(){if(!cursorPending){cursorPending=true;requestAnimationFrame(flushCursor);}}function isField(t){return!!t&&(t.isContentEditable===true||t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT");}function aims(ev){return altLive&&!mode&&!overField&&ev.altKey&&!ev.ctrlKey&&!ev.metaKey&&!ev.shiftKey&&!document.pointerLockElement&&!document.fullscreenElement;}function setAiming(on){if(on===aiming)return;aiming=on;document.documentElement.toggleAttribute("data-cwhr-aim",on);if(!on&&!mode)hideHover();}function deepTarget(ev){return ev.composedPath?ev.composedPath()[0]:ev.target;}function onAltKey(ev){if(altPress)return;setAiming(!!pointerEl&&aims(ev));if(aiming){hoverEl=pointerEl;cursorX=cursorY=0;scheduleCursor();}}function onMouseDown(ev){overField=isField(deepTarget(ev));altPress=ev.button===0&&aims(ev);if(!altPress)return;window.focus();var s=window.getSelection();if(s&&!s.containsNode(ev.target,true))s.removeAllRanges();}function onMouseMove(ev){pointerEl=ev.target;if(!(ev.buttons&1)){altPress=false;overField=isField(deepTarget(ev));setAiming(aims(ev));}if(!(mode||aiming)||!port)return;var de=document.documentElement;if(ev.clientX>=de.clientWidth||ev.clientY>=de.clientHeight){cursorX=-1;cursorY=-1;hoverEl=null;scheduleCursor();return;}cursorX=ev.clientX;cursorY=ev.clientY;hoverEl=ev.target;scheduleCursor();}function hideHover(){cursorX=-1;cursorY=-1;hoverEl=null;scheduleCursor();}function onMouseLeave(){pointerEl=null;setAiming(false);if(mode&&port)hideHover();}function onClick(ev){if(!port)return;var alt=altPress&&!mode&&ev.detail>0;altPress=false;if(!mode&&!alt){var s=window.getSelection();if(!s||s.isCollapsed)port.postMessage({type:"clickAway"});return;}ev.preventDefault();ev.stopImmediatePropagation();if(alt&&tookWords)return;var el=ev.target;if(!el||el.nodeType!==1||el===document.documentElement)return;if(el===document.body&&el.firstElementChild){}clearSelection();selected=el;el.classList.add(SEL_CLASS);var rect=el.getBoundingClientRect();var pinX=rect.width>0?(ev.clientX-rect.left)/ rect.width:0.5;var pinY=rect.height>0?(ev.clientY-rect.top)/ rect.height:0.5;port.postMessage({type:"capture",selector:selectorFor(el).slice(0,1000),textHint:visibleText(el).slice(0,300),descriptor:descriptorFor(el),pinX:Math.min(1,Math.max(0,pinX)),pinY:Math.min(1,Math.max(0,pinY)),clientX:scaled(ev.clientX),clientY:scaled(ev.clientY),rectLeft:scaled(rect.left),rectTop:scaled(rect.top),alt:alt,});}var keyEl=null;var keyAt=-1;function collectBlocks(el,out){for(var c=el.firstElementChild;c&&out.length<2000;c=c.nextElementSibling){var drawn=c.getClientRects().length>0;var own=/^(tr|img|svg|canvas|video|iframe|input|select|textarea|button|pre)$/i.test(c.tagName);for(var n=c.firstChild;n&&!own;n=n.nextSibling)own=n.nodeType===3&&/\S/.test(n.data);if(drawn&&own)out.push(c);var inner=!own||c.querySelector("p,h1,h2,h3,h4,h5,h6,li")?c:null;if(inner&&(drawn||getComputedStyle(c).display==="contents"))collectBlocks(inner,out);}return out;}function step(by){if(!mode||by===null)return onMouseLeave();var blocks=collectBlocks(document.body,[]);var i=blocks.indexOf(keyEl);if(i<0&&keyEl)i=keyAt;if(i<0)i=blocks.findIndex(function(b){return b.getBoundingClientRect().top>=0;});else i+=by;i=Math.max(0,Math.min(blocks.length-1,i));keyEl=hoverEl=blocks[i]||null;keyAt=i;if(!keyEl)return;keyEl.scrollIntoView({block:"nearest",inline:"nearest",behavior:"instant"});cursorX=cursorY=0;scheduleCursor();var tag=keyEl.tagName.toLowerCase();var label=keyEl.getAttribute("aria-label");var drawn=tag==="svg"||tag==="canvas"||keyEl.getAttribute("role")==="img";var text=(drawn&&label)||visibleText(keyEl)||keyEl.getAttribute("alt")||label||"";port.postMessage({type:"block",text:text.slice(0,300),tag:tag,index:i,count:blocks.length});}function pick(){if(!mode||!keyEl||!keyEl.isConnected)return;var r=keyEl.getBoundingClientRect();var nothing=function(){};onClick({target:keyEl,clientX:Math.max(0,r.left)+Math.min(12,r.width/ 2),clientY:Math.max(0,r.top)+Math.min(12,r.height/ 2),preventDefault:nothing,stopImmediatePropagation:nothing,});}function reportRects(){rafPending=false;if(!port)return;if(selected){var sr=scaledBox(selected.getBoundingClientRect());port.postMessage({type:"selRect",left:sr.x,top:sr.y,w:sr.w,h:sr.h,found:(sr.w>0||sr.h>0)&&document.documentElement.contains(selected),});}var rects=[];for(var i=0;i<pins.length;i++){var p=pins[i];var el=null;try{el=document.querySelector(p.selector);}catch(e){el=null;}if(!el){rects.push({id:p.id,x:0,y:0,found:false});continue;}var r=el.getBoundingClientRect();if(r.width===0&&r.height===0){rects.push({id:p.id,x:0,y:0,found:false});continue;}rects.push({id:p.id,x:scaled(r.left+p.pinX*r.width),y:scaled(r.top+p.pinY*r.height),found:true,});}var quoteRects=[];if(quotes.length>0){var live=null;for(var qi=0;qi<quotes.length;qi++){var q=quotes[qi];var qr=quoteRanges[q.id];if(qr===undefined){if(live===null){live=(document.body&&document.body.textContent)||"";}var loc=locateQuote(live,q);qr=(loc&&rangeForOffsets(loc.start,loc.end))||null;quoteRanges[q.id]=qr;}var qlr=qr?collectLineRects(qr,80):[];quoteRects.push(qlr.length>0?{id:q.id,found:true,lineRects:qlr}:{id:q.id,found:false,lineRects:[]});}}if(revealId!==null&&!revealed&&reveal())return reportRects();sentScrollY=window.scrollY||0;port.postMessage({type:"rects",rects:rects,quoteRects:quoteRects,scrollY:sentScrollY,reveal:revealId,});}var revealId=null;var revealed=false;function endReveal(){revealId=null;}function revealAgain(){revealed=false;scheduleRects();}function reveal(){var pin=pins.find(function(p){return p.id===revealId;});var range=quoteRanges[revealId];var el=null;try{el=pin?document.querySelector(pin.selector):range&&range.startContainer.parentElement;}catch(e){return;}if(!el||(pin?el:range).getBoundingClientRect().height===0)return;revealed=true;function spot(){var r=(pin?el:range).getBoundingClientRect();return{x:r.left+(pin?pin.pinX*r.width:1),y:r.top+(pin?pin.pinY*r.height:1),};}var at=spot();if(el.contains(document.elementFromPoint(at.x,at.y)))return;function centre(scroller,style,r){var p=spot();var locked=/hidden|clip/;var movesX=!locked.test(style.overflowX)&&(p.x<r.left||p.x>r.right);scroller.scrollBy({left:movesX?p.x-(r.left+r.right)/ 2:0,top:locked.test(style.overflowY)?0:p.y-(r.top+r.bottom)/ 2,behavior:"instant",});}var root=document.documentElement;for(var box=el;box!==root;box=box.parentElement){var own=getComputedStyle(box);if(box!==el||!pin)centre(box,own,box.getBoundingClientRect());if(own.position==="fixed")return true;}var page=getComputedStyle(root).overflow==="visible"?document.body:root;centre(window,getComputedStyle(page),new DOMRect(0,0,window.innerWidth,window.innerHeight));return true;}function scheduleRects(){if(rafPending)return;rafPending=true;var done=false;function run(){if(done)return;done=true;reportRects();}requestAnimationFrame(run);setTimeout(run,150);}var sentScrollY=0;function scheduleAnchoredRects(){if(selected||pins.length>0||quotes.length>0)scheduleRects();}function setMode(on){mode=!!on;setAiming(false);document.documentElement.toggleAttribute("data-cwhr-mode",mode);if(!mode){hoverEl=keyEl=null;if(altLive)hideHover();clearSelection();}}function setComposing(open){document.documentElement.toggleAttribute("data-cwhr-composing",!!open);}function onPortMessage(ev){var data=ev.data;if(!data)return;if(data.type==="mode")setMode(data.on);else if(data.type==="composing")setComposing(data.open);else if(data.type==="chordLive")chordLive=!!data.on;else if(data.type==="alt"){altLive=!!data.on;altText=!!data.text;setAiming(false);}else if(data.type==="step")step(data.by);else if(data.type==="pick")pick();else if(data.type==="reveal"){revealId=data.id;revealed=false;reportRects();}else if(data.type==="pins"){pins=Array.isArray(data.pins)?data.pins:[];scheduleRects();}else if(data.type==="quotes"){quotes=Array.isArray(data.quotes)?data.quotes:[];quoteRanges=Object.create(null);scheduleRects();}else if(data.type==="clearSelection"){clearSelection();}else if(data.type==="clearTextSel"){var ts=window.getSelection();if(ts)ts.removeAllRanges();if(hasTextSel)port.postMessage({type:"textClear"});hasTextSel=false;}else if(data.type==="restoreScroll"){var ry=Number(data.y);if(isFinite(ry)&&ry>0){window.scrollTo(0,ry);window.addEventListener("load",function(){window.scrollTo(0,ry);});}}}function start(){injectStyle();var channel=new _MessageChannel();port=channel.port1;port.onmessage=onPortMessage;_topPost({type:READY_TYPE,token:"f4e05dc0-8bdd-4861-bbd7-4f4571430504"},"*",[channel.port2]);document.addEventListener("mousemove",onMouseMove,true);document.documentElement.addEventListener("mouseleave",onMouseLeave);document.addEventListener("click",onClick,true);function onSelCommit(){reportTextSel(true);}document.addEventListener("mousedown",onMouseDown,true);document.addEventListener("mouseup",function(){var s=window.getSelection();tookWords=altPress&&altText&&!!s&&/\S/.test(s.toString());reportTextSel(true,tookWords);},true);document.addEventListener("dragstart",function(ev){if(altPress)ev.preventDefault();},true);document.addEventListener("keyup",onSelCommit,true);document.addEventListener("keyup",onAltKey,true);document.addEventListener("keydown",onAltKey,true);window.addEventListener("blur",function(){setAiming(false);});document.addEventListener("selectionchange",function(){var s=window.getSelection();if(hasTextSel&&(!s||s.isCollapsed))reportTextSel(false);});document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&port)port.postMessage({type:"dismiss"});if(chordLive&&port&&ev.altKey){var editable=isField(deepTarget(ev));if(!editable&&ev.code==="KeyC"&&!ev.metaKey&&!ev.ctrlKey&&!ev.shiftKey)ev.preventDefault();if(!ev.repeat){port.postMessage({type:"chord",key:ev.key,code:ev.code,meta:ev.metaKey,ctrl:ev.ctrlKey,shift:ev.shiftKey,composing:ev.isComposing===true,editable:editable,});}}},true);var textSelPending=false;function scheduleTextSel(){if(textSelPending)return;textSelPending=true;requestAnimationFrame(function(){textSelPending=false;reportTextSel(false);});}function onLayoutChange(){scheduleRects();if((mode||aiming)&&hoverEl)scheduleCursor();if(hasTextSel)scheduleTextSel();}window.addEventListener("scroll",onLayoutChange,true);window.addEventListener("resize",onLayoutChange);window.addEventListener("resize",revealAgain);window.addEventListener("load",revealAgain);["wheel","pointerdown","mousedown","keydown"].forEach(function(type){window.addEventListener(type,endReveal,{capture:true,passive:true});});var observer=new MutationObserver(function(){quoteRanges=Object.create(null);scheduleAnchoredRects();if(hasTextSel)scheduleTextSel();});function observe(){if(document.body)observer.observe(document.body,{childList:true,subtree:true});}if(document.body)observe();else document.addEventListener("DOMContentLoaded",observe);setInterval(function(){if((window.scrollY||0)!==sentScrollY)scheduleRects();else scheduleAnchoredRects();},2000);}if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",start);}else{start();}})();
</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>생일 축하해요</title>
<link href="https://fonts.googleapis.com/css2?family=Gowun+Batang:wght@400;700&amp;family=Nanum+Pen+Script&amp;display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:linear-gradient(#0f1233,#3b2f63 55%,#b9738f 90%,#f2b5a0) fixed;color:#fff6ee;font-family:'Gowun Batang',serif;min-height:100vh;text-align:center;padding:56px 22px 100px;overflow-x:hidden}
h1{font:700 clamp(1.8rem,7vw,2.8rem)/1.6 'Gowun Batang',serif;word-break:keep-all;text-shadow:0 0 24px #ffd9a899}
#hint{margin-top:10px;opacity:.75;font-size:.9rem}
#cake{width:min(320px,90vw);margin:28px auto;cursor:pointer;border:0;background:none;display:block;filter:drop-shadow(0 16px 24px #0005)}
.flame{transform-box:fill-box;transform-origin:50% 100%;animation:f .7s ease-in-out infinite alternate;transition:opacity .5s}
@keyframes f{to{transform:scale(.93,1.07) rotate(3deg)}}
.out .flame{opacity:0}
#letter{max-width:440px;margin:0 auto;color:#4a3342;background:repeating-linear-gradient(#fffaf3 0 39px,#ead9d0 39px 40px);border-radius:4px;padding:40px 30px;font:1.6rem/40px 'Nanum Pen Script',cursive;white-space:pre-wrap;word-break:keep-all;text-align:left;box-shadow:0 24px 50px #0005;display:none}
#letter.show{display:block;animation:up 1.6s ease both}
@keyframes up{from{opacity:0;transform:translateY(40px)}}
[contenteditable=true]{outline:1px dashed #ffd9a8;outline-offset:6px}
.bar{position:fixed;bottom:18px;left:0;right:0;display:flex;justify-content:center;gap:10px}
.bar button{font:.9rem 'Gowun Batang',serif;border:1px solid #fff8;border-radius:30px;padding:11px 20px;background:#1a1640cc;color:#fff;cursor:pointer}
.c{position:fixed;bottom:-20px;width:7px;height:7px;border-radius:50%;background:#ffe2b0;box-shadow:0 0 12px 4px #ffc77a88;pointer-events:none;animation:d ease-in forwards}
@keyframes d{to{transform:translate(30px,-105vh);opacity:0}}
.star{position:fixed;width:2px;height:2px;border-radius:50%;background:#fff;z-index:-1;animation:t 2s infinite alternate}
@keyframes t{to{opacity:.15}}
#intro{position:fixed;inset:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:70px;background:linear-gradient(#0f1233,#3b2f63 65%,#b9738f);transition:opacity .8s,visibility .8s}
#intro.gone{opacity:0;visibility:hidden}
.small{font-size:.85rem;opacity:.7}
#env{position:relative;width:min(300px,82vw);aspect-ratio:3/2;border:0;background:none;cursor:pointer;perspective:800px;filter:drop-shadow(0 20px 30px #0007)}
#env span{position:absolute;inset:0}
#env .back{background:#d9b4a8;border-radius:6px}
#env .paper{inset:10px 14px;background:#fffaf3;color:#4a3342;font:1.8rem 'Nanum Pen Script',cursive;padding-top:18px;transition:transform 1s .7s}
#env .front{background:#f3dcd0;clip-path:polygon(0 0,50% 55%,100% 0,100% 100%,0 100%);border-radius:6px}
#env .flap{bottom:40%;background:#ead0c4;clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:top;transition:transform .7s,z-index 0s .35s;z-index:2}
#env .seal{inset:auto;left:calc(50% - 24px);top:calc(60% - 24px);width:48px;height:48px;border-radius:50%;background:#a93350;color:#fff;line-height:48px;z-index:3;transition:opacity .3s}
#env.open .flap{transform:rotateX(180deg);z-index:0}
#env.open .seal{opacity:0}
#env.open .paper{transform:translateY(-55%)}
.bar{z-index:3}
.candle .flame{opacity:0}
.candle.lit .flame{opacity:1}
.out .candle.lit .flame{opacity:0}
.mf{animation:t .25s infinite alternate}
/* 봉투: 뒷면 0 < 열린 덮개 1 < 카드 2 < 앞면 3 < 닫힌 덮개 4 */
#env .back{z-index:0}
#env .paper{z-index:2;transition:transform 1.1s cubic-bezier(.45,0,.25,1)}
#env .front{z-index:3}
#env .flap{z-index:4;transition:transform .8s ease,z-index 0s .4s,opacity .8s,translate .9s}
#env.open .flap{z-index:1}
#env .back,#env .front{transition:opacity .8s,translate .9s ease-in}
#env.open .paper{transform:translateY(-68%)}
#env.out .back,#env.out .front,#env.out .flap{opacity:0;translate:0 90px}
#env.out .paper{transform:translateY(0) scale(1.15);box-shadow:0 16px 40px #0006}
#cake{touch-action:none;user-select:none;-webkit-user-select:none}
#match{cursor:grab}
/* 밤하늘 */
html{background:#02040c}
body{background:none}
#sky{position:fixed;inset:0;width:100%;height:100%;z-index:-1}
#intro{background:none}
body:has(#intro:not(.gone))>:is(h1,#hint,#cake){visibility:hidden}
#env .seal{z-index:5}
</style>
<style>.__cwhr-sel{outline:1px solid hsl(40 70% 40%) !important;outline-offset:0;}html[data-cwhr-mode]:not(#__cwhr_),html[data-cwhr-mode] :not(#__cwhr_){cursor:url("data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'24'%20height%3D'24'%20viewBox%3D'0%200%2024%2024'%3E%3Cpath%20d%3D'M12%20.5h0A11.5%2011.5%200%200%201%2023.5%2012v0A11.5%2011.5%200%200%201%2012%2023.5H2.5a2%202%200%200%201-2-2V12A11.5%2011.5%200%200%201%2012%20.5Z'%20fill%3D'%23fff'%20stroke%3D'rgba(0%2C0%2C0%2C0.22)'%20stroke-width%3D'1'%2F%3E%3C%2Fsvg%3E") 1 23, url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACjklEQVR4AbRWS2gaURR9TGpiFTUEWpKQkA+EruqizWcRSBRT/G8KKpXiyo0ra1fVNiDFLmypFUo3iht/iO4Uay1FGwtFECl1p6KWLly4CGqrSMTY+wRFQ7WhGYd7Zu697845b+7M8B6BJh+UxcXFG3a7XeTxeHQAC+C12+1+ZLPZhHgMbp8FjLWxAkaj8U48Hg8lEomfIpEoLBaLLTKZTAd4LJFI3kD8HsZ+xGKxoMFgYI9T+JvAtUAg8FylUn3hcDj8ra0t6vLyMmKxWIhCofSAfZyDMRqXy+Wr1eqvPp/vKYjMAEZsRMDpdN6MRCKf+Xz+8cbGBm2kckIAtXShUGgKh8Mnfr9/Ybh0IKDT6a4vLS19EggE+wwGY7jmUj6TyUTQyv35+fmP0MbBexkISKVS+97e3u1LsU0oAo67Go3G1i/pCZjN5t3Nzc0H/zPzPlH/ip8EWvbQYrHs4hwWmN3e3n62traGfZy7MtbX12fYbPYTIKIQOzs7C6urq/cgINVWVlaO4EtjEXq9nken06mksgMZtJthtVp5xNzcHBsEIEWu0Wg0RKVS2USz2WTigFx6hPCkMTfRarXgB6WQzd/j63Q6bdK+nB7j0KnRaCCCIMpTE4D2oEql8m1qAvV6/VSr1U5PIJvN+qFjv6fyBIVC4ZfD4XgJAmekC9RqNZROp1+FQqESCCDSBWCVO1EoFC8wOQZpAnjm0Wj0O/xX94H4HNAzotvtNnreFU6lUgllMplAMpnclcvlp8NURC6Xi8BLGc5N9NvtNqpWq6hcLqN8Pn8OLUkAMe/g4EAOG4WzizcTJpPpA6zFIpfL9Ra2I45/IRgM2lKp1LtisXjs9XpvHR4eHimVythF4n78BwAA//8r8OPFAAAABklEQVQDAPCY8Oae0TJxAAAAAElFTkSuQmCC") 1 23, default !important;}html[data-cwhr-mode][data-cwhr-composing]:not(#__cwhr_),html[data-cwhr-mode][data-cwhr-composing] :not(#__cwhr_){cursor:default !important;}html[data-cwhr-aim]:not(#__cwhr_),html[data-cwhr-aim] :not(#__cwhr_){cursor:url("data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'24'%20height%3D'24'%20viewBox%3D'0%200%2024%2024'%3E%3Cpath%20d%3D'M12%20.5h0A11.5%2011.5%200%200%201%2023.5%2012v0A11.5%2011.5%200%200%201%2012%2023.5H2.5a2%202%200%200%201-2-2V12A11.5%2011.5%200%200%201%2012%20.5Z'%20fill%3D'%23fff'%20stroke%3D'rgba(0%2C0%2C0%2C0.22)'%20stroke-width%3D'1'%2F%3E%3C%2Fsvg%3E") 1 23, url("data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAACjklEQVR4AbRWS2gaURR9TGpiFTUEWpKQkA+EruqizWcRSBRT/G8KKpXiyo0ra1fVNiDFLmypFUo3iht/iO4Uay1FGwtFECl1p6KWLly4CGqrSMTY+wRFQ7WhGYd7Zu697845b+7M8B6BJh+UxcXFG3a7XeTxeHQAC+C12+1+ZLPZhHgMbp8FjLWxAkaj8U48Hg8lEomfIpEoLBaLLTKZTAd4LJFI3kD8HsZ+xGKxoMFgYI9T+JvAtUAg8FylUn3hcDj8ra0t6vLyMmKxWIhCofSAfZyDMRqXy+Wr1eqvPp/vKYjMAEZsRMDpdN6MRCKf+Xz+8cbGBm2kckIAtXShUGgKh8Mnfr9/Ybh0IKDT6a4vLS19EggE+wwGY7jmUj6TyUTQyv35+fmP0MbBexkISKVS+97e3u1LsU0oAo67Go3G1i/pCZjN5t3Nzc0H/zPzPlH/ip8EWvbQYrHs4hwWmN3e3n62traGfZy7MtbX12fYbPYTIKIQOzs7C6urq/cgINVWVlaO4EtjEXq9nken06mksgMZtJthtVp5xNzcHBsEIEWu0Wg0RKVS2USz2WTigFx6hPCkMTfRarXgB6WQzd/j63Q6bdK+nB7j0KnRaCCCIMpTE4D2oEql8m1qAvV6/VSr1U5PIJvN+qFjv6fyBIVC4ZfD4XgJAmekC9RqNZROp1+FQqESCCDSBWCVO1EoFC8wOQZpAnjm0Wj0O/xX94H4HNAzotvtNnreFU6lUgllMplAMpnclcvlp8NURC6Xi8BLGc5N9NvtNqpWq6hcLqN8Pn8OLUkAMe/g4EAOG4WzizcTJpPpA6zFIpfL9Ra2I45/IRgM2lKp1LtisXjs9XpvHR4eHimVythF4n78BwAA//8r8OPFAAAABklEQVQDAPCY8Oae0TJxAAAAAElFTkSuQmCC") 1 23, default !important;}</style><script bis_use="true" type="text/javascript" charset="utf-8" nonce="" data-dynamic-id="5d1f5de5-0d65-44b4-ae43-a2e0ea1d95d3" src="chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/executors/200.js"></script></head>
<body id="artifacts-component-root-html" bis_status="ok" bis_frame_id="1040">
<canvas id="sky" width="815" height="829"></canvas>
<div id="intro" class="">
<p>누나에게 편지가 도착했어요</p>
<button id="env" aria-label="편지 봉투 열기" class=""><span class="back"></span><span class="paper">누나, 생일 축하해요 ♡</span><span class="front"></span><span class="flap"></span><span class="seal">♥</span></button>
<p class="small">봉투를 눌러 열어 주세요</p>
</div>
<h1 id="title">누나 생일추카해...!!!!</h1>
<p id="hint">성냥을 끌어서 초에 불을 붙여 주세요</p>
<button id="cake" aria-label="촛불 끄기"><svg viewBox="0 0 300 300" width="100%" aria-hidden="true"><defs><linearGradient id="s"><stop stop-color="#e79aac"></stop><stop offset=".4" stop-color="#ffd3d8"></stop><stop offset="1" stop-color="#cf7f99"></stop></linearGradient><radialGradient id="b" cx=".35" cy=".3"><stop stop-color="#ff7a85"></stop><stop offset="1" stop-color="#b8233f"></stop></radialGradient><linearGradient id="c"><stop stop-color="#fff"></stop><stop offset="1" stop-color="#e8c28f"></stop></linearGradient><radialGradient id="g"><stop stop-color="#ffd08a" stop-opacity=".8"></stop><stop offset="1" stop-color="#ffb45c" stop-opacity="0"></stop></radialGradient></defs><ellipse cx="150" cy="268" rx="142" ry="24" fill="#f4e4e8"></ellipse><ellipse cx="150" cy="264" rx="128" ry="19" fill="#fff"></ellipse><path d="M40 182V248A110.0 16 0 0 0 260 248V182Z" fill="url(#s)"></path><path d="M40 224.9Q150.0 254.9 260 224.9" fill="none" stroke="#fff6ee" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"></path><path d="M40 182A110.0 16 0 0 1 260 182V192C254.5 196 254.5 208 246.25 208S238.0 196 232.5 198C227.0 196 227.0 196 218.75 196S210.5 196 205.0 198C199.5 196 199.5 216 191.25 216S183.0 196 177.5 198C172.0 196 172.0 200 163.75 200S155.5 196 150.0 198C144.5 196 144.5 210 136.25 210S128.0 196 122.5 198C117.0 196 117.0 194 108.75 194S100.5 196 95.0 198C89.5 196 89.5 208 81.25 208S73.0 196 67.5 198C62.0 196 62.0 196 53.75 196S45.5 196 40.0 198Z" fill="#fffaf4"></path><path d="M78 118V178A72.0 16 0 0 0 222 178V118Z" fill="url(#s)"></path><path d="M78 157.0Q150.0 187.0 222 157.0" fill="none" stroke="#fff6ee" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 11"></path><path d="M78 118A72.0 16 0 0 1 222 118V128C216.24 132 216.24 144 207.6 144S198.96 132 193.2 134C187.44 132 187.44 132 178.79999999999998 132S170.16 132 164.39999999999998 134C158.64000000000001 132 158.64000000000001 152 150.0 152S141.36 132 135.6 134C129.84 132 129.84 136 121.19999999999999 136S112.55999999999999 132 106.8 134C101.03999999999999 132 101.03999999999999 146 92.39999999999999 146S83.75999999999999 132 78.0 134Z" fill="#fffaf4"></path><g class="candle" transform="translate(122 68)"><rect x="-3.5" width="7" height="46" rx="3" fill="url(#c)"></rect><path d="M0 0V-6" stroke="#5a3b3b" stroke-width="1.5"></path><g class="flame"><circle cy="-17" r="22" fill="url(#g)"></circle><path d="M0-32C5-24 8-18 6-12C4-5-4-5-6-12C-8-18-3-23 0-32Z" fill="#ffc45c"></path><ellipse cy="-12" rx="2.8" ry="5" fill="#fffbe8"></ellipse></g></g><g class="candle" transform="translate(150 60)"><rect x="-3.5" width="7" height="46" rx="3" fill="url(#c)"></rect><path d="M0 0V-6" stroke="#5a3b3b" stroke-width="1.5"></path><g class="flame"><circle cy="-17" r="22" fill="url(#g)"></circle><path d="M0-32C5-24 8-18 6-12C4-5-4-5-6-12C-8-18-3-23 0-32Z" fill="#ffc45c"></path><ellipse cy="-12" rx="2.8" ry="5" fill="#fffbe8"></ellipse></g></g><g class="candle" transform="translate(178 68)"><rect x="-3.5" width="7" height="46" rx="3" fill="url(#c)"></rect><path d="M0 0V-6" stroke="#5a3b3b" stroke-width="1.5"></path><g class="flame"><circle cy="-17" r="22" fill="url(#g)"></circle><path d="M0-32C5-24 8-18 6-12C4-5-4-5-6-12C-8-18-3-23 0-32Z" fill="#ffc45c"></path><ellipse cy="-12" rx="2.8" ry="5" fill="#fffbe8"></ellipse></g></g><g transform="translate(98 113)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(125 125)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(155 128)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(185 123)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(206 112)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(57 180)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(82 191)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(218 191)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g transform="translate(243 180)"><path d="M0 13C-9 7-13-2-8-7C-4-11 4-11 8-7C13-2 9 7 0 13Z" fill="url(#b)"></path><path d="M-7-8L-2-7L0-13L2-7L7-8L2-4H-2Z" fill="#6f9a6a"></path><g fill="#ffe3b0"><circle cx="-4" cy="-1" r=".8"></circle><circle cx="3" cy="1" r=".8"></circle><circle cx="-1" cy="5" r=".8"></circle></g><ellipse cx="-5" cy="-3" rx="1.5" ry="3" fill="#fff" opacity=".5"></ellipse></g><g id="match" style="transform: translate(232px, 62px); transition: transform 0.5s, opacity 0.3s;"><circle cx="18" cy="8" r="36" fill="transparent"></circle><path d="M0 0L42 30" stroke="#d9a66c" stroke-width="4" stroke-linecap="round"></path><circle r="4" fill="#8a2f2f"></circle><g class="mf"><path d="M0-20C5-12 7-7 5-3C3 2-3 2-5-3C-7-8-2-11 0-20Z" fill="#ffc45c"></path></g></g></svg></button>
<div id="letter" class="">누나 생일축하해!!
나 누나 남자칭구 민서야ㅑㅑㅑㅑㅑㅑㅎㅎㅎㅎ
15년동안 잘 커서 나랑 만나조서 고마어 ㅎㅎㅎㅎㅎ
사긴지 15일밖에 안됬는데 벌써 서로에게 의지하며 지낸다는게 나는 너무 조은것 가타...
어제 처음 만난것 같은데 벌써 4개월이 지나잇고 사귀고 있다는게 되게 꿈같은거 알아??
너무 좋아서 꿈인지 현실인지도 구분이 안갈정도야ㅜㅜ
누나가 고백했을때 나 심장 터질뻔 햇는데.,.... 누난 모르겟지......ㅎㅎㅎㅎㅎ
누나 부끄러어하는거 대게 기여운거 알아???? 진짜 깨물어버리고 싶을정도로 기여어...
누나랑 저나할때가 가장 재밋고 시간이 빠르게 지나가더라....
가끔 내가 누나 싫어하는것 같을땐 장난치는거니까 속상해하지 말구...ㅎㅎ
누나가 태어나서 내가 이렇게 기뻣지 안을까 생각댄다ㅎㅎ
누나 근데 그런 말이 있어... 칠전팔기라고 일곱 번 넘어져도 여덟 번 일어난다는 뜻인데
누나가 앞으로 너무나 어려운 일이 많이 닥쳐도, 그에 굴하지 않고 다시 도전했으면 좋겠어
어렵다고 포기하지 말고 그걸 다시 도전하는 계기로 삼는거야!!
그리고 나는 그렇게 생각해... 삶을 흘러가는 대로만 살지 말고 좀 재미있게!!
드라마에서 나올만 하게 살아보는거야
그러면 삶에 흥미가 생기고 더 재미있지 않을까??ㅎㅎㅎㅎㅎㅎ
글구 자꾸 막 메모에 이상한거 올리지 마..... 나 진짜 무서워ㅜㅜ
누나 그리고 자꾸 자기가 안귀엽고 안예쁘다고 하는데........................
내 눈에선 누나가 세상에서 가장 기엽고 가장 이쁜데... 자꾸 그러면 삐진다ㅡㅡ
누나 앞으로도 건강하구...... 오래오래 살아...
오래가자 누나
사랑해

-누나를 가장 사랑하는 민서가-</div>
<div class="bar" style="display: none;">
  <button id="edit">메시지 수정</button>
  <button id="save">수정본 저장</button>
</div>
<script>
const $=id=>document.getElementById(id);
const fields=[$('title'),$('letter')];
function party(){
    for(let i=0;i<50;i++){
    const e=document.createElement('i');
    e.className='c';
    e.style.cssText=`left:${Math.random()*100}vw;animation-duration:${4+Math.random()*4}s;animation-delay:${Math.random()*2}s`;
    document.body.append(e);
    setTimeout(()=>e.remove(),11000);
  }
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
$('env').onclick=async()=>{
  $('env').classList.add('open');
  await wait(1900);
  $('env').classList.add('out');
  await wait(2200);
  $('intro').classList.add('gone');
};
const svg=$('cake').querySelector('svg'), match=$('match');
const candles=[...document.querySelectorAll('.candle')];
const allLit=()=>candles.every(c=>c.classList.contains('lit'));
let drag=false, litAt=0;
match.onpointerdown=e=>{
  drag=true;
  match.setPointerCapture(e.pointerId);
  match.style.transition='opacity .3s';
  e.preventDefault();
};
match.onpointermove=e=>{
  if(!drag)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  const x=p.x-12, y=p.y-28; // 손가락에 가리지 않게 불꽃을 위로
  match.style.transform=`translate(${x}px,${y}px)`;
  candles.forEach(c=>{
    const [cx,cy]=c.getAttribute('transform').match(/\d+/g);
    if(Math.hypot(x-cx,y-(cy-8))<14)c.classList.add('lit');
  });
  if(allLit()){
    drag=false; litAt=Date.now();
    match.style.opacity=0;
    match.style.pointerEvents='none';
    $('hint').textContent='눈을 감고 소원을 빈 다음, 케이크를 눌러 불어 주세요';
  }
};
match.onpointerup=match.onpointercancel=()=>{
  drag=false;
  match.style.transition='transform .5s ease,opacity .3s';
  if(!allLit())match.style.transform='translate(232px,62px)';
};
$('cake').onclick=async()=>{
  if(!allLit()||Date.now()-litAt<600||$('cake').classList.contains('out'))return;
  $('cake').classList.add('out');
  $('hint').textContent='소원이 이루어지길 바랄게!!';
  party();
  await wait(1200);
  $('letter').classList.add('show');
  $('letter').scrollIntoView({behavior:'smooth'});
};
function setEdit(on){
  fields.forEach(f=>f.contentEditable=on);
  $('edit').textContent=on?'수정 완료':'메시지 수정';
  if(on){$('letter').classList.add('show');$('intro').classList.add('gone');}
}
$('edit').onclick=()=>setEdit($('title').contentEditable!=='true');
$('save').onclick=()=>{
  setEdit(false);
  const doc=document.documentElement.cloneNode(true), q=x=>doc.querySelector(x);
  doc.querySelectorAll('.c').forEach(e=>e.remove());
  doc.querySelectorAll('[contenteditable]').forEach(e=>e.removeAttribute('contenteditable'));
  doc.querySelectorAll('.candle').forEach(c=>c.classList.remove('lit'));
  q('#intro').classList.remove('gone');
  q('#env').classList.remove('open','out');
  q('#letter').classList.remove('show');
  q('#cake').classList.remove('out');
  q('#match').style.cssText='transform:translate(232px,62px);transition:transform .5s ease,opacity .3s';
  q('#hint').textContent='성냥을 끌어서 초에 불을 붙여 주세요';
  q('.bar').style.display='none'; // 받는 분에게는 버튼 숨김
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['<!DOCTYPE html>\n'+doc.outerHTML],{type:'text/html'}));
  a.download='birthday_완성.html';
  a.click();
};
// 밤하늘: 은하수, 별, 달, 별똥별
(()=>{
  const cv=$('sky'), g=cv.getContext('2d'), R=Math.random;
  const bg=document.createElement('canvas'), b=bg.getContext('2d');
  let W,H,stars,shoot=null;
  const glow=(c,x,y,r,col)=>{
    const q=c.createRadialGradient(x,y,0,x,y,r);
    q.addColorStop(0,col); q.addColorStop(1,'transparent');
    c.fillStyle=q; c.fillRect(x-r,y-r,r*2,r*2);
  };
  const dot=(c,x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,7);c.fill();};
  function size(){
    W=cv.width=bg.width=innerWidth; H=cv.height=bg.height=innerHeight;
    const q=b.createLinearGradient(0,0,0,H);
    q.addColorStop(0,'#02040c'); q.addColorStop(.65,'#08122b'); q.addColorStop(1,'#1b2c4d');
    b.fillStyle=q; b.fillRect(0,0,W,H);
    // 은하수: 대각선 띠를 따라 성운과 잔별
    const band=(t,spread)=>[t*W+(R()-.5)*spread, H*(.85-t*.8)+(R()-.5)*spread];
    for(let i=0;i<90;i++){const [x,y]=band(R(),150);glow(b,x,y,30+R()*70,['#6f7fc81a','#a98bc014','#d8d2ee10'][i%3]);}
    for(let i=0;i<2600;i++){const [x,y]=band(R(),R()*240);dot(b,x,y,R()*.7,`rgba(220,228,255,${R()*.7})`);}
    for(let i=0;i<W*H/1800;i++)dot(b,R()*W,R()*H,R()*.8,`rgba(255,255,255,${R()*.6})`);
    const mx=W*.82,my=Math.max(70,H*.13);
    glow(b,mx,my,110,'#fff2c838'); dot(b,mx,my,26,'#fdf3d4');
    [[-8,-6,6],[9,4,4],[-2,11,3]].forEach(([x,y,r])=>dot(b,mx+x,my+y,r,'#e6d9b466'));
    // 산 능선
    b.fillStyle='#03060f'; b.beginPath(); b.moveTo(0,H);
    for(let x=0;x<=W+20;x+=20)b.lineTo(x,H-55-Math.sin(x/140)*28-Math.sin(x/47)*9);
    b.lineTo(W,H); b.fill();
    stars=Array.from({length:110},()=>({x:R()*W,y:R()*H*.8,r:.6+R()*1.2,p:R()*7,v:.6+R()*2,c:['#fff','#cfe0ff','#ffe9c4'][R()*3|0]}));
  }
  function draw(ms){
    const t=ms/1000;
    g.globalAlpha=1; g.drawImage(bg,0,0);
    for(const s of stars){
      g.globalAlpha=.55+.45*Math.sin(t*s.v+s.p);
      dot(g,s.x,s.y,s.r,s.c);
      if(s.r>1.6)glow(g,s.x,s.y,7,'#cfe0ff66');
    }
    if(!shoot&&R()<.006)shoot={x:W*(.3+R()*.7),y:R()*H*.35,a:0};
    if(shoot){
      shoot.a+=.02;
      const x=shoot.x-shoot.a*320, y=shoot.y+shoot.a*180;
      const q=g.createLinearGradient(x,y,x+90,y-50);
      q.addColorStop(0,'#fff'); q.addColorStop(1,'transparent');
      g.globalAlpha=Math.max(0,1-shoot.a); g.strokeStyle=q; g.lineWidth=2;
      g.beginPath(); g.moveTo(x,y); g.lineTo(x+90,y-50); g.stroke();
      if(shoot.a>=1)shoot=null;
    }
    requestAnimationFrame(draw);
  }
  addEventListener('resize',size);
  size(); requestAnimationFrame(draw);
})();
</script>


</body></html>
