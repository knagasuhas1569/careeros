import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('Firestore Security Rules Hardening Verification', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const rules = fs.readFileSync(rulesPath, 'utf-8');

  it('enforces default-deny global safety net', () => {
    expect(rules).toContain('match /{document=**}');
    expect(rules).toContain('allow read, write: if false;');
  });

  it('enforces email verification and owner UID match on all user paths', () => {
    expect(rules).toContain('request.auth.token.email_verified == true');
    expect(rules).toContain('request.auth.uid == userId');
    expect(rules).not.toMatch(/allow\s+read:\s+if\s+isSignedIn\(\)/);
  });

  it('validates server timestamps and immutable ownership on updates', () => {
    expect(rules).toContain('incoming().createdAt == request.time');
    expect(rules).toContain('incoming().updatedAt == request.time');
    expect(rules).toContain('incoming().ownerId == existing().ownerId');
    expect(rules).toContain('incoming().createdAt == existing().createdAt');
  });

  it('enforces strict key allowlisting and URL sanitization', () => {
    expect(rules).toContain('affectedKeys().hasOnly(');
    expect(rules).toContain('data.keys().hasAll(');
    expect(rules).toContain('data.keys().hasOnly(');
    expect(rules).toContain("url.matches('^https://");
  });
});
