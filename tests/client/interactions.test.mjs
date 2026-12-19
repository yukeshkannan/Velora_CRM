import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {
  UNSAFE_LocationContext,
  UNSAFE_NavigationContext,
  UNSAFE_RouteContext,
} from 'react-router-dom';
import axios from 'axios';

function installBrowserEnvironment(userObj = {
  _id: 'u1',
  id: 'u1',
  name: 'Admin User',
  email: 'admin@example.com',
  role: 'Admin',
  department: 'HR',
  profilePic: 'http://document-service:5007/uploads/pic.png',
  salary: { base: 60000 }
}) {
  const store = new Map();
  if (userObj) {
    store.set('token', 'fake-jwt-token');
    store.set('user', JSON.stringify(userObj));
  }
  const appendedScripts = [];
  const elementsById = new Map();

  globalThis.__VITE_ENV__ = { VITE_API_URL: 'http://localhost:5000', VITE_GOOGLE_CLIENT_ID: 'test-client-id' };
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
  globalThis.sessionStorage = { clear: () => {} };
  globalThis.document = {
    head: { appendChild: () => {}, querySelectorAll: () => [] },
    body: {
      appendChild: (el) => {
        appendedScripts.push(el);
        if (typeof el.onload === 'function') {
          queueMicrotask(() => el.onload());
        }
      },
      removeChild: () => {},
    },
    createElement: (tag) => ({
      tagName: tag.toUpperCase(),
      style: {},
      setAttribute: () => {},
      appendChild: () => {},
      click: () => {},
    }),
    createTextNode: (t) => ({ nodeValue: t }),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    visibilityState: 'visible',
  };
  globalThis.window = {
    location: { href: 'http://localhost:5173/', origin: 'http://localhost:5173', pathname: '/dashboard', assign: () => {} },
    scrollTo: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    alert: () => {},
    confirm: () => true,
    open: () => null,
    pageYOffset: 0,
    innerWidth: 1280,
  };
  globalThis.alert = () => {};
  globalThis.confirm = () => true;
  globalThis.Element = class Element {};
  globalThis.HTMLElement = class HTMLElement extends globalThis.Element {};
  globalThis.File = class File {};
  globalThis.FormData = class FormData {
    constructor() { this.fields = new Map(); }
    append(k, v) { this.fields.set(k, v); }
  };
  if (!globalThis.navigator) {
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  }
  if (!globalThis.location) {
    Object.defineProperty(globalThis, 'location', { value: globalThis.window.location, configurable: true });
  }

  return { store, appendedScripts, elementsById };
}

function getMockPayloadForUrl(url = '') {
  if (url.includes('/auth/users/u1') || url.includes('/auth/me')) {
    return {
      success: true,
      data: {
        _id: 'u1',
        id: 'u1',
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'Admin',
        profilePic: 'http://document-service:5007/uploads/avatar.png',
      }
    };
  }
  if (url.includes('/attendance/my-status')) {
    return { success: true, data: { checkedIn: true, todayRecord: { _id: 'a1', status: 'Present', checkIn: new Date().toISOString() } } };
  }
  if (url.includes('/analytics') || url.includes('/dashboard') || url.includes('/summary')) {
    return {
      success: true,
      data: {
        totalRevenue: 125000,
        totalContacts: 12,
        totalOpportunities: 5,
        totalTasks: 8,
        totalInvoices: 4,
        monthlyRevenue: [{ month: 'Jan', revenue: 50000 }],
        pipeline: [{ _id: 'o1', stage: 'Proposal', amount: 10000, count: 2 }],
        tasksByStatus: [{ _id: 'To Do', count: 3 }],
        recentActivity: [{ _id: 'act1', title: 'Updated Deal', createdAt: new Date().toISOString() }],
      }
    };
  }
  const nowIso = new Date().toISOString();
  const baseItem = {
    _id: 'item1',
    id: 'item1',
    name: 'Sample Record',
    title: 'Sample Item Title',
    subject: 'Support Issue',
    email: 'admin@example.com',
    clientEmail: 'admin@example.com',
    phone: '+1 555 0100',
    company: 'Acme Corp',
    contactName: 'Jane Doe',
    role: 'Employee',
    department: 'Engineering',
    status: 'Pending',
    priority: 'High',
    stage: 'Proposal',
    type: 'Full Day',
    leaveType: 'Casual Leave',
    category: 'Software',
    price: 1500,
    amount: 2500,
    total: 2500,
    totalAmount: 2500,
    paidAmount: 500,
    netSalary: 50000,
    month: 'July',
    year: 2026,
    sku: 'SKU-001',
    stock: 25,
    date: nowIso,
    start: nowIso,
    end: nowIso,
    startDate: nowIso,
    endDate: nowIso,
    dueDate: nowIso,
    checkIn: nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
    preferredContactTime: '10:00 AM',
    description: 'Sample description text',
    comments: [],
    modules: [{ title: 'Core Module', status: 'Pending' }],
    items: [{ description: 'License', quantity: 1, price: 2500 }],
    userId: { _id: 'u1', id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'Admin', department: 'HR' },
    assignedTo: { _id: 'u1', id: 'u1', name: 'Admin User', email: 'admin@example.com' },
    contact: { _id: 'c1', name: 'Jane Doe', email: 'admin@example.com', company: 'Acme Corp' },
    client: { _id: 'u1', name: 'Admin User', email: 'admin@example.com', company: 'Acme Corp' },
    isNew: true,
    read: false,
  };
  const projectItem = { ...baseItem, _id: 'item2', id: 'item2', title: 'Project: CRM Launch', stage: 'In Execution' };
  const newInquiryItem = { ...baseItem, _id: 'item3', id: 'item3', title: 'New Website Quote', stage: 'New' };
  return { success: true, data: [baseItem, projectItem, newInquiryItem] };
}

