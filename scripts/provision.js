#!/usr/bin/env node
'use strict';

/**
 * provision.js — Deploy a workflow template to a target machine.
 *
 * Usage:
 *   node scripts/provision.js --template <name> --config <path> [--machine <id>] [--dry-run]
 *
 * Options:
 *   --template <name>   Template to deploy (e.g. crm-pipeline, ecom-reporting)
 *   --config <path>     Path to JSON config file for this deployment
 *   --machine <id>      Target machine ID (from mole API)
 *   --dry-run           Print the job payload without deploying; no network calls required
 *   --help              Show this help text
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// ---------------------------------------------------------------------------
// Arg parsing
// ---------------------------------------------------------------------------

const args = process.argv.slice(2);

function getFlag(name) {
  const idx = args.indexOf(name);
  if (idx === -1) return null;
  return args[idx + 1] ?? null;
}

function hasFlag(name) {
  return args.includes(name);
}

if (hasFlag('--help') || hasFlag('-h')) {
  console.log(`
Usage:
  node scripts/provision.js --template <name> --config <path> [--machine <id>] [--dry-run]

Options:
  --template  Template name (crm-pipeline, ecom-reporting, email-triage)
  --config    Path to JSON config file
  --machine   Target machine ID from the mole server
  --dry-run   Preview the job payload without deploying (no API calls needed)
  --help      Show this help
`);
  process.exit(0);
}

const templateName = getFlag('--template');
const configPath = getFlag('--config');
const machineId = getFlag('--machine');
const isDryRun = hasFlag('--dry-run');

// ---------------------------------------------------------------------------
// Validation — happens before any network calls
// ---------------------------------------------------------------------------

if (!templateName) {
  console.error('Error: --template is required');
  process.exit(1);
}

if (!configPath) {
  console.error('Error: --config is required');
  process.exit(1);
}

// --dry-run guard: checked here, before machine resolution, so no network call
// is attempted when the user only wants to preview the payload.
if (isDryRun && !machineId) {
  console.log('Dry-run mode. Tip: add --machine <id> to target a specific machine.');
  console.log('(No mole server connection required for --dry-run)');
}

// Load config file
let deployConfig;
try {
  const raw = fs.readFileSync(path.resolve(configPath), 'utf8');
  deployConfig = JSON.parse(raw);
} catch (err) {
  console.error(`Error: could not read config file "${configPath}": ${err.message}`);
  process.exit(1);
}

// Verify template exists
const templatesRoot = path.join(__dirname, '..', 'packages');
const templateDir = path.join(templatesRoot, templateName);
if (!fs.existsSync(templateDir)) {
  console.error(`Error: template "${templateName}" not found in packages/`);
  console.error(`Available templates: ${fs.readdirSync(templatesRoot).join(', ')}`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Build job payload
// ---------------------------------------------------------------------------

const jobPayload = {
  template: templateName,
  machine: machineId ?? null,
  config: deployConfig,
  timestamp: new Date().toISOString(),
};

// ---------------------------------------------------------------------------
// Dry-run path — print and exit, no network
// ---------------------------------------------------------------------------

if (isDryRun) {
  console.log('\n--- Dry Run: Job Payload ---');
  console.log(JSON.stringify(jobPayload, null, 2));
  console.log('--- End Dry Run ---\n');
  console.log('Dry run complete. No deployment was made.');
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Live path — machine resolution then deploy
// ---------------------------------------------------------------------------

const MOLE_API_URL = process.env.MOLE_API_URL || 'http://localhost:4000';

if (!machineId) {
  console.log('Fetching available machines...');
  fetchMachines(MOLE_API_URL, (err, machines) => {
    if (err) {
      console.error(`Fatal error: ${err.message}`);
      process.exit(1);
    }
    if (!machines.length) {
      console.error('No machines available. Is the mole server running?');
      process.exit(1);
    }
    const target = machines[0];
    console.log(`Using machine: ${target.id} (${target.name ?? target.hostname})`);
    deploy({ ...jobPayload, machine: target.id });
  });
} else {
  deploy(jobPayload);
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fetchMachines(apiUrl, cb) {
  const url = new URL('/api/machines', apiUrl);
  const options = {
    hostname: url.hostname,
    port: url.port || 80,
    path: url.pathname,
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  };

  const req = (url.protocol === 'https:' ? https : require('http')).request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      try {
        cb(null, JSON.parse(data));
      } catch (e) {
        cb(new Error(`Invalid JSON from mole API: ${e.message}`));
      }
    });
  });
  req.on('error', cb);
  req.end();
}

function deploy(payload) {
  console.log(`Deploying template "${payload.template}" to machine ${payload.machine}...`);
  const url = new URL('/api/deployments', MOLE_API_URL);
  const body = JSON.stringify(payload);
  const options = {
    hostname: url.hostname,
    port: url.port || 80,
    path: url.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(body),
    },
  };

  const req = (url.protocol === 'https:' ? https : require('http')).request(options, (res) => {
    let data = '';
    res.on('data', (chunk) => { data += chunk; });
    res.on('end', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        console.log('Deployment successful.');
        try { console.log(JSON.stringify(JSON.parse(data), null, 2)); } catch (_) { console.log(data); }
      } else {
        console.error(`Deployment failed (HTTP ${res.statusCode}): ${data}`);
        process.exit(1);
      }
    });
  });
  req.on('error', (err) => {
    console.error(`Fatal error: ${err.message}`);
    process.exit(1);
  });
  req.write(body);
  req.end();
}
