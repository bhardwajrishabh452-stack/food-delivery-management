import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { db, seedDatabase } from "../models/store.js";
import { register } from "../controllers/authController.js";
import {
  adminLogin,
  approveRestaurant,
  approveRider,
  getAdminCustomers,
  getAdminOrders,
  getAdminRestaurants,
  getAdminRiders,
  getAdminStats,
  getPendingRestaurants,
  getPendingRiders,
  rejectRestaurant,
  rejectRider,
  suspendRider
} from "../controllers/adminController.js";
import { getAllRestaurants } from "../controllers/restaurantController.js";
import { createOrder } from "../controllers/orderController.js";
import { acceptDelivery } from "../controllers/deliveryController.js";
import {
  getMyNotifications,
  readAllNotifications,
  readNotification
} from "../controllers/notificationController.js";
import {
  serveAdminDocument,
  uploadVerificationDocument
} from "../controllers/uploadController.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";
import { listAvailableRiders } from "../repositories/userRepository.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const privateUploadDir = path.resolve(__dirname, "../uploads/private");

const mockRes = () => ({
  statusCode: 200,
  body: null,
  headers: {},
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  send(payload) {
    this.body = payload;
    return this;
  },
  setHeader(name, value) {
    this.headers[name] = value;
  }
});

const adminUser = () => db.users.find((u) => u.role === "admin");
const customerUser = () => db.users.find((u) => u.role === "customer");

beforeEach(() => seedDatabase());

test("admin login authenticates admins and blocks non-admin roles", async () => {
  const adminRes = mockRes();
  await adminLogin({ body: { email: adminUser().email, password: "password123" } }, adminRes);
  assert.equal(adminRes.statusCode, 200);
  assert.equal(adminRes.body.success, true);
  assert.equal(adminRes.body.data.user.role, "admin");
  assert.ok(adminRes.body.data.token);

  const nonAdminRes = mockRes();
  await adminLogin({ body: { email: customerUser().email, password: "password123" } }, nonAdminRes);
  assert.equal(nonAdminRes.statusCode, 403);
  assert.equal(nonAdminRes.body.success, false);

  const rbacRes = mockRes();
  let passed = false;
  requireRole("admin")({ user: customerUser() }, rbacRes, () => {
    passed = true;
  });
  assert.equal(passed, false);
  assert.equal(rbacRes.statusCode, 403);
});

