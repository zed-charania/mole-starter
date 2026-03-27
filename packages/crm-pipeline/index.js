'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');
const config = require('./config');

// ---------------------------------------------------------------------------
// Monday.com data fetching
// ---------------------------------------------------------------------------

/**
 * Fetch board items from Monday.com (or from a local mock file).
 *
 * If config.monday.mockDataPath is set, board items are loaded from that JSON
 * file instead of calling the real Monday.com API — enabling offline testing
 * and CI validation without live credentials.
 *
 * @returns {Promise<Array>} Array of board item objects
 */
async function fetchBoardItems() {
  if (config.monday.mockDataPath) {
    const resolved = path.resolve(config.monday.mockDataPath);
    console.log(`[mock] Loading board items from ${resolved}`);
    const raw = fs.readFileSync(resolved, 'utf8');
    return JSON.parse(raw);
  }

  if (!config.monday.apiKey) {
    throw new Error('MONDAY_API_KEY is required when not using mock data');
  }
  if (!config.monday.boardId) {
    throw new Error('MONDAY_BOARD_ID is required when not using mock data');
  }

  const query = `
    query {
      boards(ids: [${config.monday.boardId}]) {
        items_page(limit: 100) {
          items {
            id
            name
            column_values {
              id
              text
            }
          }
        }
      }
    }
  `;

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ query });
    const options = {
      hostname: 'api.monday.com',
      path: '/v2',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': config.monday.apiKey,
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.errors) {
            reject(new Error(`Monday.com API error: ${JSON.stringify(parsed.errors)}`));
            return;
          }
          const items = parsed.data?.boards?.[0]?.items_page?.items ?? [];
          resolve(items);
        } catch (err) {
          reject(err);
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Follow-up analysis
// ---------------------------------------------------------------------------

/**
 * Identify items that need follow-up action.
 * Rules (configurable):
 *   - Status "Stuck" or "New Lead"
 *   - No contact in the past 14 days
 */
function identifyFollowUps(items) {
  const now = new Date();
  const staleAfterDays = 14;

  return items.filter((item) => {
    const statusCol = item.column_values?.find((c) => c.id === 'status');
    const lastContactCol = item.column_values?.find((c) => c.id === 'last_contact');

    const status = statusCol?.text ?? '';
    const lastContact = lastContactCol?.text ? new Date(lastContactCol.text) : null;

    const isStaleStatus = ['Stuck', 'New Lead', 'Working on it'].includes(status);
    const daysSinceContact = lastContact
      ? Math.floor((now - lastContact) / (1000 * 60 * 60 * 24))
      : Infinity;

    return isStaleStatus && daysSinceContact >= staleAfterDays;
  });
}

// ---------------------------------------------------------------------------
// Alerting
// ---------------------------------------------------------------------------

async function sendAlert(message) {
  if (!config.alerts.webhookUrl) {
    console.log(`[alert] ${message}`);
    return;
  }

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ text: message });
    const url = new URL(config.alerts.webhookUrl);
    const options = {
      hostname: url.hostname,
      path: url.pathname + url.search,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    };

    const req = https.request(options, (res) => {
      res.resume();
      res.on('end', resolve);
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ---------------------------------------------------------------------------
// Main pipeline
// ---------------------------------------------------------------------------

async function run() {
  console.log('crm-pipeline: starting run');

  const items = await fetchBoardItems();
  console.log(`Fetched ${items.length} board item(s)`);

  const followUps = identifyFollowUps(items);
  console.log(`Identified ${followUps.length} item(s) needing follow-up`);

  if (followUps.length === 0) {
    console.log('No follow-ups needed — done.');
    return;
  }

  const lines = followUps.map((item) => {
    const lastContactCol = item.column_values?.find((c) => c.id === 'last_contact');
    const statusCol = item.column_values?.find((c) => c.id === 'status');
    return `• ${item.name} — status: ${statusCol?.text ?? 'unknown'}, last contact: ${lastContactCol?.text ?? 'never'}`;
  });

  const alertMessage = `CRM Follow-Up Alert\n\n${lines.join('\n')}`;
  await sendAlert(alertMessage);
  console.log('Alert sent.');
}

if (require.main === module) {
  run().catch((err) => {
    console.error('crm-pipeline error:', err.message);
    process.exit(1);
  });
}

module.exports = { fetchBoardItems, identifyFollowUps };
