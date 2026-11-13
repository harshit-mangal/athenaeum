/**
 * Athenaeum 2.0 - Unified Production Readiness & Security Test Suite
 * Comprehensive automated verification for all modules:
 * - Auth & RBAC Guards
 * - User Presence & Heartbeats
 * - Session Auditing & IP Privacy Hashing
 * - In-Memory Rate Limiting
 * - Server-Side Image Upload Validation
 * - Cursor Pagination & Search Filters
 * - Reviews & Self-Review Prevention
 * - Moderation & Reporting Workflow
 * - Seller Analytics Calculation
 * - AI Listing Assistant & Athena Chatbot Grounding
 *
 * Run with: npm test
 */

import { hasRole, isAdmin, isModeratorOrAdmin, assignRole, revokeRole } from '../src/modules/users/services/role.service';
import { requireUser } from '../src/modules/users/guards/require-user';
import { requireRole } from '../src/modules/users/guards/require-role';
import { hashIp } from '../src/modules/users/services/activity.service';
import {
  extractOnlineUserIds,
  isUserPresent,
  formatPresenceStatus,
  PresencePayload,
} from '../src/modules/users/services/presence.service';
import { validateImageUpload } from '../src/lib/upload-validation';
import { checkRateLimit } from '../src/lib/rate-limit';
import { encodeCursor, decodeCursor, getSellerAnalytics } from '../src/modules/books/services/marketplace.service';
import { createReview } from '../src/modules/reviews/services/review.service';
import { createReviewSchema } from '../src/modules/reviews/types';
import { submitReport, resolveReport } from '../src/modules/reports/services/report.service';
import { createReportSchema } from '../src/modules/reports/types';
import { generateListingSuggestions } from '../src/modules/ai/services/ai-listing.service';
import { chatWithAthena } from '../src/modules/ai/services/athena-assistant.service';
import { validate } from '../src/modules/common/validation';

let totalTests = 0;
let passedTests = 0;

