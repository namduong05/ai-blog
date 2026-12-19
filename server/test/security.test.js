import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { test } from "node:test";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import mongoose from "mongoose";
import nodemailer from "nodemailer";
import { cleanPostHtml } from "../utils/cleanPostHtml.js";
import { loadRuntimeConfig, validateRequiredEnv } from "../config/runtime.js";

test("post HTML preserves paragraphs and filters unsafe HTML", () => {
  assert.equal(cleanPostHtml('<p onclick="bad()">Hi</p><script>bad()</script>'), "<p>Hi</p>");
  assert.equal(cleanPostHtml('<a href="javascript:bad()">link</a>'), "<a>link</a>");
});

test("deployment configuration rejects invalid origins, ports and shared secrets", () => {
  assert.deepEqual(loadRuntimeConfig({
    NODE_ENV: "production", PORT: "8080", CLIENT_ORIGINS: "https://blog.example.test", TRUST_PROXY_HOPS: "1",
  }), { port: 8080, origins: ["https://blog.example.test"], proxyHops: 1 });
  assert.throws(() => loadRuntimeConfig({ CLIENT_ORIGINS: "https://blog.example.test/path" }), /CLIENT_ORIGINS/);
  assert.throws(() => loadRuntimeConfig({ PORT: "65536" }), /PORT/);
  assert.throws(() => validateRequiredEnv({ CONNECTION_STRING: "mongodb://localhost", JWT_ACCESS_TOKEN: "same", JWT_REFRESH_TOKEN: "same" }), /different/);
});

function response() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    clearCookie() {},
  };
}

