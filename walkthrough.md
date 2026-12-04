# Security Summary

**Reviewed Files**: 22  
**Issues Resolved**: 3

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Unvalidated AI JSON Payloads | `server/gemini.ts` | 113 | Parsed Gemini JSON responses were cast directly without structural validation, risking malformed fields or unexpected enum values reaching server handlers and client state. | Medium | Fixed | Added strict Zod response validation schemas in `server/aiSchemas.ts` and validated every parsed AI payload in `generateStructuredJson` (`server/gemini.ts:120-125`), mapping validation failures to HTTP 502 via `server.ts:45-50`. |
| Unbounded Certificate Fetch & Oversized Tokens | `server/auth.ts` | 32 | Outbound fetches for Firebase public signing keys had no request timeout and bearer tokens had no maximum length check before parsing. | Low | Fixed | Added `AbortSignal.timeout(8000)` to `fetchGooglePublicCerts` (`server/auth.ts:34`) and rejected oversized bearer tokens over 4,096 characters prior to JWT decoding (`server/auth.ts:170`). |
| Unchecked External Opportunity URLs | `src/components/OpportunitiesView.tsx` | 250 | External opportunity portal links rendered directly into `<a href>` without client-side protocol validation. | Medium | Fixed | Guarded external portal anchor rendering with `isSafeHttpsUrl(opp.officialUrl)` (`src/components/OpportunitiesView.tsx:250`, defined in `src/lib/validation.ts:150-153`), blocking non-HTTPS schemes such as `javascript:` or `data:`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/gemini.ts` | `GEMINI_API_KEY` is read exclusively from server `process.env` and never bundled into browser code or returned in API responses. |
| Request Validation & Payloads | `server.ts` | Every `/api/ai/*` endpoint parses `req.body` through strict Zod schemas (`src/lib/validation.ts`), rejects malformed payloads with HTTP 400, and caps JSON bodies at `256kb`. |
| Authentication & Origin Checks | `server/auth.ts` | Verifies RS256 Firebase ID tokens against Google public X.509 certificates (`aud`, `iss`, `exp`, `iat`, `sub`) and rejects cross-origin browser API calls on `/api/ai/*`. |
| Rate Limiting & Error Handling | `server.ts` | Enforces 30 requests/minute per authenticated UID or IP on `/api/ai/*` and maps internal/AI failures through `formatAiError` without leaking stack traces. |
| Security Headers | `server.ts` | Applies `helmet` HTTP security headers while preserving iframe preview compatibility. |
| Firestore Access Control | `firestore.rules` | Default-deny root rule, strict `isVerifiedOwner(userId)` (`email_verified == true && auth.uid == userId`), immutable `ownerId`/`createdAt`, allowlisted fields, and HTTPS URL regex validation on `githubUrl`. |
| Dependency Audit | `bun.lock` | `bun audit` found zero direct vulnerabilities in application runtime packages and only one transitive advisory inside `firebase > @firebase/firestore > @grpc/grpc-js` (server-side gRPC transport unused by the browser client SDK). |

## PoC Verification

### 1. Unvalidated AI JSON Payloads
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Structural Validation on Upstream AI Output |
| Impact | Medium |
| Affected File | `server/gemini.ts:120` |
| Test Scenario | Upstream AI returns a malformed roadmap payload (`difficulty: "Impossible"`, missing `dailyTasks` array, or invalid JSON). |

#### How It Was Fixed
Added strict Zod schemas in `server/aiSchemas.ts` covering every structured Gemini endpoint and enforced `params.validator.safeParse(rawJson)` inside `generateStructuredJson` (`server/gemini.ts:120-123`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malformed JSON or out-of-schema object returns from Gemini in `generateStructuredJson` (`server/gemini.ts:96-118`) | Enters JSON parser & validator |
| 2 | `params.validator.safeParse(rawJson)` fails at `server/gemini.ts:120-123` | Throws `INVALID_AI_RESPONSE` |
| 3 | `formatAiError` at `server.ts:45-50` catches the error | Returns HTTP `502` with generic safe message |

#### Conclusion
**Fix Verified** - Malformed or unexpected upstream AI payloads are normalized or rejected before reaching client state or Firestore.

---

### 2. Unbounded Certificate Fetch & Oversized Bearer Tokens
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Timeout & Input Bound on Auth Verification |
| Impact | Low |
| Affected File | `server/auth.ts:34,170` |
| Test Scenario | Client sends `Authorization: Bearer <5000+ byte string>` to `/api/ai/career-plan`, or upstream certificate endpoint stalls. |

#### How It Was Fixed
Added a `4096`-character limit check before JWT parsing (`server/auth.ts:170`) and an `8000ms` abort timeout on `fetchGooglePublicCerts` (`server/auth.ts:34`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Oversized `Authorization: Bearer ...` header arrives at `verifyOptionalAuthAndOrigin` (`server/auth.ts:163-169`) | Token extracted |
| 2 | Guard `if (!token \|\| token.length > 4096)` triggers at `server/auth.ts:170-173` | Returns HTTP `401` immediately |
| 3 | If token length is valid and certs must refresh, `AbortSignal.timeout(8000)` at `server/auth.ts:34` bounds fetch wait | **Handled Safely** |

#### Conclusion
**Fix Verified** - Oversized bearer tokens are rejected before base64/JSON parsing and upstream key fetches cannot hang indefinitely.

---

### 3. Unchecked External Opportunity URLs
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe Protocol Rendering in External Anchor Link |
| Impact | Medium |
| Affected File | `src/components/OpportunitiesView.tsx:250` |
| Test Scenario | Opportunity item contains `officialUrl: "javascript:alert(1)"` or `"http://insecure.example"`. |

#### How It Was Fixed
Wrapped external portal link rendering in `isSafeHttpsUrl(opp.officialUrl)` (`src/components/OpportunitiesView.tsx:250`), matching the HTTPS domain regex in `src/lib/validation.ts:150-153`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Opportunity object with `javascript:alert(1)` reaches card render at `src/components/OpportunitiesView.tsx:250` | Evaluated by `isSafeHttpsUrl` |
| 2 | Regex `/^https:\/\/[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/` in `src/lib/validation.ts:152` returns `false` | Anchor tag skipped |
| 3 | Fallback text `"Official URL unavailable"` renders at `src/components/OpportunitiesView.tsx:261-263` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Only valid `https://` URLs can render as clickable portal links in the Opportunities view.