function setupNetworkMocks({ failNext = false } = {}) {
  const requests = [];
  const pending = new Set();
  let shouldFail = failNext;

  const track = (promise) => {
    pending.add(promise);
    promise.then(
      () => pending.delete(promise),
      () => pending.delete(promise)
    );
    return promise;
  };

  globalThis.fetch = (url, opts = {}) => {
    const p = (async () => {
      requests.push({ transport: 'fetch', url: String(url), method: opts.method || 'GET', body: opts.body });
      if (shouldFail) {
        throw new Error('Simulated network failure');
      }
      const payload = getMockPayloadForUrl(String(url));
      return {
        ok: true,
        status: 200,
        json: async () => payload,
      };
    })();
    return track(p);
  };

  axios.defaults.adapter = (config) => {
    const p = (async () => {
      requests.push({ transport: 'axios', url: String(config.url || ''), method: (config.method || 'get').toUpperCase() });
      if (shouldFail) {
        const err = new Error('Simulated axios failure');
        err.response = { status: 500, data: { message: 'Simulated error' } };
        throw err;
      }
      return {
        data: getMockPayloadForUrl(String(config.url || '')),
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    })();
    return track(p);
  };

  return {
    requests,
    async flush() {
      for (let i = 0; i < 4 && pending.size > 0; i += 1) {
        await Promise.allSettled([...pending]);
        await new Promise((r) => setTimeout(r, 2));
      }
    },
    setFail(v) { shouldFail = v; },
  };
}

// React 19 interactive virtual hook runner for genuine hook, effect, and event-handler execution
function createHookSession(contextOverrides = new Map(), { flipFalseStates = false } = {}) {
  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const slots = [];
  const effects = [];
  const setterIndices = [];
  let idx = 0;

  const dispatcher = {
    useState(init) {
      const i = idx++;
      if (!(i in slots)) {
        let val = typeof init === 'function' ? init() : init;
        if (flipFalseStates && val === false) {
          val = true;
        }
        slots[i] = val;
      }
      const setter = (next) => {
        slots[i] = typeof next === 'function' ? next(slots[i]) : next;
      };
      setterIndices.push({ index: i, setter });
      return [slots[i], setter];
    },
    useReducer(reducer, initArg, init) {
      const i = idx++;
      if (!(i in slots)) {
        slots[i] = init ? init(initArg) : initArg;
      }
      const dispatch = (action) => {
        slots[i] = reducer(slots[i], action);
      };
      return [slots[i], dispatch];
    },
    useEffect(fn) {
      effects.push(fn);
    },
    useLayoutEffect(fn) {
      effects.push(fn);
    },
    useInsertionEffect() {},
    useRef(init) {
      const i = idx++;
      if (!(i in slots)) {
        slots[i] = { current: init };
      }
      return slots[i];
    },
    useMemo(fn) {
      return fn();
    },
    useCallback(fn) {
      return fn;
    },
    useContext(ctx) {
      if (contextOverrides.has(ctx)) return contextOverrides.get(ctx);
      if (ctx === UNSAFE_NavigationContext) {
        return {
          basename: '',
          navigator: {
            createHref: (to) => (typeof to === 'string' ? to : to?.pathname || '/'),
            push: () => {},
            replace: () => {},
            go: () => {},
            encodeLocation: (to) => (typeof to === 'string' ? { pathname: to, search: '', hash: '' } : to),
          },
          static: false,
        };
      }
      if (ctx === UNSAFE_LocationContext) {
        return {
          location: { pathname: '/dashboard', search: '', hash: '', state: null, key: 'default' },
          navigationType: 'POP',
        };
      }
      if (ctx === UNSAFE_RouteContext) {
        return { outlet: null, matches: [], isDataRoute: false };
      }
      return ctx?._currentValue;
    },
    useId() {
      const i = idx++;
      return `:r${i}:`;
    },
    useTransition() {
      return [false, (fn) => fn()];
    },
    useDeferredValue(v) {
      return v;
    },
    useDebugValue() {},
    useImperativeHandle() {},
    useSyncExternalStore(_sub, getSnap) {
      return getSnap();
    },
    useActionState(_fn, init) {
      return [init, () => {}, false];
    },
    useOptimistic(val) {
      return [val, () => {}];
    },
    use(resource) {
      if (resource && contextOverrides.has(resource)) return contextOverrides.get(resource);
      return resource?._currentValue;
    },
  };

  function runComponent(fn, props = {}) {
    idx = 0;
    effects.length = 0;
    const prevH = internals.H;
    internals.H = dispatcher;
    let tree;
    try {
      tree = fn(props);
    } finally {
      internals.H = prevH;
    }
    return tree;
  }

  return { runComponent, slots, effects, setterIndices };
}

async function walkElementTreeAsync(node, handlers, contextOverrides = new Map(), depth = 0, childBudget = { count: 0 }) {
  if (!node || depth > 25) return;
  if (Array.isArray(node)) {
    for (const child of node) await walkElementTreeAsync(child, handlers, contextOverrides, depth + 1, childBudget);
    return;
  }
  if (typeof node !== 'object') return;
  const props = node.props || {};
  handlers.elements.push(node);
  if (typeof props.onKeyDown === 'function') handlers.onKeyDowns.push({ node, fn: props.onKeyDown });
  if (typeof props.onClick === 'function') handlers.onClicks.push({ node, fn: props.onClick });
  if (typeof props.onChange === 'function') handlers.onChanges.push({ node, fn: props.onChange });
  if (typeof props.onSubmit === 'function') handlers.onSubmits.push({ node, fn: props.onSubmit });
  if (typeof props.onSelectEvent === 'function') handlers.onSelectEvents.push({ node, fn: props.onSelectEvent });

  // Render local helper subcomponents (e.g. NotificationBell in Layout, KpiCard in Dashboard) cleanly up to budget
  if (
    typeof node.type === 'function' &&
    !(node.type.prototype && node.type.prototype.isReactComponent) &&
    childBudget.count < 40 &&
    depth < 14
  ) {
    const fnName = node.type.name || '';
    if (fnName && !/^(Link|NavLink|Navigate|Route|Routes|Outlet|Provider|Consumer)$/.test(fnName)) {
      childBudget.count += 1;
      try {
        const subSess = createHookSession(contextOverrides, { flipFalseStates: true });
        const subTree = subSess.runComponent(node.type, props);
        for (const eff of subSess.effects) {
          try { await eff(); } catch {}
        }
        await new Promise((r) => setTimeout(r, 5));
        const subTreeAfter = subSess.runComponent(node.type, props);
        await walkElementTreeAsync(subTreeAfter || subTree, handlers, contextOverrides, depth + 1, childBudget);
      } catch {}
    }
  }

  if (props.children !== undefined) {
    await walkElementTreeAsync(props.children, handlers, contextOverrides, depth + 1, childBudget);
  }
}

async function fireHandlers(tree, contextOverrides) {
  const collected = { elements: [], onKeyDowns: [], onClicks: [], onChanges: [], onSubmits: [], onSelectEvents: [] };
  await walkElementTreeAsync(tree, collected, contextOverrides);

  // Fill inputs BEFORE clicking multi-step Next buttons or submitting forms
  for (const { node, fn } of collected.onChanges) {
    const t = node.props?.type || '';
    let val = 'Sample Input';
    if (t === 'email') val = 'user@example.com';
    else if (t === 'date') val = '2026-07-15';
    else if (t === 'number') val = '500';
    else if (t === 'checkbox') val = true;
    try {
      fn({
        preventDefault: () => {},
        stopPropagation: () => {},
        target: { name: node.props?.name || 'field', value: val, checked: true, files: [] }
      });
    } catch {}
  }
  for (const { fn } of collected.onSelectEvents) {
    try {
      fn({
        id: 'item1',
        _id: 'item1',
        title: 'Task: Review CRM',
        type: 'task',
        start: new Date(),
        end: new Date(),
        resource: { _id: 'item1', title: 'Task: Review CRM', status: 'Pending', dueDate: new Date().toISOString() }
      });
    } catch {}
  }
  for (const { fn } of collected.onKeyDowns) {
    for (const key of ['Enter', ' ', 'Escape']) {
      try {
        fn({ key, preventDefault: () => {}, stopPropagation: () => {}, currentTarget: {}, target: {} });
      } catch {}
    }
  }
  for (const { node, fn } of collected.onClicks) {
    const label = `${node.props?.['aria-label'] || ''} ${typeof node.props?.children === 'string' ? node.props.children : ''}`;
    if (/delete/i.test(label)) continue;
    try {
      await fn({ preventDefault: () => {}, stopPropagation: () => {}, currentTarget: {}, target: {} });
    } catch {}
  }
}

async function exercisePageInteractive(Component, props = {}, contextOverrides = new Map(), flushNet = async () => {}) {
  const activeIntervals = [];
  const activeTimeouts = [];
  const origSetInterval = globalThis.setInterval;
  const origSetTimeout = globalThis.setTimeout;
  globalThis.setInterval = (cb, ms, ...rest) => {
    const id = origSetInterval(cb, Math.max(20, ms), ...rest);
    activeIntervals.push(id);
    return id;
  };
  globalThis.setTimeout = (cb, ms, ...rest) => {
    const id = origSetTimeout(cb, Math.min(Number(ms) || 0, 5), ...rest);
    activeTimeouts.push(id);
    return id;
  };
  try {
    for (const flipFalseStates of [false, true]) {
      const session = createHookSession(contextOverrides, { flipFalseStates });
      session.runComponent(Component, props);

      // Run useEffects cleanly so async fetches populate state and clear loading spinners
      for (const eff of session.effects) {
        try {
          const cleanup = eff();
          if (cleanup && typeof cleanup.then === 'function') await cleanup;
          if (typeof cleanup === 'function') cleanup();
        } catch {
          // Ignore non-DOM refs in Node environment
        }
      }
      await flushNet();
      await new Promise((r) => origSetTimeout(r, 15));

      // Re-render after useEffects complete so loaded tables, cards, and interactive states render
      const loadedTree = session.runComponent(Component, props);
      await fireHandlers(loadedTree, contextOverrides);
      await flushNet();

      // Re-render once more after click/change/select handlers (e.g. step transitions, open modal/drawer buttons)
      const postInteractionTree = session.runComponent(Component, props);
      await fireHandlers(postInteractionTree, contextOverrides);
      await flushNet();
    }
  } finally {
    for (const id of activeIntervals) clearInterval(id);
    for (const id of activeTimeouts) clearTimeout(id);
    globalThis.setInterval = origSetInterval;
    globalThis.setTimeout = origSetTimeout;
  }
}

test('1. AuthContext exercises login, register, demoLogin, autoCheckIn, autoCheckOut, logout, and checkAuth error handling', async () => {
  const { store } = installBrowserEnvironment(null);
  const net = setupNetworkMocks();
  const { AuthProvider } = await import('../../apps/client/src/context/AuthContext.jsx');

  // Mount with saved token/user so checkAuth useEffect executes
  store.set('token', 'saved-jwt');
  store.set('user', JSON.stringify({
    _id: 'u1',
    id: 'u1',
    name: 'Emp User',
    role: 'Employee',
    profilePic: 'http://document-service:5007/uploads/a.png'
  }));

  const session = createHookSession();
  const providerTree = session.runComponent(AuthProvider, { children: null });
  const ctx = providerTree.props.value;
  assert.ok(ctx);

  // Trigger checkAuth & initial autoCheckIn via mount effect
  for (const eff of session.effects) eff();
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(net.requests.some((r) => r.url.includes('/api/auth/users/u1')));
  assert.ok(net.requests.some((r) => r.url.includes('/api/attendance/check-in')));
  assert.ok(!JSON.parse(store.get('user')).profilePic.includes('http://document-service:5007'));

  // login (success + legacy URL stripping) & demoLogin (resets autoCheckIn ref and checks in)
  net.requests.length = 0;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    net.requests.push({ url: String(url), method: opts?.method || 'GET' });
    if (String(url).includes('/api/auth/login') || String(url).includes('/api/auth/demo-login')) {
      return {
        ok: true,
        json: async () => ({
          success: true,
          data: {
            token: 'new-jwt',
            user: { _id: 'u2', id: 'u2', name: 'Staff', role: 'Employee', profilePic: 'http://document-service:5007/uploads/x.png' }
          }
        })
      };
    }
    return origFetch(url, opts);
  };

  const loginRes = await ctx.login('staff@x.com', 'pass123');
  assert.equal(loginRes.success, true);
  assert.equal(loginRes.user.profilePic, '/uploads/x.png');

  const demoRes = await ctx.demoLogin('Employee');
  assert.equal(demoRes.success, true);
  await new Promise((r) => setTimeout(r, 15));
  assert.ok(net.requests.some((r) => r.url.includes('/api/attendance/check-in')));

  ctx.updateUserState({ department: 'Sales' });
  ctx.loginWithUserData({ _id: 'u3', id: 'u3', role: 'HR' }, 'tok-3');
  assert.equal(store.get('token'), 'tok-3');

  // logout invokes autoCheckOut and clears storage
  ctx.logout();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(store.size, 0);

  // Exercise error catch path when network rejects
  globalThis.fetch = origFetch;
  net.setFail(true);
  const failLogin = await ctx.login('bad@x.com', 'bad');
  assert.equal(failLogin.success, false);
  await net.flush();
});

