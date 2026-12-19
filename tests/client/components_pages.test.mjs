import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

// Lightweight browser/DOM shims for SSR + handler testing
function setupDomShims(userObj = { _id: 'u1', id: 'u1', name: 'Admin User', email: 'admin@example.com', role: 'Admin', profilePic: 'http://document-service:5007/uploads/pic.png' }) {
  const store = new Map();
  if (userObj) {
    store.set('token', 'fake-jwt');
    store.set('user', JSON.stringify(userObj));
  }
  globalThis.__VITE_ENV__ = { VITE_API_URL: 'http://localhost:5000', VITE_GOOGLE_CLIENT_ID: 'test-client-id' };
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
  };
  globalThis.sessionStorage = { clear: () => {} };
  const createdElements = [];
  const elementsById = new Map();
    globalThis.document = {
    head: { appendChild: () => {}, querySelectorAll: () => [] },
    body: { appendChild: (el) => createdElements.push(el) },
    createElement: (tag) => ({ tagName: tag.toUpperCase(), style: {}, setAttribute: () => {}, appendChild: () => {} }),
    createTextNode: (t) => ({ nodeValue: t }),
    getElementById: (id) => elementsById.get(id) || null,
    querySelector: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
    visibilityState: 'visible',
  };
  globalThis.window = {
    location: { href: 'http://localhost:5173/', origin: 'http://localhost:5173', pathname: '/' },
    scrollTo: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    pageYOffset: 0,
    innerWidth: 1280,
  };
  globalThis.Element = class Element {};
  globalThis.HTMLElement = class HTMLElement extends globalThis.Element {};
  if (!globalThis.navigator) {
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'node' }, configurable: true });
  }
  if (!globalThis.location) {
    Object.defineProperty(globalThis, 'location', { value: globalThis.window.location, configurable: true });
  }
  return { createdElements, elementsById, store };
}

setupDomShims();

test('1. initGoogleAuthButton initializes, renders Google button, and cleans up intervals', async () => {
  const { elementsById } = setupDomShims();
  const targetDiv = { innerHTML: 'old' };
  elementsById.set('googleSignInDiv', targetDiv);

  let initCalled = 0;
  let renderCalled = 0;
  globalThis.window.google = {
    accounts: {
      id: {
        initialize(cfg) { initCalled += 1; assert.equal(cfg.client_id, 'test-client-id'); },
        renderButton(el, opts) { renderCalled += 1; assert.equal(el, targetDiv); assert.equal(opts.theme, 'outline'); }
      }
    }
  };
  delete globalThis.window.__testGoogleFlag;

  const { initGoogleAuthButton } = await import('../../apps/client/src/utils/googleAuthButton.js');
  const cleanup = initGoogleAuthButton({
    elementId: 'googleSignInDiv',
    initFlagKey: '__testGoogleFlag',
    onSuccess: () => {},
  });
  assert.equal(initCalled, 1);
  assert.equal(renderCalled, 1);
  assert.equal(targetDiv.innerHTML, '');
  cleanup();

  // Exercise delayed Google SDK arrival path via interval
  delete globalThis.window.google;
  const cleanupDelayed = initGoogleAuthButton({
    elementId: 'googleSignInDiv',
    initFlagKey: '__testGoogleFlag',
    onSuccess: () => {},
  });
  assert.equal(initCalled, 1);
  cleanupDelayed();
});

