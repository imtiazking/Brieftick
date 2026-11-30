#!/usr/bin/env node
/**
 * Offline acceptance: deploy poll helpers and status file shape (no Vercel network required for parse tests).
 */
import { parseDeploymentStatus } from './vercel-deployment-poll.mjs';
import { emptyStatus } from './staging-deploy-status.mjs';

let fail = 0;
function check(label, ok) {
  if (!ok) {
    console.error(`FAIL ${label}`);
    fail += 1;
  } else console.log(`PASS ${label}`);
}

check('parse READY', parseDeploymentStatus('status Ready') === 'READY');
check('parse ERROR', parseDeploymentStatus('status Error') === 'ERROR');
check('parse BUILDING', parseDeploymentStatus('status Building') === 'BUILDING');

const st = emptyStatus({ mode: 'verify-candidate', gitHead: 'abc' });
check('status vercel phase', st.vercel.phase === 'pending');
check('status postDeployTests phase', st.postDeployTests.phase === 'pending');
check('status tracks vercel vs postDeployTests', st.vercel && st.postDeployTests && 'phase' in st.vercel && 'phase' in st.postDeployTests);

if (fail > 0) process.exit(1);
console.log('acceptance-staging-deploy-polling: PASS');