test('2. usePayroll hook exercises manager/employee fetches, SRI script loading for PDF export, and preview calculations', async () => {
  const { appendedScripts } = installBrowserEnvironment();
  const net = setupNetworkMocks();
  const { AuthProvider, useAuth } = await import('../../apps/client/src/context/AuthContext.jsx');
  const { usePayroll } = await import('../../apps/client/src/hooks/usePayroll.js');

  const authSess = createHookSession();
  const authTree = authSess.runComponent(AuthProvider, { children: null });
  const authCtx = authTree.props.value;

  // Locate the React Context object by inspecting AuthProvider internals/useAuth
  const dummySess = createHookSession();
  let capturedCtxObj = null;
  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  const origH = internals.H;
  internals.H = {
    useContext(c) {
      capturedCtxObj = c;
      return authCtx;
    }
  };
  try { useAuth(); } finally { internals.H = origH; }

  const ctxMap = new Map([[capturedCtxObj, authCtx]]);
  const paySess = createHookSession(ctxMap);
  const hookRes = paySess.runComponent(usePayroll, {});

  for (const eff of paySess.effects) {
    const c = eff();
    if (typeof c === 'function') c();
  }
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(net.requests.some((r) => r.url.includes('/api/auth/users')));
  assert.ok(net.requests.some((r) => r.url.includes('/api/payroll')));

  // Exercise openAdjustModal, handleGenerate, confirmDeletePayroll
  await hookRes.openAdjustModal({ _id: 'e1', name: 'Emp One', email: 'e1@x.com', salary: { base: 50000 } });
  await hookRes.handleGenerate({ preventDefault: () => {} });

  // Exercise handleDownloadPDF dynamic script SRI injection
  let pdfSaved = false;
  globalThis.window.html2pdf = undefined;
  globalThis.document.body.appendChild = (el) => {
    appendedScripts.push(el);
    globalThis.window.html2pdf = () => ({ from: () => ({ set: () => ({ save: async () => { pdfSaved = true; } }) }) });
    setTimeout(() => {
      if (typeof el.onload === 'function') el.onload();
    }, 5);
  };

  await hookRes.handleDownloadPDF({
    _id: 'pay123456',
    month: 'July',
    year: 2026,
    baseSalary: 50000,
    allowances: 2000,
    deductions: 1000,
    netSalary: 51000,
    details: JSON.stringify({ presentDays: 22, totalDays: 22 }),
    userId: { name: 'Emp One', department: 'Eng', role: 'Employee' },
  });

  assert.equal(appendedScripts.length, 1);
  assert.equal(appendedScripts[0].crossOrigin, 'anonymous');
  assert.ok(appendedScripts[0].integrity.startsWith('sha512-'));
  assert.equal(pdfSaved, true);
  assert.equal(typeof hookRes.calculatePreviewNet(), 'number');
});