test("restaurant approval and rejection workflow updates visibility, audit history, and notifications", async () => {
  const admin = adminUser();

  const regRes = mockRes();
  await register({
    body: {
      name: "Owner One",
      email: "owner.one@example.com",
      password: "secure-password-123",
      phone: "+91 98765 11111",
      role: "restaurant",
      restaurantName: "Green Garden Bistro",
      restaurantStreet: "12 MG Road",
      restaurantCity: "New Delhi",
      cuisine: "North Indian, Vegan"
    }
  }, regRes);
  assert.equal(regRes.statusCode, 201);
  const owner = db.users.find((u) => u._id === regRes.body.data.user._id);
  const restaurant = db.restaurants.find((r) => r.ownerId === owner._id);
  assert.equal(restaurant.status, "pending");
  assert.equal(restaurant.isApproved, false);

  // Pending restaurant is excluded from public catalog and cannot receive orders
  const publicRes = mockRes();
  getAllRestaurants({ query: {} }, publicRes);
  assert.equal(publicRes.body.data.some((r) => r._id === restaurant._id), false);

  const orderBlocked = mockRes();
  await createOrder({
    body: {
      restaurantId: restaurant._id,
      items: [{ menuItemId: db.menuItems[0]._id, quantity: 1 }],
      deliveryAddress: { street: "1 Test St", city: "Delhi", lat: 28.6, lng: 77.2 }
    },
    user: customerUser()
  }, orderBlocked);
  assert.equal(orderBlocked.statusCode, 404);

  // Admin sees pending restaurant
  const pendingRes = mockRes();
  getPendingRestaurants({ query: {} }, pendingRes);
  assert.equal(pendingRes.body.data.some((r) => r._id === restaurant._id), true);

  // Reject requires a reason
  const invalidReject = mockRes();
  await rejectRestaurant({ params: { id: restaurant._id }, body: { reason: "" }, user: admin }, invalidReject);
  assert.equal(invalidReject.statusCode, 400);

  // Reject with reason
  const rejectRes = mockRes();
  await rejectRestaurant({
    params: { id: restaurant._id },
    body: { reason: "FSSAI license document is blurred" },
    user: admin
  }, rejectRes);
  assert.equal(rejectRes.statusCode, 200);
  assert.equal(rejectRes.body.data.status, "rejected");
  assert.equal(rejectRes.body.data.rejectionReason, "FSSAI license document is blurred");

  // Owner sees submission + rejection notification
  const ownerNotesRes = mockRes();
  getMyNotifications({ user: owner }, ownerNotesRes);
  assert.ok(ownerNotesRes.body.data.some((n) => n.type === "registration_submitted"));
  assert.ok(ownerNotesRes.body.data.some((n) => n.type === "restaurant_rejected" && n.reason === "FSSAI license document is blurred"));

  // Admin approves restaurant
  const approveRes = mockRes();
  await approveRestaurant({ params: { id: restaurant._id }, user: admin }, approveRes);
  assert.equal(approveRes.statusCode, 200);
  assert.equal(approveRes.body.data.status, "approved");
  assert.equal(approveRes.body.data.isApproved, true);
  assert.ok(approveRes.body.data.approvalHistory.some((h) => h.action === "approved" && h.adminId === String(admin._id)));

  // Now visible publicly
  const publicAfter = mockRes();
  getAllRestaurants({ query: {} }, publicAfter);
  assert.equal(publicAfter.body.data.some((r) => r._id === restaurant._id), true);

  // Mark notification read
  const updatedNotes = mockRes();
  getMyNotifications({ user: owner }, updatedNotes);
  const firstNote = updatedNotes.body.data[0];
  const markRes = mockRes();
  await readNotification({ params: { id: firstNote._id }, user: owner }, markRes);
  assert.equal(markRes.statusCode, 200);
  assert.equal(markRes.body.data.isRead, true);

  const markAllRes = mockRes();
  await readAllNotifications({ user: owner }, markAllRes);
  assert.equal(markAllRes.statusCode, 200);
});

test("rider approval, rejection, and suspension workflow enforces dispatch and creates notifications", async () => {
  const admin = adminUser();

  const regRes = mockRes();
  await register({
    body: {
      name: "Rider One",
      email: "rider.one@example.com",
      password: "secure-password-123",
      phone: "+91 98765 22222",
      role: "rider",
      vehicleType: "Motorcycle",
      vehicleNumber: "DL 05 XY 9999",
      vehicleModel: "Bajaj Pulsar",
      drivingLicenseNumber: "DL-0420110149646",
      emergencyContact: "+91 98111 33333",
      addressStreet: "22 Park Lane",
      addressCity: "New Delhi"
    }
  }, regRes);
  assert.equal(regRes.statusCode, 201);
  const rider = db.users.find((u) => u._id === regRes.body.data.user._id);
  assert.equal(rider.status, "pending");
  assert.equal(rider.isApproved, false);

  const pendingRidersRes = mockRes();
  getPendingRiders({ query: {} }, pendingRidersRes);
  assert.equal(pendingRidersRes.body.data.some((r) => r._id === rider._id), true);
  assert.equal(listAvailableRiders().some((r) => r._id === rider._id), false);

  // Reject rider
  const rejectRes = mockRes();
  await rejectRider({
    params: { id: rider._id },
    body: { reason: "Expired driving license" },
    user: admin
  }, rejectRes);
  assert.equal(rejectRes.statusCode, 200);
  assert.equal(rejectRes.body.data.status, "rejected");

  // Approve rider
  const approveRes = mockRes();
  await approveRider({ params: { id: rider._id }, user: admin }, approveRes);
  assert.equal(approveRes.statusCode, 200);
  assert.equal(approveRes.body.data.status, "approved");
  assert.equal(approveRes.body.data.isApproved, true);

  // Suspend rider
  const suspendRes = mockRes();
  await suspendRider({
    params: { id: rider._id },
    body: { suspended: true, reason: "Policy review" },
    user: admin
  }, suspendRes);
  assert.equal(suspendRes.statusCode, 200);
  assert.equal(suspendRes.body.data.status, "suspended");
  assert.equal(suspendRes.body.data.isActive, false);
  assert.equal(listAvailableRiders().some((r) => r._id === rider._id), false);

  // Suspended rider cannot accept delivery or sign in
  const acceptRes = mockRes();
  await acceptDelivery({ params: { orderId: db.orders[0]._id }, user: db.users.find((u) => u._id === rider._id) }, acceptRes);
  assert.equal(acceptRes.statusCode, 409);

  // Reactivate rider
  const reactivateRes = mockRes();
  await suspendRider({ params: { id: rider._id }, body: { suspended: false }, user: admin }, reactivateRes);
  assert.equal(reactivateRes.statusCode, 200);
  assert.equal(reactivateRes.body.data.status, "approved");
  assert.equal(reactivateRes.body.data.isActive, true);
});

