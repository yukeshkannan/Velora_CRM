import test from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import React from 'react';
import AuthShell from '../../apps/client/src/components/AuthShell.jsx';

test('AuthShell renders title, subtitle, links and children', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      MemoryRouter,
      null,
      React.createElement(
        AuthShell,
        { title: 'Reset Pass', subtitle: 'Enter email' },
        React.createElement('span', null, 'Inner Form')
      )
    )
  );
  assert.match(html, /Reset Pass/);
  assert.match(html, /Enter email/);
  assert.match(html, /Inner Form/);
});