test('2. AuthProvider sanitizeUser strips legacy http://document-service:5007 prefix cleanly without issuing HTTP requests', async () => {
  setupDomShims({
    _id: 'c1',
    id: 'c1',
    name: 'Client User',
    email: 'client@example.com',
    role: 'Client',
    salary: 5000,
    department: 'Sales',
    designation: 'VIP',
    profilePic: 'http://document-service:5007/uploads/avatar.png',
  });

  const { AuthProvider, useAuth } = await import('../../apps/client/src/context/AuthContext.jsx');
  let capturedAuth = null;
  const Probe = () => {
    capturedAuth = useAuth();
    return React.createElement('span', null, capturedAuth.user?.profilePic || '');
  };
  const html = renderToStaticMarkup(
    React.createElement(MemoryRouter, null, React.createElement(AuthProvider, null, React.createElement(Probe)))
  );
  assert.match(html, /\/uploads\/avatar\.png/);
  assert.equal(capturedAuth.user.profilePic, '/uploads/avatar.png');
  assert.equal(capturedAuth.user.salary, undefined);
});

test('3. LandingPage, Auth pages, and Settings render cleanly with refactored AuthShell, AvatarTrigger, and accessible labels', async () => {
  setupDomShims({ _id: 'a1', id: 'a1', name: 'Admin', email: 'a@x.com', role: 'Admin', profilePic: '/uploads/a.png' });
  const { AuthProvider } = await import('../../apps/client/src/context/AuthContext.jsx');
  const LandingPage = (await import('../../apps/client/src/pages/LandingPage.jsx')).default;
  const Login = (await import('../../apps/client/src/pages/Login.jsx')).default;
  const Signup = (await import('../../apps/client/src/pages/Signup.jsx')).default;
  const Forgotpassword = (await import('../../apps/client/src/pages/Forgotpassword.jsx')).default;
  const Resetpassword = (await import('../../apps/client/src/pages/Resetpassword.jsx')).default;
  const Settings = (await import('../../apps/client/src/pages/Settings.jsx')).default;

  const wrap = (Comp, props = {}) =>
    renderToStaticMarkup(
      React.createElement(MemoryRouter, null, React.createElement(AuthProvider, null, React.createElement(Comp, props)))
    );

  const landingHtml = wrap(LandingPage);
  assert.match(landingHtml, /Sales &amp; Pipeline/);
  assert.match(landingHtml, /Support &amp; Helpdesk/);
  assert.match(landingHtml, /Vikram Malhotra/);

  const loginHtml = wrap(Login);
  assert.match(loginHtml, /for="login-work-email"/);
  assert.match(loginHtml, /id="login-password"/);

  const signupHtml = wrap(Signup);
  assert.match(signupHtml, /for="signup-email"/);
  assert.match(signupHtml, /id="signup-password"/);

  const forgotHtml = wrap(Forgotpassword);
  assert.match(forgotHtml, /Reset your password/);
  assert.match(forgotHtml, /for="forgot-work-email"/);

  const resetHtml = wrap(Resetpassword);
  assert.match(resetHtml, /Set new password/);
  assert.match(resetHtml, /for="reset-otp"/);

  const settingsAdminHtml = wrap(Settings);
  assert.match(settingsAdminHtml, /for="settings-full-name"/);
  assert.match(settingsAdminHtml, /role="button"/);

  // Employee restriction gate in Settings
  setupDomShims({ _id: 'e1', id: 'e1', name: 'Emp', email: 'e@x.com', role: 'Employee' });
  const settingsEmpHtml = wrap(Settings);
  assert.match(settingsEmpHtml, /Access Restricted/);
});