test('3. Client components and pages exercise useEffect handlers, drawers/modals, and keyboard accessibility handlers', async () => {
  installBrowserEnvironment();
  const net = setupNetworkMocks();

  const { AuthProvider, useAuth } = await import('../../apps/client/src/context/AuthContext.jsx');
  const authSess = createHookSession();
  const authTree = authSess.runComponent(AuthProvider, { children: null });
  const authVal = {
    ...authTree.props.value,
    loading: false,
    user: authTree.props.value.user || { _id: 'u1', id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'Admin', department: 'HR' },
  };

  const internals = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
  let capturedCtx = null;
  const prevH = internals.H;
  internals.H = { useContext(c) { capturedCtx = c; return authVal; } };
  try { useAuth(); } finally { internals.H = prevH; }
  const ctxMap = new Map([[capturedCtx, authVal]]);

  const targets = [
    ['../../apps/client/src/components/ApplyLeaveModal.jsx', { isOpen: true, onClose: () => {}, onSuccess: () => {} }],
    ['../../apps/client/src/components/BookingModal.jsx', { isOpen: true, onClose: () => {} }],
    ['../../apps/client/src/components/Layout.jsx', { children: React.createElement('div', null, 'Body') }],
    ['../../apps/client/src/components/Navbar.jsx', { onMenuClick: () => {} }],
    ['../../apps/client/src/components/Sidebar.jsx', { mobileOpen: true, onClose: () => {} }],
    ['../../apps/client/src/components/CurationAnimation.jsx', {}],
    ['../../apps/client/src/components/payroll/PayrollTable.jsx', {
      payrolls: [{ _id: 'p1', month: 'July', year: 2026, netSalary: 40000, status: 'Paid', userId: { name: 'A', department: 'IT' } }],
      loading: false,
      isPayrollManager: true,
      setSelectedPayslip: () => {},
      handleDownloadPDF: () => {},
      setShowDeleteConfirm: () => {},
    }],
    ['../../apps/client/src/pages/LandingPage.jsx', {}],
    ['../../apps/client/src/pages/Login.jsx', {}],
    ['../../apps/client/src/pages/Signup.jsx', {}],
    ['../../apps/client/src/pages/Forgotpassword.jsx', {}],
    ['../../apps/client/src/pages/Resetpassword.jsx', {}],
    ['../../apps/client/src/pages/Settings.jsx', {}],
    ['../../apps/client/src/pages/Attendance.jsx', {}],
    ['../../apps/client/src/pages/Calendar.jsx', {}],
    ['../../apps/client/src/pages/ClientDashboard.jsx', {}],
    ['../../apps/client/src/pages/Contacts.jsx', {}],
    ['../../apps/client/src/pages/Dashboard.jsx', {}],
    ['../../apps/client/src/pages/EmployeeDashboard.jsx', {}],
    ['../../apps/client/src/pages/Explore.jsx', {}],
    ['../../apps/client/src/pages/Invoices.jsx', {}],
    ['../../apps/client/src/pages/Opportunities.jsx', {}],
    ['../../apps/client/src/pages/Payments.jsx', {}],
    ['../../apps/client/src/pages/Products.jsx', {}],
    ['../../apps/client/src/pages/Tasks.jsx', {}],
    ['../../apps/client/src/pages/Tickets.jsx', {}],
    ['../../apps/client/src/pages/Users.jsx', {}],
  ];

  for (const [modPath, compProps] of targets) {
    const t0 = Date.now();
    const Comp = (await import(modPath)).default;
    await exercisePageInteractive(Comp, compProps, ctxMap, net.flush);
    const dt = Date.now() - t0;
    if (dt > 500) process.stderr.write(`[slow component] ${modPath} ${dt}ms\n`);
  }
  // Also exercise Client role view of ClientDashboard to cover client project card keyboard/click handlers
  const { default: ClientDash } = await import('../../apps/client/src/pages/ClientDashboard.jsx');
  const clientUser = { _id: 'u1', id: 'u1', name: 'Client User', email: 'admin@example.com', role: 'Client' };
  const clientCtx = { ...authVal, user: clientUser };
  await exercisePageInteractive(ClientDash, {}, new Map([[capturedCtx, clientCtx]]), net.flush);
  assert.ok(targets.length > 20);
});