const db = process.env.BLOG_TEST_MONGODB_URI;
test("MongoDB enforces quotas, ownership, and one-time recovery", { skip: !db }, async (t) => {
  process.env.GEMINI_API_KEY ||= "test-no-network";
  process.env.JWT_REFRESH_TOKEN = randomUUID();
  process.env.JWT_ACCESS_TOKEN = randomUUID();
  const { default: User } = await import("../models/User.js");
  const { default: Post } = await import("../models/Post.js");
  const { default: File } = await import("../models/File.js");
  const { addPost } = await import("../controllers/post.js");
  const { deleteFile } = await import("../controllers/file.js");
  const { forgotPassword, resetPassword } = await import("../controllers/auth.js");
  const { isAuth } = await import("../middlewares/auth.js");
  const { generateAccessToken, generateRefreshToken } = await import("../utils/jwt.js");
  const { createContentByAI, aiContentHandler, getAiAccess } = await import("../controllers/ai.js");
  const { reserveDailySlot } = await import("../utils/dailyQuota.js");
  await mongoose.connect(db, { dbName: "blog_test_" + randomUUID(), serverSelectionTimeoutMS: 5000 });
  const fail = (error) => { throw error; };
  try {
    await t.test("reports reject duplicates and enforce the daily quota", async () => {
      const { moderatePostVisibility, reviewPostReport, submitPostReport } = await import("../controllers/postReport.js");
      const { decidePostAppeal, openModerationCase, submitPostAppeal } = await import("../controllers/postAppeal.js");
      const { default: CoinEntry } = await import("../models/CoinEntry.js");
      const author = await User.create({ name: "Author", email: "author@example.test", password: "seeded" });
      const reporter = await User.create({
        name: "Reporter", email: "reporter@example.test", password: "seeded", isVerified: true,
      });
      const posts = await Post.insertMany(Array.from({ length: 4 }, () => ({
        title: "Report fixture", updatedBy: author.id,
      })));
      async function report(post, user = reporter) {
        const res = response();
        await submitPostReport({
          user: { id: user.id }, validated: { params: { id: post.id }, body: { reason: "spam" } },
        }, res);
        return res.statusCode;
      }
      assert.equal(await report(posts[0], author), 403);
      assert.deepEqual((await Promise.all([report(posts[0]), report(posts[0])])).sort(), [201, 409]);
      assert.equal(await report(posts[1]), 201);
      assert.equal(await report(posts[2]), 201);
      assert.equal(await report(posts[3]), 429);

      const admin = await User.create({ name: "Moderator", email: "moderator@example.test", password: "seeded", role: 1 });
      const secondReporter = await User.create({
        name: "Second reporter", email: "second-reporter@example.test", password: "seeded", isVerified: true,
      });
      await User.updateOne({ _id: author.id }, { $set: { coinBalance: 5 } });
      await CoinEntry.create({
        _id: `post_published:${posts[0].id}`, user: author.id, post: posts[0].id, reason: "post_published", amount: 5,
      });
      assert.equal(await report(posts[0], secondReporter), 201);
      async function review(post, decision, user = reporter) {
        const res = response();
        await reviewPostReport({
          user: { id: admin.id }, validated: {
            params: { reportId: `${post.id}:${user.id}` }, body: { decision, explanation: "Đã xem xét." },
          },
        }, res);
        return res.statusCode;
      }
      assert.deepEqual((await Promise.all([
        review(posts[0], "accepted"), review(posts[0], "accepted", secondReporter),
      ])).sort(), [200, 409]);
      assert.equal(await CoinEntry.countDocuments({ post: posts[0].id, reason: "report_reward" }), 0);
      assert.equal(await (await import("../models/PostReport.js")).default.countDocuments({
        post: posts[0].id, status: "accepted",
      }), 2);
      assert.equal((await Post.findById(posts[0].id)).moderationHidden, true);
      assert.equal(await review(posts[0], "accepted"), 409);
      assert.equal(await review(posts[1], "dismissed"), 200);
      assert.equal(await CoinEntry.countDocuments({ post: posts[1].id }), 0);
      assert.equal(await review(posts[2], "abusive"), 200);
      assert.equal(await CoinEntry.countDocuments({ post: posts[2].id, reason: "report_abuse", amount: -25 }), 1);
      assert.equal((await User.findById(reporter.id).select("+abusiveReportCount")).abusiveReportCount, 1);

      const prematureRestore = response();
      await moderatePostVisibility({
        user: { id: admin.id }, validated: {
          params: { id: posts[0].id }, body: { hidden: false, explanation: "Đã khôi phục." },
        },
      }, prematureRestore);
      assert.equal(prematureRestore.statusCode, 409);
      await submitPostAppeal({ user: { id: author.id }, validated: {
        params: { id: posts[0].id }, body: { explanation: "Vui lòng xem xét lại." },
      } }, response());
      const decisionRequest = { user: { id: admin.id }, validated: {
        params: { id: posts[0].id }, body: { decision: "restore", explanation: "Đã khôi phục." },
      } };
      await assert.rejects(decidePostAppeal(decisionRequest, response()), { status: 403 });
      assert.equal((await Post.findById(posts[0].id)).moderationHidden, true);
      const reviewer = await User.create({ name: "Reviewer", email: "reviewer@example.test", password: "seeded", role: 1 });
      decisionRequest.user.id = reviewer.id;
      await decidePostAppeal(decisionRequest, response());
      assert.equal((await Post.findById(posts[0].id)).moderationHidden, false);
      assert.equal((await User.findById(author.id).select("+coinBalance")).coinBalance, 5);
      assert.equal(await CoinEntry.countDocuments({ post: posts[0].id, reason: "post_reward_revoked" }), 0);

      const target = posts[3];
      const voters = await User.insertMany(Array.from({ length: 4 }, (_, index) => ({
        name: "Voter", email: `threshold-${index}@example.test`, password: "seeded", isVerified: true,
      })));
      for (const voter of voters.slice(0, 3)) assert.equal(await report(target, voter), 201);
      assert.equal((await Post.findById(target.id)).moderationHidden, false);
      assert.equal(await report(target, voters[3]), 201);
      assert.equal((await Post.findById(target.id)).moderationHidden, false);
      const { default: PostReport } = await import("../models/PostReport.js");
      assert.equal(await PostReport.countDocuments({ post: target.id, status: "pending" }), 4);
      const { getPostReportQueue } = await import("../controllers/postReport.js");
      const queue = Object.assign(response(), { set() {} });
      await getPostReportQueue({ validated: { query: { status: "pending", page: 1, size: 10 } } }, queue);
      assert.equal(queue.body.groups.filter((group) => String(group._id) === target.id).length, 1);
      assert.equal(queue.body.groups[0].reports.length, 4);
      await reviewPostReport({ user: { id: admin.id }, validated: {
        params: { reportId: `${target.id}:${voters[0].id}` },
        body: { decision: "dismissed", explanation: "Đã xem xét nhóm.", abusiveIds: [`${target.id}:${voters[1].id}`] },
      } }, response());
      assert.equal(await PostReport.countDocuments({ post: target.id, status: "dismissed" }), 3);
      assert.equal(await PostReport.countDocuments({ post: target.id, status: "abusive" }), 1);
      assert.equal(await PostReport.countDocuments({ post: target.id, status: "pending" }), 0);
      const request = (id, user, body) => ({ user: { id: user.id }, validated: { params: { id }, body } });
      await openModerationCase(request(target.id, admin, { action: "hide", explanation: "Đã kiểm tra." }), response());
      await submitPostAppeal(request(target.id, author, { explanation: "Đề nghị xem lại." }), response());
      await decidePostAppeal(request(target.id, reviewer, { decision: "remove", explanation: "Giữ ẩn." }), response());
      assert.equal((await Post.findById(target.id)).moderationHidden, true);
      assert.equal((await User.findById(author.id).select("+coinBalance")).coinBalance, 5);

      const removal = await Post.create({ title: "Removal fixture", updatedBy: author.id });
      await openModerationCase(request(removal.id, admin, { action: "remove", explanation: "Đề nghị xóa." }), response());
      const { default: ModerationCase } = await import("../models/ModerationCase.js");
      const incident = await ModerationCase.findOne({ post: removal.id });
      assert.ok(Math.abs(+incident.appealDeadline - Date.now() - 14 * 86400000) < 5000);
      await ModerationCase.updateOne({ _id: incident.id }, { $set: { appealDeadline: new Date(0) } });
      await assert.rejects(submitPostAppeal(request(removal.id, author, { explanation: "Đã muộn." }), response()), { status: 409 });
      const remove = (actor) => decidePostAppeal(request(removal.id, actor, { decision: "remove", explanation: "Xác nhận." }), response());
      await assert.rejects(remove(admin), { status: 403 });
      assert.ok(await Post.exists({ _id: removal.id }));
      await remove(reviewer);
      assert.equal(await Post.exists({ _id: removal.id }), null);
      assert.equal((await User.findById(author.id).select("+coinBalance")).coinBalance, 0);
    });
    await t.test("confirmed violations apply the four account sanction levels", async () => {
      const { recordConfirmedViolation, accountRestriction, restrictionFields } = await import("../utils/communityModeration.js");
      const author = await User.create({ name: "Sanction fixture", email: "sanction@example.test", password: "seeded" });
      const confirm = () => User.db.transaction((session) => recordConfirmedViolation(author.id, session));
      const read = () => User.findById(author.id).select(restrictionFields);
      assert.match(await confirm(), /cảnh báo/);
      assert.equal((await read()).postingRestrictedUntil, undefined);
      await confirm();
      assert.ok((await read()).postingRestrictedUntil > new Date());
      await confirm();
      assert.equal(accountRestriction(await read()), null);
      for (let count = 4; count <= 7; count++) await confirm();
      assert.match(accountRestriction(await read()), /khóa tạm thời/);
      await confirm();
      assert.match(accountRestriction(await read()), /khóa vĩnh viễn/);
    });
    await t.test("concurrent duplicate publications receive one coin reward", async () => {
      const { default: CoinEntry } = await import("../models/CoinEntry.js");
      const author = await User.create({
        name: "Coin Test", email: "coin@example.test", password: "seeded", isVerified: true,
      });
      const oldFlag = process.env.POST_COIN_REWARDS;
      process.env.POST_COIN_REWARDS = "true";
      try {
        const publish = async (desc) => {
          const res = response();
          await addPost({
            user: { id: author.id }, validated: { body: { title: "Coin test", desc } },
          }, res, fail);
          assert.equal(res.statusCode, 201);
        };
        const content = "Nội dung bài viết để kiểm tra điều kiện nhận thưởng. ".repeat(10);
        await publish("Quá ngắn");
        await Promise.all([publish(content), publish(`<p>${content}</p>`)]);
        assert.equal(await CoinEntry.countDocuments({ user: author.id, amount: 5 }), 1);
        assert.equal((await User.findById(author.id).select("+coinBalance")).coinBalance, 5);
      } finally {
        if (oldFlag === undefined) delete process.env.POST_COIN_REWARDS;
        else process.env.POST_COIN_REWARDS = oldFlag;
      }
    });
    const user = await User.create({ name: "Test", email: "test@example.test", password: "seeded", isVerified: true });
    const identity = { id: String(user._id), role: 2 };
    const results = await Promise.all(Array.from({ length: 8 }, async () => {
      const res = response();
      await addPost({ user: identity, validated: { body: { title: "Test" } } }, res, fail);
      return res.statusCode;
    }));
    assert.equal(results.filter((code) => code === 201).length, 4);
    assert.equal(results.filter((code) => code === 429).length, 4);
    await Post.deleteOne({ updatedBy: user._id });
    const quotaRes = response();
    await addPost({ user: identity, validated: { body: { title: "Test" } } }, quotaRes, fail);
    assert.equal(quotaRes.statusCode, 429);

    const aiRequest = { user: identity, validated: { body: { topic: "Kiểm thử" } } };
    const locked = response();
    await createContentByAI(aiRequest, locked);
    assert.equal(locked.statusCode, 403);
    const eligibility = async () => {
      const res = response();
      await getAiAccess(aiRequest, res);
      return res.body.data;
    };
    assert.deepEqual(await eligibility(), { verified: true, balance: 0, cost: 250, eligible: false });
    await User.updateOne({ _id: user._id }, { isVerified: false, coinBalance: 500 });
    const unverified = response();
    await createContentByAI(aiRequest, unverified);
    assert.equal(unverified.statusCode, 403);
    assert.deepEqual(await eligibility(), { verified: false, balance: 500, cost: 250, eligible: false });
    assert.equal(await User.exists({ _id: user._id, aiQuota: { $exists: true } }), null);
    await User.updateOne({ _id: user._id }, { isVerified: true });
    assert.deepEqual(await eligibility(), { verified: true, balance: 500, cost: 250, eligible: true });
    for (let i = 0; i < 4; i++) assert.ok(await reserveDailySlot(user._id, "aiQuota", 4));
    const limited = response();
    await createContentByAI(aiRequest, limited);
    assert.equal(limited.statusCode, 429);
    assert.equal((await eligibility()).balance, 500);
    await User.updateOne({ _id: user._id }, { isVerified: false });
    const revokedAiAccess = response();
    await createContentByAI(aiRequest, revokedAiAccess);
    assert.equal(revokedAiAccess.statusCode, 403);
    assert.deepEqual(await eligibility(), { verified: false, balance: 500, cost: 250, eligible: false });
    await User.updateOne({ _id: user._id }, { isVerified: true });

    await t.test("AI charges a successful turn and refunds failed and empty turns", async () => {
      const { default: CoinEntry } = await import("../models/CoinEntry.js");
      await User.updateOne({ _id: user._id }, { $unset: { aiQuota: 1 } });
      const success = aiContentHandler(async () => "<p>Draft</p>");
      const upstreamFailure = aiContentHandler(async () => {
        throw Object.assign(new Error("Service unavailable"), { status: 503 });
      });
      const empty = aiContentHandler(async () => "<p>&nbsp;</p>");
      await success(aiRequest, response());
      assert.equal((await eligibility()).balance, 250);
      const unavailable = response();
      const noContent = response();
      await upstreamFailure(aiRequest, unavailable);
      await empty(aiRequest, noContent);
      assert.equal(unavailable.statusCode, 503);
      assert.equal(noContent.statusCode, 502);
      assert.equal((await User.findById(user.id)).aiQuota.count, 1);
      assert.equal((await eligibility()).balance, 250);
      assert.equal(await CoinEntry.countDocuments({ user: user.id, reason: "ai_refund", amount: 250 }), 2);

      let finish;
      let begun;
      const started = new Promise(resolve => { begun = resolve; });
      const delayedSuccess = aiContentHandler(() => new Promise(resolve => { finish = resolve; begun(); }));
      const running = delayedSuccess(aiRequest, response());
      await Promise.race([started, running]);
      try {
        assert.equal(typeof finish, "function");
        const concurrent = response();
        await success(aiRequest, concurrent);
        assert.equal(concurrent.statusCode, 409);
      } finally {
        finish?.("<p>Draft</p>");
        await running;
      }
      assert.equal((await eligibility()).balance, 0);
      assert.equal((await User.findById(user.id)).aiQuota.count, 2);

      const { reserveAiCoins, recoverExpiredAiCoins, settleAiCoins } = await import("../utils/aiCoins.js");
      await User.updateOne({ _id: user.id }, { $set: { coinBalance: 250 } });
      const interrupted = await reserveAiCoins(user.id);
      await recoverExpiredAiCoins();
      assert.equal((await eligibility()).balance, 0);
      const future = new Date(Date.now() + 180_000);
      await Promise.all([recoverExpiredAiCoins(future), recoverExpiredAiCoins(future)]);
      assert.equal(await settleAiCoins(user.id, interrupted, false), false);
      assert.equal((await eligibility()).balance, 250);
      assert.equal((await User.findById(user.id)).aiQuota.count, 2);
      assert.equal(await CoinEntry.countDocuments({ _id: `ai_refund:${interrupted.id}` }), 1);
    });

    const file = await File.create({
      createdBy: new mongoose.Types.ObjectId(), imageId: "test", url: "https://example.test/image",
    });
    await assert.rejects(
      deleteFile({ user: identity, validated: { body: { fileId: file.id } } }, response(), fail),
      { status: 403 },
    );
    assert.ok(await File.exists({ _id: file._id }));

    const code = "012345";
    const hash = createHmac("sha256", process.env.JWT_REFRESH_TOKEN)
      .update(JSON.stringify([user.email, "resetChallenge", code])).digest("hex");
    await User.updateOne({ _id: user._id }, {
      $set: { resetChallenge: { hash, sentAt: new Date(), expiresAt: new Date(Date.now() + 60_000), attempts: 0 } },
    });
    const token = generateAccessToken({ id: user.id, version: 0 });
    const resetRequest = { validated: { body: { email: user.email, code, newPassword: "New-password-123" } } };
    const resetResults = await Promise.all([response(), response()].map(async (res) => {
      await resetPassword(resetRequest, res, fail);
      return res.statusCode;
    }));
    assert.deepEqual(resetResults.sort(), [200, 400]);
    const revoked = response();
    await isAuth({ headers: { authorization: "Bearer " + token } }, revoked, () => assert.fail("Old token worked"));
    assert.equal(revoked.statusCode, 401);

    let attempts = 0;
    t.mock.method(nodemailer, "createTransport", () => ({
      async sendMail() {
        attempts++;
        throw Object.assign(new Error("SMTP test rejection"), { code: "EAUTH", responseCode: 535 });
      },
    }));
    const issueRequest = { validated: { body: { email: user.email } } };
    for (let i = 0; i < 2; i++) {
      const reply = response();
      await forgotPassword(issueRequest, reply, fail);
      assert.equal(reply.statusCode, 200);
      for (let wait = 0; wait < 40; wait++) {
        if (!await User.exists({ _id: user._id, resetChallenge: { $exists: true } })) break;
        await delay(25);
      }
      assert.equal(await User.exists({ _id: user._id, resetChallenge: { $exists: true } }), null);
    }
    assert.equal(attempts, 2, "SMTP rejection should allow a fresh request");

    await t.test("HTTP validation, upload limits, session errors and readiness", async (httpTest) => {
      const { createApp } = await import("../app.js");
      const { default: Category } = await import("../models/Category.js");
      const origin = "https://blog.example.test";
      const server = createApp({ origins: [origin] }).listen(0, "127.0.0.1");
      await once(server, "listening");
      const base = "http://127.0.0.1:" + server.address().port;
      const account = await User.findById(user._id).select("+sessionVersion");
      const headers = { Authorization: "Bearer " + generateAccessToken({ id: user.id, version: account.sessionVersion }) };
      const now = new Date();
      const category = await Category.create({ title: "Literal [test]", desc: "Catalog", updatedBy: user.id });
      const seeded = await Post.insertMany([
        { title: "Literal [test] first", category: category.id, updatedBy: user.id, updatedAt: now },
        { title: "Literal [test] second", category: category.id, updatedBy: user.id, updatedAt: now },
        { title: "Literal test other", category: category.id, updatedBy: user.id, updatedAt: now },
      ]);
      try {
        const health = await fetch(base + "/healthz", { headers: { Origin: origin } });
        assert.equal(health.status, 200);
        assert.equal(health.headers.get("access-control-allow-origin"), origin);
        const disallowed = await fetch(base + "/healthz", { headers: { Origin: "https://other.example.test" } });
        assert.equal(disallowed.headers.get("access-control-allow-origin"), null);

        await httpTest.test("following notices are private and marking read is repeatable", async () => {
          const path = base + "/api/v1/notifications";
          assert.equal((await fetch(path)).status, 401);
          const follower = await User.create({ name: "Reader", email: "reader@example.test", password: "seeded" });
          const followerHeaders = { Authorization: "Bearer " + generateAccessToken({ id: follower.id, version: 0 }) };
          const followPath = base + "/api/v1/people/" + user.id + "/follow";
          for (let i = 0; i < 2; i++) {
            assert.equal((await fetch(followPath, { method: "PUT", headers: followerHeaders })).status, 200);
          }
          const ownerResponse = await fetch(path, { headers });
          assert.equal(ownerResponse.status, 200);
          const { items, unread } = await ownerResponse.json();
          assert.equal(unread, 1);
          assert.equal(items.length, 1);
          assert.equal(items[0].type, "follow");
          const readPath = path + "/" + encodeURIComponent(items[0]._id) + "/read";
          assert.equal((await fetch(readPath, { method: "PATCH", headers: followerHeaders })).status, 404);
          const mark = () => fetch(readPath, { method: "PATCH", headers });
          const first = await mark();
          assert.equal(first.status, 200);
          const { readAt } = await first.json();
          assert.ok(readAt);
          assert.equal((await (await mark()).json()).readAt, readAt);
          assert.equal((await (await fetch(path, { headers })).json()).unread, 0);
        });

        for (const query of ["size=51", "page=0", "page=1&page=2", "category=bad-id", "q=" + "a".repeat(101)]) {
          assert.equal((await fetch(base + "/api/v1/post?" + query, { headers })).status, 400);
        }
        const path = base + "/api/v1/post/my-posts?q=%5Btest%5D&size=1&category=" + category.id;
        const first = (await (await fetch(path, { headers })).json()).data;
        const second = (await (await fetch(path + "&page=2", { headers })).json()).data;
        assert.equal(first.totalDocs, 2);
        assert.equal(first.totalPages, 2);
        assert.equal(first.posts[0]._id, seeded[1].id);
        assert.equal(second.posts[0]._id, seeded[0].id);
        assert.equal("desc" in first.posts[0], false);
        const categories = (await (await fetch(base + "/api/v1/category?q=%5B", { headers })).json()).data;
        assert.equal(categories.totalDocs, 1);

        await httpTest.test("category writes require admin and reads omit private editor fields", async () => {
          const admin = await User.create({
            name: "Category admin", email: "category-admin@example.test", password: "seeded", role: 1,
          });
          const adminHeaders = { Authorization: "Bearer " + generateAccessToken({ id: admin.id, version: 0 }) };
          const categoriesUrl = base + "/api/v1/category";
          const request = (method, url, identity, body) => fetch(url, {
            method,
            headers: { ...identity, ...(body && { "Content-Type": "application/json" }) },
            body: body && JSON.stringify(body),
          });

          for (const [method, url] of [
            ["POST", categoriesUrl],
            ["PUT", categoriesUrl + "/" + category.id],
            ["DELETE", categoriesUrl + "/" + category.id],
          ]) {
            assert.equal((await request(method, url)).status, 401);
            assert.equal((await request(method, url, headers)).status, 403);
          }

          const created = await request("POST", categoriesUrl, adminHeaders, { title: "Admin only", desc: "" });
          assert.equal(created.status, 201);
          const { newCategory } = (await created.json()).data;
          const detailUrl = categoriesUrl + "/" + newCategory._id;
          const detail = await request("GET", detailUrl, headers);
          assert.equal(detail.status, 200);
          assert.deepEqual((await detail.json()).data.category.updatedBy, { _id: admin.id, name: admin.name });

          const updated = await request("PUT", detailUrl, adminHeaders, { title: "Admin edited", desc: "" });
          assert.equal(updated.status, 200);
          assert.equal((await updated.json()).data.updatedCategory.title, "Admin edited");
          assert.equal((await request("DELETE", detailUrl, adminHeaders)).status, 200);
          assert.equal((await request("GET", detailUrl, headers)).status, 404);
        });

        const missing = await fetch(base + "/api/v1/post/" + new mongoose.Types.ObjectId(), { headers });
        assert.equal(missing.status, 404);
        const wrongId = await fetch(base + "/api/v1/post/invalid", { headers });
        assert.equal(wrongId.status, 400);

        const upload = (blob, filename) => {
          const form = new FormData();
          form.append("image", blob, filename);
          return fetch(base + "/api/v1/file/upload", { method: "POST", headers, body: form });
        };
        const fakePng = await upload(new Blob(["plain text"], { type: "image/png" }), "wrong.png");
        assert.equal(fakePng.status, 415);
        const oversized = await upload(new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: "image/png" }), "large.png");
        assert.equal(oversized.status, 413);

        const payload = { id: user.id, version: account.sessionVersion };
        const refreshHeaders = { Cookie: "refreshToken=" + generateRefreshToken(payload) };
        const lookup = httpTest.mock.method(User, "findById", () => ({
          async select() { throw new Error("MongoDB temporarily unavailable"); },
        }));
        try {
          const stopped = await fetch(base + "/api/v1/post", { headers });
          assert.equal(stopped.status, 503);
          const refreshDown = await fetch(base + "/api/v1/auth/refresh", { method: "POST", headers: refreshHeaders });
          assert.equal(refreshDown.status, 503);
          assert.equal(refreshDown.headers.get("set-cookie"), null);
          const invalid = await fetch(base + "/api/v1/post", { headers: { Authorization: "Bearer invalid" } });
          assert.equal(invalid.status, 401);
        } finally {
          lookup.mock.restore();
        }
        const recovered = await fetch(base + "/api/v1/auth/refresh", { method: "POST", headers: refreshHeaders });
        assert.equal(recovered.status, 200);

        await User.updateOne({ _id: user._id }, { $set: { role: 1 } });
        const deleteUsedCategory = await fetch(base + "/api/v1/category/" + category.id, { method: "DELETE", headers });
        assert.equal(deleteUsedCategory.status, 409);
        assert.ok(await Category.exists({ _id: category.id }));

        const profileChange = await fetch(base + "/api/v1/auth/update-profile", {
          method: "PUT",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ name: "Updated test", email: "updated@example.test" }),
        });
        assert.equal(profileChange.status, 403);
        await User.updateOne({ _id: user._id }, { $set: { isVerified: false } });
        const unverifiedChange = await fetch(base + "/api/v1/auth/update-profile", {
          method: "PUT",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify({ name: "Updated test", email: "updated@example.test", bio: "Giới thiệu" }),
        });
        assert.equal(unverifiedChange.status, 200);
        const profile = (await unverifiedChange.json()).data.user;
        assert.equal(profile.email, "updated@example.test");
        assert.equal(profile.isVerified, false);
        assert.equal("sessionVersion" in profile, false);
        assert.equal((await fetch(base + "/api/v1/post", { headers })).status, 401);
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    });
    await t.test("concurrent post saves and resource deletions leave valid references", async (race) => {
      const { updatePost } = await import("../controllers/post.js");
      const { deleteCategory } = await import("../controllers/category.js");
      const { default: Category } = await import("../models/Category.js");
      const { default: cloudinary } = await import("../config/cloudinary.js");
      const actor = await User.create({ name: "Race test", email: "race@example.test", password: "seeded" });
      const actorIdentity = { id: actor.id, role: 1 };
      async function request(handler, body, params = {}) {
        const res = response();
        await handler({ user: actorIdentity, validated: { body, params } }, res, (error) => {
          if (!error.status) throw error;
          res.status(error.status).json({ message: error.message });
        });
        return res;
      }
      const makeImage = () => File.create({
        imageId: randomUUID(), createdBy: actor.id, url: "https://example.test/test.png",
      });

      race.mock.method(cloudinary.uploader, "destroy", async () => ({ result: "ok" }));
      for (const resource of ["file", "category"]) {
        for (const mode of ["create", "update"]) {
          const target = resource === "file" ? await makeImage() :
            await Category.create({ title: randomUUID(), desc: "Fixture", updatedBy: actor.id });
          const existing = mode === "update" ? await Post.create({ title: "Before", updatedBy: actor.id }) : null;
          const body = { title: "Race " + mode, [resource]: target.id };
          const save = mode === "create" ? request(addPost, body) : request(updatePost, body, { id: existing.id });
          const remove = resource === "file" ? request(deleteFile, { fileId: target.id }) :
            request(deleteCategory, {}, { id: target.id });
          const [saved, deleted] = await Promise.all([save, remove]);
          const available = await (resource === "file" ? File : Category).exists({ _id: target.id });
          const linked = await Post.exists({ [resource]: target.id });
          if (saved.statusCode < 300) {
            assert.equal(deleted.statusCode, 409);
            assert.ok(available && linked);
          } else {
            assert.equal(saved.statusCode, 400);
            assert.equal(deleted.statusCode, 200);
            assert.equal(available, null);
            assert.equal(linked, null);
          }
        }
      }

      const heldImage = await makeImage();
      const heldCategory = await Category.create({ title: randomUUID(), desc: "Held fixture", updatedBy: actor.id });
      const savingStarted = Promise.withResolvers();
      const allowSave = Promise.withResolvers();
      const fileDeleteStarted = Promise.withResolvers();
      const categoryDeleteStarted = Promise.withResolvers();
      const savePost = Post.prototype.save;
      const findFile = File.findById;
      const removeCategory = Category.findByIdAndDelete;
      const hold = race.mock.method(Post.prototype, "save", async function (...args) {
        if (this.title === "Held post" && args[0]?.session) {
          savingStarted.resolve();
          await allowSave.promise;
        }
        return savePost.apply(this, args);
      });
      const trackFile = race.mock.method(File, "findById", function (...args) {
        if (args[0] === heldImage.id) fileDeleteStarted.resolve();
        return findFile.apply(this, args);
      });
      const trackCategory = race.mock.method(Category, "findByIdAndDelete", function (...args) {
        if (args[0] === heldCategory.id) categoryDeleteStarted.resolve();
        return removeCategory.apply(this, args);
      });
      const saving = request(addPost, { title: "Held post", file: heldImage.id, category: heldCategory.id });
      const competingDeletes = [];
      try {
        await Promise.race([savingStarted.promise, saving.then(() => assert.fail("Post did not acquire its resource writes"))]);
        competingDeletes.push(
          request(deleteFile, { fileId: heldImage.id }),
          request(deleteCategory, {}, { id: heldCategory.id }),
        );
        await Promise.race([
          Promise.all([fileDeleteStarted.promise, categoryDeleteStarted.promise]),
          Promise.race(competingDeletes).then(() => assert.fail("A deletion finished before both started")),
        ]);
        allowSave.resolve();
        assert.equal((await saving).statusCode, 201);
        assert.deepEqual((await Promise.all(competingDeletes)).map((res) => res.statusCode), [409, 409]);
      } finally {
        allowSave.resolve();
        await Promise.allSettled([saving, ...competingDeletes]);
        for (const tracked of [hold, trackFile, trackCategory]) tracked.mock.restore();
      }

      const target = await makeImage();
      const removalStarted = Promise.withResolvers();
      const finishRemoval = Promise.withResolvers();
      cloudinary.uploader.destroy.mock.mockImplementation(async () => {
        removalStarted.resolve();
        return finishRemoval.promise;
      });
      const removing = request(deleteFile, { fileId: target.id });
      // Fail quickly if Cloudinary is never called, without leaving a blocked deletion.
      try {
        await Promise.race([
          removalStarted.promise,
          removing.then(() => assert.fail("Did not reach Cloudinary")),
        ]);
        const saved = await request(addPost, { title: "Cannot link deleting image", file: target.id });
        assert.equal(saved.statusCode, 400);
        finishRemoval.resolve({ result: "upstream failure" });
        assert.equal((await removing).statusCode, 502);
      } finally {
        finishRemoval.resolve({ result: "ok" });
        await removing;
      }
      assert.equal((await File.findById(target.id).select("+deletionPending")).deletionPending, true);
      assert.equal(await Post.exists({ file: target.id }), null);
      cloudinary.uploader.destroy.mock.mockImplementation(async () => ({ result: "not found" }));
      assert.equal((await request(deleteFile, { fileId: target.id })).statusCode, 200);
      assert.equal(await File.exists({ _id: target.id }), null);
    });
  } finally {
    try {
      await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  }
});