test('4. Shared layout, modals, payroll drawer, and CRM/HR pages render accessible controls without runtime errors', async () => {
  setupDomShims({ _id: 'a1', id: 'a1', name: 'Admin', email: 'a@x.com', role: 'Admin' });
  const { AuthProvider } = await import('../../apps/client/src/context/AuthContext.jsx');

  const ApplyLeaveModal = (await import('../../apps/client/src/components/ApplyLeaveModal.jsx')).default;
  const BookingModal = (await import('../../apps/client/src/components/BookingModal.jsx')).default;
  const GeneratePayrollDrawer = (await import('../../apps/client/src/components/payroll/GeneratePayrollDrawer.jsx')).default;
  const PayrollTable = (await import('../../apps/client/src/components/payroll/PayrollTable.jsx')).default;
  const Navbar = (await import('../../apps/client/src/components/Navbar.jsx')).default;
  const Sidebar = (await import('../../apps/client/src/components/Sidebar.jsx')).default;
  const Layout = (await import('../../apps/client/src/components/Layout.jsx')).default;
  const CurationAnimation = (await import('../../apps/client/src/components/CurationAnimation.jsx')).default;

  const wrap = (el) =>
    renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(AuthProvider, null, el)));

  const leaveHtml = wrap(React.createElement(ApplyLeaveModal, { isOpen: true, onClose: () => {}, onSuccess: () => {} }));
  assert.match(leaveHtml, /for="leave-type"/);
  assert.match(leaveHtml, /for="leave-start-date"/);

  const bookingHtml = wrap(React.createElement(BookingModal, { isOpen: true, onClose: () => {} }));
  assert.match(bookingHtml, /Elite Strategy/i);

  const drawerHtml = wrap(
    React.createElement(GeneratePayrollDrawer, {
      adjustEmployee: { name: 'Ana', email: 'ana@x.com', department: 'Eng' },
      setAdjustEmployee: () => {},
      currentMonth: 'July',
      currentYear: 2026,
      useAutoAttendance: true,
      setUseAutoAttendance: () => {},
      baseSalaryInput: '50000',
      setBaseSalaryInput: () => {},
      presentDaysInput: '20',
      setPresentDaysInput: () => {},
      totalDaysInput: '22',
      setTotalDaysInput: () => {},
      allowancesInput: '0',
      setAllowancesInput: () => {},
      deductionsInput: '0',
      setDeductionsInput: () => {},
      modalError: '',
      generatingId: null,
      handleGenerate: () => {},
      calculatePreviewNet: () => 45000,
    })
  );
  assert.match(drawerHtml, /for="payroll-base-salary"/);
  assert.match(drawerHtml, /for="payroll-auto-attendance"/);

  const tableHtml = wrap(
    React.createElement(PayrollTable, {
      payrolls: [{ _id: 'p1', month: 'July', year: 2026, netSalary: 45000, status: 'Paid', userId: { name: 'Ana', department: 'Eng' } }],
      loading: false,
      isPayrollManager: true,
      setSelectedPayslip: () => {},
      handleDownloadPDF: () => {},
      setShowDeleteConfirm: () => {},
    })
  );
  assert.match(tableHtml, /role="button"/);

  assert.ok(wrap(React.createElement(Navbar)).length > 0);
  assert.ok(wrap(React.createElement(Sidebar, { mobileOpen: true, onClose: () => {} })).includes('role="presentation"'));
  assert.ok(wrap(React.createElement(Layout)).length > 0);
  assert.ok(wrap(React.createElement(CurationAnimation)).length > 0);

  const pagePaths = [
    '../../apps/client/src/pages/Attendance.jsx',
    '../../apps/client/src/pages/Calendar.jsx',
    '../../apps/client/src/pages/ClientDashboard.jsx',
    '../../apps/client/src/pages/Contacts.jsx',
    '../../apps/client/src/pages/Dashboard.jsx',
    '../../apps/client/src/pages/EmployeeDashboard.jsx',
    '../../apps/client/src/pages/Explore.jsx',
    '../../apps/client/src/pages/Invoices.jsx',
    '../../apps/client/src/pages/Opportunities.jsx',
    '../../apps/client/src/pages/Payments.jsx',
    '../../apps/client/src/pages/Products.jsx',
    '../../apps/client/src/pages/Tasks.jsx',
    '../../apps/client/src/pages/Tickets.jsx',
    '../../apps/client/src/pages/Users.jsx',
  ];
  for (const p of pagePaths) {
    const mod = await import(p);
    const Page = mod.default;
    const out = wrap(React.createElement(Page));
    assert.ok(out.length > 0, `Expected non-empty render for ${p}`);
  }
});
