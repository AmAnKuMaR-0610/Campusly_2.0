const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");

// Exercise the compiled API with a disposable, seeded local database.
test("Campusly presentation workflows", async (t) => {
  const db = new URL(process.env.DATABASE_URL || "about:blank");
  assert.ok(["localhost", "127.0.0.1"].includes(db.hostname) &&
    ["/campusly_demo", "/campusly_test"].includes(db.pathname) && !db.search &&
    process.env.CAMPUSLY_TEST === "yes", "Use a disposable local demo database and set CAMPUSLY_TEST=yes");
  Object.assign(process.env, {
    PORT: "0", JWT_SECRET: require("node:crypto").randomUUID(),
    SUPABASE_URL: "", SUPABASE_SERVICE_ROLE_KEY: "",
  });
  const { server } = require("../dist/src/index.js");
  const { prisma } = require("../dist/src/config/db.js");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  });

  async function request(path, session, method = "GET", body, status = 200) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method, headers: {
        ...(session && { Authorization: "Bearer " + session.token }),
        ...(body && { "Content-Type": "application/json" }),
      }, body: JSON.stringify(body),
    });
    const result = response.status === 204 ? {} : await response.json();
    assert.equal(response.status, status, `${method} ${path}: ${result.message || response.status}`);
    return result;
  }
  const login = (email, password) => request("/auth/login", null, "POST",
    { email: email + "@bmsce.ac.in", password });
  const student = await login("rahul.cs22", "bmsce123");
  const peer = await login("ananya.is22", "bmsce123");
  const coord = await login("coord.ieee", "coord123");
  const faculty = await login("proctor.cse", "proctor123");
  const clubId = coord.user.coordinatorClubId;
  const time = (hours) => new Date(Date.now() + hours * 3600000).toISOString();

  await t.test("pending proof does not count toward clearance", async () => {
    const profile = (await request("/auth/me", student)).user;
    const portfolio = await request("/portfolio", student);
    assert.ok(portfolio.pendingPoints > 0);
    assert.equal(profile.points, portfolio.verifiedPoints);
    assert.equal(portfolio.pointsToGo, Math.max(0, profile.requiredPoints - profile.points));
    assert.equal((await request("/calendar", student)).kpi.allVerified, false);
  });

  await t.test("only proctors can retrieve a student's entire document history", async () => {
    const path = "/proctor/students/" + student.user.id + "/documents";
    await request(path, null, "GET", undefined, 401);
    for (const session of [student, peer, coord]) await request(path, session, "GET", undefined, 403);
    await request("/proctor/students/" + faculty.user.id + "/documents", faculty, "GET", undefined, 404);
    const rejected = await prisma.activity.create({
      data: {
        userId: student.user.id, title: "Incomplete evidence", category: "Technical",
        points: 5, date: new Date(), status: "rejected", rejectionReason: "Name missing",
        proofUrl: "sample://technical", proofMime: "image/svg+xml",
      },
    });
    const { documents } = await request(path, faculty);
    assert.equal(documents.find(d => d.id === rejected.id).rejectionReason, "Name missing");
    const { certificates } = await request("/portfolio", student);
    assert.deepEqual(documents.map(d => d.id).sort(), certificates.map(d => d.id).sort());
    assert.deepEqual(new Set(documents.map(d => d.status)), new Set(["pending", "verified", "rejected"]));
    assert.ok(documents.every(d => d.hasProof && !("proofUrl" in d)));
  });

  await t.test("only the author can close a team listing", async () => {
    const { squad } = await request("/squads", student, "POST", {
      eventName: "Campus Design Jam", category: "design", title: "Looking for an illustrator",
      contact: student.user.email,
    }, 201);
    const path = "/squads/" + squad.id + "/close";
    const list = () => request("/squads?category=design&limit=1", peer);
    const before = await list();
    assert.equal(before.squads[0].id, squad.id);
    await request(path, peer, "PATCH", {}, 404);
    await request(path, student, "PATCH", {}, 204);
    assert.equal((await list()).total, before.total - 1);
    await request("/squads?category=invalid", student, "GET", undefined, 400);
  });

  await t.test("concurrent stall applications have unique numbers and await approval", async () => {
    const apply = (name) => request("/stalls", student, "POST", {
      name, description: "Student artwork", category: "other", zone: "Near PJ Block",
      exactSpot: "Courtyard", priceRange: "Free",
    }, 201);
    const [{ stall: first }, { stall: second }] = await Promise.all([apply("Ink"), apply("Paper")]);
    assert.ok(first.stallNumber && second.stallNumber);
    assert.notEqual(first.stallNumber, second.stallNumber);
    const path = "/stalls/" + first.id;
    await request(path, null, "GET", undefined, 404);
    await request("/proctor" + path + "/decision", faculty, "PATCH", { decision: "APPROVED" });
    assert.equal((await request(path, null)).stall.id, first.id);
    await request("/proctor/stalls/" + second.id + "/decision", faculty, "PATCH", {
      decision: "REJECTED", reason: "Location already taken",
    });
    const mine = (await request("/stalls/mine", student)).stalls;
    assert.equal(mine.find((s) => s.id === second.id).rejectionReason, "Location already taken");
  });

  await t.test("revocation takes effect for an existing session", async () => {
    const path = "/proctor/coordinators/" + coord.user.id;
    await request(path, faculty, "PATCH", { role: "STUDENT" });
    try {
      await request("/events/mine", coord, "GET", undefined, 403);
    } finally {
      await request(path, faculty, "PATCH", { role: "COORDINATOR", clubId });
    }
    await request("/events/mine", coord);
  });

  await t.test("approval, last seat, reminder, cancellation and attendance", async () => {
    const title = "Review " + Date.now();
    const { event } = await request("/events", coord, "POST", {
      title, clubId, category: "technical", shortDesc: title, fullDesc: title,
      venue: "Campus", startTime: time(960), endTime: time(962),
      points: 5, totalSeats: 1, eligibility: "All", submit: true,
    }, 201);
    const path = "/events/" + event.id;
    const decision = "/proctor" + path + "/decision";
    await request(decision, faculty, "PATCH", { decision: "APPROVED", approvedPoints: 7 });
    await request(decision, faculty, "PATCH", { decision: "APPROVED" }, 404);
    await request(path + "/register", student, "POST", { force: true }, 201);
    await request(path + "/register", peer, "POST", {}, 409);
    assert.equal((await request("/events?hasSeats=true&q=" + encodeURIComponent(title), peer)).total, 0);
    const reminder = "/calendar/" + event.id + "/reminder";
    await request(reminder, student, "POST");
    await request(path + "/register", student, "DELETE");
    assert.ok(!(await request("/calendar", student)).events.some((e) => e.id === event.id));
    assert.ok(!(await request("/reminders", student)).reminders.some((r) => r.title === title));
    await request(path + "/register", peer, "POST", { force: true }, 201);
    const roster = (await request(path + "/registrations", coord)).registrations;
    const attendance = { attendeeIds: [roster[0].id] };
    await request(path + "/complete", coord, "POST", attendance, 409);
    await request(path, faculty, "PUT", { startTime: time(-5), endTime: time(-2) });
    await request(path + "/complete", coord, "POST", { attendeeIds: ["missing"] }, 400);
    const before = (await request("/portfolio", peer)).verifiedPoints;
    await request(path + "/complete", coord, "POST", attendance);
    const after = await request("/portfolio", peer);
    assert.equal(after.verifiedPoints, before + 7);
    const issued = after.certificates.find(d => d.title === title);
    assert.ok(issued.certificateId && issued.submittedAt);
    assert.equal(issued.status, "verified");
    assert.equal(issued.proofMime, "application/pdf");
    assert.equal((await request("/portfolio", student)).certificates.some(d => d.title === title), false);
    assert.ok((await request("/reminders", peer)).reminders.some(r => r.title.includes(title)));
    const proof = "/activities/" + issued.id + "/proof";
    await request(proof, coord, "GET", undefined, 403);
    await request(proof + "?raw=1", student, "GET", undefined, 403);
    for (const session of [peer, faculty]) {
      const file = await fetch(`http://127.0.0.1:${server.address().port}${issued.fileUrl}`, {
        headers: { Authorization: "Bearer " + session.token },
      });
      assert.equal(file.status, 200);
      assert.match(file.headers.get("content-type"), /application\/pdf/);
      assert.equal(Buffer.from(await file.arrayBuffer()).subarray(0, 5).toString(), "%PDF-");
    }
    const docs = (await request("/proctor/students/" + peer.user.id + "/documents", faculty)).documents;
    assert.equal(docs.filter(d => d.certificateId === issued.id).length, 1);
    await request(path + "/complete", coord, "POST", attendance, 409);
    assert.ok(!(await request("/calendar", peer)).timeline.some((e) => e.id === event.id));
  });
});
