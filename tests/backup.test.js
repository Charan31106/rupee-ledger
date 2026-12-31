import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BACKUP_SCHEMA_VERSION, createBackupPayload, validateBackupPayload } from '../src/backup.js';

describe('backup helpers', () => {
  it('round-trips a valid versioned workspace backup', () => {
    const payload = createBackupPayload({
      expenses: [{ id: '1', description: 'Book', amount: 300, category: 'Other', paidBy: 'You', date: '2026-12-31' }],
      budgets: { overall: 10000, categories: {} },
      recurringBills: [],
    });
    assert.equal(payload.schemaVersion, BACKUP_SCHEMA_VERSION);
    const check = validateBackupPayload(payload);
    assert.equal(check.ok, true);
    assert.equal(check.data.expenses.length, 1);
  });

  it('rejects backups from unknown apps or invalid shapes', () => {
    assert.equal(validateBackupPayload(null).ok, false);
    assert.equal(validateBackupPayload({ app: 'other-app', data: {} }).ok, false);
  });
});
