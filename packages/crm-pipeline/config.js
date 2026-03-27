'use strict';

/**
 * crm-pipeline config
 *
 * Required env vars:
 *   MONDAY_API_KEY   — Monday.com API token (skip when using mock data)
 *   MONDAY_BOARD_ID  — Board ID to pull items from
 *   ANTHROPIC_API_KEY — Claude API key for follow-up generation
 *
 * Optional env vars:
 *   MONDAY_MOCK_DATA_PATH — Path to a JSON file of mock board items (skips live API)
 *   ALERT_WEBHOOK_URL     — Slack / webhook URL for alerts
 */

const config = {
  monday: {
    apiKey: process.env.MONDAY_API_KEY || '',
    boardId: process.env.MONDAY_BOARD_ID || '',
    mockDataPath: process.env.MONDAY_MOCK_DATA_PATH || '',
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    model: 'claude-haiku-4-5-20251001',
  },
  alerts: {
    webhookUrl: process.env.ALERT_WEBHOOK_URL || '',
  },
};

module.exports = config;