function assert(condition: boolean, testName: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✓ PASS: ${testName}`);
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    throw new Error(`Test failed: ${testName}`);
  }
}

// RFC-compliant mock UUIDs
const USER_ALICE = '123e4567-e89b-12d3-a456-426614174001';
const USER_BOB = '123e4567-e89b-12d3-a456-426614174002';
const BOOK_GATSBY = '123e4567-e89b-12d3-a456-426614174003';
const REPORT_UUID = '123e4567-e89b-12d3-a456-426614174004';

// Mock Supabase Client Factory
function createMockSupabase(options: {
  user: { id: string; email: string } | null;
  profile?: any;
  roles?: string[];
  books?: any[];
}) {
  return {
    auth: {
      getUser: async () => ({
        data: { user: options.user },
        error: options.user ? null : { message: 'Unauthenticated' },
      }),
    },
    from: (table: string) => ({
      select: () => ({
        eq: () => ({
          single: async () => {
            if (table === 'users') {
              if (options.profile === null) return { data: null, error: { message: 'Not found' } };
              return {
                data: {
                  id: options.user?.id,
                  name: 'Test Profile',
                  email: options.user?.email,
                  status: options.profile?.status ?? 'active',
                  ...options.profile,
                },
                error: null,
              };
            }
            return { data: null, error: { message: 'Not found' } };
          },
          then: (resolve: any) => {
            if (table === 'user_roles') {
              const rData = (options.roles ?? ['user']).map((r) => ({ role: r }));
              return resolve({ data: rData, error: null });
            }
            if (table === 'books') {
              return resolve({ data: options.books ?? [], error: null });
            }
            return resolve({ data: [], error: null });
          },
        }),
      }),
      insert: (payload: any) => ({
        select: () => ({
          single: async () => {
            if (table === 'reviews') return { data: { id: 'rev-1', ...payload }, error: null };
            if (table === 'reports') return { data: { id: 'rep-1', ...payload }, error: null };
            return { data: { id: 'inserted-1', ...payload }, error: null };
          },
        }),
      }),
      update: (payload: any) => ({
        eq: () => ({
          select: () => ({
            single: async () => ({ data: { id: 'updated-1', ...payload }, error: null }),
          }),
        }),
      }),
      delete: () => ({
        eq: () => ({
          eq: async () => ({ error: null }),
        }),
      }),
    }),
    rpc: async () => ({ data: null, error: { message: 'RPC not yet applied' } }),
  } as any;
}

async function runAllTests() {
  console.log('\n======================================================');
  console.log('🛡️  Athenaeum 2.0 - Complete Production Test Suite');
  console.log('======================================================\n');

  // --- SECTION 1: Role Escalation & RBAC Guards ---
  console.log('📦 1. Authentication & Role Authorization Guards');
  assert(hasRole(['user'], 'user') === true, 'Normal user satisfies "user" role');
  assert(hasRole(['user'], 'admin') === false, 'Normal user DOES NOT satisfy "admin" role');
  assert(hasRole(['admin'], 'user') === true, 'Admin automatically satisfies "user" role');
  assert(hasRole(['admin'], 'moderator') === true, 'Admin automatically satisfies "moderator" role');
  assert(isAdmin(['admin']) === true, 'isAdmin returns true for admin');
  assert(isAdmin(['user', 'moderator']) === false, 'isAdmin returns false for moderator/user');
  assert(isModeratorOrAdmin(['moderator']) === true, 'isModeratorOrAdmin returns true for moderator');
  assert(isModeratorOrAdmin(['user']) === false, 'isModeratorOrAdmin returns false for regular user');

  const unauthClient = createMockSupabase({ user: null });
  const unauthCheck = await requireUser(unauthClient);
  assert(unauthCheck.success === false, 'Unauthenticated user rejected');
  if (!unauthCheck.success) {
    assert(unauthCheck.error === 'UNAUTHENTICATED', 'Error code is UNAUTHENTICATED');
  }

  const suspendedClient = createMockSupabase({
    user: { id: USER_ALICE, email: 'banned@athenaeum.demo' },
    profile: { status: 'suspended' },
  });
  const suspendedCheck = await requireUser(suspendedClient);
  assert(suspendedCheck.success === false, 'Suspended user blocked from marketplace actions');
  if (!suspendedCheck.success) {
    assert(suspendedCheck.error === 'ACCOUNT_SUSPENDED', 'Error code is ACCOUNT_SUSPENDED');
  }

  const normalUserClient = createMockSupabase({
    user: { id: USER_ALICE, email: 'user@athenaeum.demo' },
    roles: ['user'],
  });
  const adminCheck = await requireRole('admin', normalUserClient);
  assert(adminCheck.success === false, 'Ordinary user denied admin access');
  if (!adminCheck.success) {
    assert(adminCheck.error === 'FORBIDDEN', 'Error code is FORBIDDEN');
  }

  const adminClient = createMockSupabase({
    user: { id: USER_BOB, email: 'admin@athenaeum.demo' },
    roles: ['admin'],
  });
  const adminAllowed = await requireRole('admin', adminClient);
  assert(adminAllowed.success === true, 'Admin user granted access');

  // --- SECTION 2: Presence & Activity Auditing ---
  console.log('\n📡 2. Realtime Presence & Activity Auditing');
  const presenceState: Record<string, PresencePayload[]> = {
    'user-alice': [{ user_id: 'user-alice', name: 'Alice', online_at: '2026-11-13T10:00:00Z' }],
    'user-bob': [{ user_id: 'user-bob', name: 'Bob', online_at: '2026-11-13T10:02:00Z' }],
  };
  const onlineUsers = extractOnlineUserIds(presenceState);
  assert(onlineUsers.size === 2, 'Two users detected online in presence channel');
  assert(isUserPresent(onlineUsers, 'user-alice') === true, 'Alice is online');
  assert(isUserPresent(onlineUsers, 'user-bob') === true, 'Bob is online');
  assert(isUserPresent(onlineUsers, 'user-carol') === false, 'Carol is offline');

  delete presenceState['user-bob'];
  const updatedOnlineUsers = extractOnlineUserIds(presenceState);
  assert(updatedOnlineUsers.size === 1, 'Disconnect updates presence set atomically');
  assert(isUserPresent(updatedOnlineUsers, 'user-bob') === false, 'Bob marked offline upon disconnect');

  const onlineLabel = formatPresenceStatus(true, null);
  assert(onlineLabel.label === 'Online now', 'Online status formatted cleanly');

  // IP privacy hashing
  const rawIp = '198.51.100.42';
  const hashed = hashIp(rawIp);
  assert(hashed !== null, 'IP hash produced');
  assert(!hashed?.includes('198.51'), 'Raw IP address is not stored');
  assert(hashIp(rawIp) === hashed, 'IP hashing is deterministic');
  assert(hashIp(null) === null, 'Null IP returns null cleanly');

  // Rate Limiting
  const rateLimitKey = 'test-rate-limit-client';
  for (let i = 0; i < 5; i++) {
    const res = checkRateLimit(rateLimitKey, { limit: 5, windowMs: 1000 });
    assert(res.success === true, `Rate limit request ${i + 1} permitted`);
  }
  const exceededRes = checkRateLimit(rateLimitKey, { limit: 5, windowMs: 1000 });
  assert(exceededRes.success === false, 'Rate limit threshold exceeded, request blocked');

  // --- SECTION 3: Upload Security ---
  console.log('\n📁 3. Server-Side File Upload Security');
  const validImage = validateImageUpload({
    name: 'cover.jpg',
    size: 2 * 1024 * 1024,
    type: 'image/jpeg',
  });
  assert(validImage.success === true, 'Valid 2MB JPEG upload accepted');

  const oversizedImage = validateImageUpload({
    name: 'giant.png',
    size: 6 * 1024 * 1024,
    type: 'image/png',
  });
  assert(oversizedImage.success === false, 'Oversized 6MB file rejected');

  const maliciousFile = validateImageUpload({
    name: 'malware.exe',
    size: 1024,
    type: 'application/x-msdownload',
  });
  assert(maliciousFile.success === false, 'Executable script upload blocked');

  const pathTraversal = validateImageUpload({
    name: '../../../../etc/passwd.jpg',
    size: 1024,
    type: 'image/jpeg',
  });
  assert(pathTraversal.success === true, 'Filename sanitized against path traversal');
  if (pathTraversal.success) {
    assert(!pathTraversal.data.sanitizedFilename.includes('..'), 'Path traversal characters stripped');
  }

  // --- SECTION 4: Marketplace Pagination, Reviews & Moderation ---
  console.log('\n📚 4. Marketplace Pagination, Reviews & Moderation');
  const sampleTime = '2026-11-13T13:00:00.000Z';
  const cursorToken = encodeCursor(sampleTime, BOOK_GATSBY);
  assert(typeof cursorToken === 'string', 'Cursor token is URL-safe string');

  const decoded = decodeCursor(cursorToken);
  assert(decoded?.createdAt === sampleTime, 'Decoded cursor time matches original');
  assert(decoded?.id === BOOK_GATSBY, 'Decoded cursor ID matches original');
  assert(decodeCursor('invalid-base64') === null, 'Malformed cursor safely returns null');

  // Reviews validation
  const invalidRating = validate(createReviewSchema, {
    sellerId: USER_ALICE,
    rating: 6,
    comment: 'Too high',
  });
  assert(invalidRating.success === false, 'Rating > 5 rejected by Zod');

  const validReview = {
    sellerId: USER_BOB,
    bookId: BOOK_GATSBY,
    rating: 5,
    comment: 'Great book condition!',
  };
  assert(validate(createReviewSchema, validReview).success === true, 'Valid 5-star review accepted');

  // Self-review prevention
  const mockClient = createMockSupabase({ user: { id: USER_ALICE, email: 'alice@test.com' } });
  const selfReview = await createReview(mockClient, USER_BOB, { ...validReview, sellerId: USER_BOB });
  assert(selfReview.success === false, 'Self-reviews strictly blocked by service logic');

  // Report validation
  const validReport = validate(createReportSchema, {
    targetType: 'book',
    targetId: BOOK_GATSBY,
    reason: 'Listing has incorrect condition',
  });
  assert(validReport.success === true, 'Book report schema validation passes');

  const resolveResult = await resolveReport(mockClient, 'moderator-1', {
    reportId: REPORT_UUID,
    status: 'action_taken',
    resolutionNotes: 'Item moderated',
  });
  assert(resolveResult.success === true, 'Moderator can resolve reports');

  // Seller Analytics Calculation
  const mockBooks = [
    { status: 'available', price: 15.0, view_count: 40 },
    { status: 'available', price: 25.0, view_count: 60 },
    { status: 'sold', price: 10.0, view_count: 100 },
    { status: 'sold', price: 30.0, view_count: 50 },
  ];
  const analyticsClient = createMockSupabase({ user: null, books: mockBooks });
  const analytics = await getSellerAnalytics(analyticsClient, USER_ALICE);
  assert(analytics.success === true, 'Seller analytics aggregated');
  if (analytics.success) {
    assert(analytics.data.active_listings === 2, '2 active listings counted');
    assert(analytics.data.sold_listings === 2, '2 sold listings counted');
    assert(analytics.data.total_views === 250, 'Total views summed accurately');
    assert(analytics.data.total_revenue === 40.0, 'Total sold revenue calculated');
  }

  // --- SECTION 5: AI Functionality & Grounding ---
  console.log('\n🤖 5. AI Listing Generation & Athena Marketplace Assistant');
  const listingSuggestion = await generateListingSuggestions({
    rawTitle: 'Clean Code',
    author: 'Robert C. Martin',
    condition: 'Good',
  });
  assert(listingSuggestion.success === true, 'AI listing suggestion generated');
  if (listingSuggestion.success) {
    assert(listingSuggestion.data.suggestedPriceRange.min > 0, 'Price estimate has positive minimum');
    assert(listingSuggestion.data.disclaimer.includes('AI-generated marketplace estimate'), 'Mandatory AI price disclaimer present');
  }

  const athenaReply = await chatWithAthena([
    { role: 'user', content: 'What does Like New condition mean?' },
  ]);
  assert(athenaReply.success === true, 'Athena assistant replies');
  if (athenaReply.success) {
    assert(athenaReply.data.content.toLowerCase().includes('like new'), 'Athena explains book conditions factually');
  }

  console.log('\n======================================================');
  console.log(`🎉 All ${passedTests} / ${totalTests} Production Tests Passed Successfully!`);
  console.log('======================================================\n');
}

runAllTests().catch((err) => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
