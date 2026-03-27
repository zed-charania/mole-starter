'use strict';

/**
 * test-data.js — Validate crm-pipeline using local mock data.
 *
 * Sets MONDAY_MOCK_DATA_PATH so fetchBoardItems() loads from mock-data.json
 * instead of calling the real Monday.com API. No credentials required.
 *
 * Usage:
 *   node test-data.js
 */

const path = require('path');

// Point the pipeline at local mock data before requiring config/index
process.env.MONDAY_MOCK_DATA_PATH = path.join(__dirname, 'mock-data.json');

// Require ANTHROPIC_API_KEY stub for module load (not used in mock path)
if (!process.env.ANTHROPIC_API_KEY) {
  process.env.ANTHROPIC_API_KEY = 'TEST_TOKEN';
}

const { fetchBoardItems, identifyFollowUps } = require('./index');

async function main() {
  console.log('--- crm-pipeline test-data run ---');

  const items = await fetchBoardItems();
  console.log(`Loaded ${items.length} mock board item(s):`);
  items.forEach((item) => console.log(`  - [${item.id}] ${item.name}`));

  const followUps = identifyFollowUps(items);
  console.log(`\nFollow-ups identified (${followUps.length}):`);
  followUps.forEach((item) => {
    const statusCol = item.column_values?.find((c) => c.id === 'status');
    const lastContactCol = item.column_values?.find((c) => c.id === 'last_contact');
    console.log(`  - ${item.name} [${statusCol?.text}] last: ${lastContactCol?.text ?? 'never'}`);
  });

  console.log('\ntest-data.js: PASS');
}

main().catch((err) => {
  console.error('test-data.js FAIL:', err.message);
  process.exit(1);
});