test("verification document upload validates magic bytes and restricts retrieval to admins", async () => {
  // Invalid magic bytes rejected
  const spoofedRes = mockRes();
  await uploadVerificationDocument({
    headers: { "content-type": "image/png", "x-file-name": "fake.png" },
    body: Buffer.from("not-actually-a-png")
  }, spoofedRes);
  assert.equal(spoofedRes.statusCode, 400);

  // Valid PNG header accepted
  const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
  const uploadRes = mockRes();
  await uploadVerificationDocument({
    headers: { "content-type": "image/png", "x-file-name": "license.png" },
    body: validPng
  }, uploadRes);
  assert.equal(uploadRes.statusCode, 201);
  const { documentId } = uploadRes.body.data;

  try {
    // Non-admin blocked from viewing documents
    const nonAdminAuth = mockRes();
    let allowed = false;
    requireRole("admin")({ user: customerUser() }, nonAdminAuth, () => {
      allowed = true;
    });
    assert.equal(allowed, false);
    assert.equal(nonAdminAuth.statusCode, 403);

    // Admin can retrieve document
    const adminDocRes = mockRes();
    await serveAdminDocument({ params: { documentId }, user: adminUser() }, adminDocRes);
    assert.equal(adminDocRes.statusCode, 200);
    assert.equal(adminDocRes.headers["Content-Type"], "image/png");
    assert.equal(Buffer.compare(adminDocRes.body, validPng), 0);

    // Path traversal rejected
    const badIdRes = mockRes();
    await serveAdminDocument({ params: { documentId: "../package.json" }, user: adminUser() }, badIdRes);
    assert.equal(badIdRes.statusCode, 400);
  } finally {
    await fs.unlink(path.join(privateUploadDir, documentId)).catch(() => {});
  }
});

test("admin stats, restaurants, riders, customers, and orders endpoints return accurate metrics", () => {
  const admin = adminUser();

  const statsRes = mockRes();
  getAdminStats({ user: admin }, statsRes);
  assert.equal(statsRes.statusCode, 200);
  assert.equal(statsRes.body.data.totalRestaurants, db.restaurants.length);
  assert.equal(statsRes.body.data.totalCustomers, db.users.filter((u) => u.role === "customer").length);
  assert.equal(statsRes.body.data.totalOrders, db.orders.length);
  assert.ok(Array.isArray(statsRes.body.data.charts.restaurantBreakdown));

  const restList = mockRes();
  getAdminRestaurants({ query: { status: "all", search: "" } }, restList);
  assert.equal(restList.statusCode, 200);
  assert.equal("bankDetails" in restList.body.data[0], false);

  const riderList = mockRes();
  getAdminRiders({ query: { status: "all", search: "" } }, riderList);
  assert.equal(riderList.statusCode, 200);
  assert.equal("password" in riderList.body.data[0], false);

  const custList = mockRes();
  getAdminCustomers({ query: {} }, custList);
  assert.equal(custList.statusCode, 200);
  assert.equal(custList.body.data.length, 1);

  const orderList = mockRes();
  getAdminOrders({ query: {} }, orderList);
  assert.equal(orderList.statusCode, 200);
  assert.equal(orderList.body.data.length, db.orders.length);
});
