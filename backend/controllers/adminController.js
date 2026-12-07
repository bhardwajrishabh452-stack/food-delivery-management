import {
  findUserByEmail,
  findUserById,
  listUsers,
  updateUserById
} from "../repositories/userRepository.js";
import {
  findRestaurantById,
  findRestaurantByOwnerId,
  isRestaurantApproved,
  listRestaurants,
  updateRestaurantById
} from "../repositories/restaurantRepository.js";
import { listOrders } from "../repositories/orderRepository.js";
import { createNotification, listNotificationsByUser } from "../repositories/notificationRepository.js";
import { createId, runInMemoryTransaction } from "../repositories/unitOfWork.js";
import { generateToken, safeUser } from "../middleware/authMiddleware.js";
import { hashPassword, passwordNeedsRehash, verifyPassword } from "../security/passwords.js";
import { logSecurityEvent } from "../middleware/securityEvents.js";

const getRestaurantForOwner = (user) =>
  findRestaurantByOwnerId(user._id) ||
  (user.restaurantId ? findRestaurantById(user.restaurantId) : null);

const deriveRestaurantStatus = (restaurant, owner) => {
  if (restaurant?.status && ["pending", "approved", "rejected", "suspended"].includes(restaurant.status)) {
    return restaurant.status;
  }
  if (owner && owner.isActive === false) return "suspended";
  if (isRestaurantApproved(restaurant) && (!owner || owner.isApproved === true)) return "approved";
  return "pending";
};

const deriveRiderStatus = (user) => {
  if (user?.status && ["pending", "approved", "rejected", "suspended"].includes(user.status)) {
    if (user.isActive === false && user.status !== "suspended") return "suspended";
    return user.status;
  }
  if (user.isActive === false) return "suspended";
  return user.isApproved === true ? "approved" : "pending";
};

const toAdminAccount = (user) => {
  const account = {
    _id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || null,
    createdAt: user.createdAt || null,
    isActive: user.isActive !== false,
    isApproved: true,
    status: user.isActive === false ? "suspended" : "approved"
  };

  if (user.role === "restaurant") {
    const restaurant = getRestaurantForOwner(user);
    const derivedStatus = deriveRestaurantStatus(restaurant, user);
    account.restaurantId = restaurant ? String(restaurant._id) : null;
    account.restaurantName = restaurant?.name || null;
    account.restaurantAddress = restaurant?.address || null;
    account.restaurantIsOpen = restaurant ? Boolean(restaurant.isOpen) : false;
    account.cuisine = restaurant?.cuisine || [];
    account.rejectionReason = restaurant?.rejectionReason || user.rejectionReason || null;
    account.documents = restaurant?.documents || null;
    account.status = derivedStatus;
    account.isApproved = Boolean(
      restaurant &&
      isRestaurantApproved(restaurant) &&
      user.isApproved === true &&
      derivedStatus === "approved"
    );
  } else if (user.role === "rider") {
    const derivedStatus = deriveRiderStatus(user);
    account.vehicleDetails = user.vehicleDetails || null;
    account.drivingLicenseNumber = user.drivingLicenseNumber || null;
    account.emergencyContact = user.emergencyContact || null;
    account.address = user.address || null;
    account.documents = user.documents || null;
    account.rejectionReason = user.rejectionReason || null;
    account.isAvailable = user.isAvailable === true;
    account.status = derivedStatus;
    account.isApproved = user.isApproved === true && derivedStatus === "approved";
  }

  return account;
};

const toAdminRestaurant = (restaurant, usersById) => {
  const owner = restaurant.ownerId ? usersById.get(String(restaurant.ownerId)) : null;
  const status = deriveRestaurantStatus(restaurant, owner);
  const { bankDetails, ...safeRest } = restaurant;
  return {
    ...safeRest,
    _id: String(restaurant._id),
    ownerId: restaurant.ownerId ? String(restaurant.ownerId) : null,
    ownerName: owner?.name || "Platform Catalog",
    ownerEmail: owner?.email || null,
    ownerPhone: owner?.phone || null,
    ownerIsActive: owner ? owner.isActive !== false : true,
    status,
    isApproved: status === "approved",
    rejectionReason: restaurant.rejectionReason || owner?.rejectionReason || null,
    documents: restaurant.documents || null,
    approvalHistory: restaurant.approvalHistory || []
  };
};

const toAdminRider = (rider, orders) => {
  const status = deriveRiderStatus(rider);
  const riderOrders = orders.filter((order) => String(order.riderId) === String(rider._id));
  const deliveredTrips = riderOrders.filter((order) => order.status === "DELIVERED").length;
  return {
    _id: String(rider._id),
    name: rider.name,
    email: rider.email,
    phone: rider.phone || null,
    role: "rider",
    status,
    isApproved: status === "approved" && rider.isApproved === true,
    isActive: rider.isActive !== false,
    isAvailable: rider.isAvailable === true,
    rejectionReason: rider.rejectionReason || null,
    drivingLicenseNumber: rider.drivingLicenseNumber || null,
    emergencyContact: rider.emergencyContact || null,
    address: rider.address || null,
    vehicleDetails: rider.vehicleDetails || null,
    documents: rider.documents || null,
    approvalHistory: rider.approvalHistory || [],
    tripsCompleted: deliveredTrips,
    activeDeliveries: riderOrders.filter((order) =>
      ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"].includes(order.status)
    ).length,
    createdAt: rider.createdAt || null
  };
};

const sendControllerError = (res, error, context) => {
  const status = Number.isInteger(error.status) ? error.status : 500;
  if (status === 500) console.error(`[Admin] ${context} failed`, error);
  return res.status(status).json({
    success: false,
    message: status === 500 ? "Unable to complete administrator request" : error.message
  });
};

// @desc    Admin portal login
// @route   POST /api/admin/login
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      email.length > 254 ||
      !password ||
      password.length > 128
    ) {
      return res.status(400).json({ success: false, message: "Please provide a valid administrator email and password" });
    }

    const matchingUser = findUserByEmail(email.trim().toLowerCase());
    let user = matchingUser && (await verifyPassword(password, matchingUser.password))
      ? matchingUser
      : null;

    if (!user) {
      logSecurityEvent("admin_login_failed", req);
      return res.status(401).json({ success: false, message: "Invalid administrator email or password" });
    }

    if (user.role !== "admin") {
      logSecurityEvent("admin_login_forbidden_role", req);
      return res.status(403).json({ success: false, message: "Access denied. Administrator privileges are required." });
    }

    if (user.isActive === false) {
      logSecurityEvent("suspended_admin_login", req);
      return res.status(403).json({ success: false, message: "This administrator account is currently disabled" });
    }

    if (passwordNeedsRehash(user.password) && Buffer.byteLength(password, "utf8") <= 72) {
      const upgradedPassword = await hashPassword(password);
      const upgradedUser = await runInMemoryTransaction(
        ["users"],
        () => updateUserById(user._id, { password: upgradedPassword }),
        { _id: user._id, role: user.role }
      );
      if (upgradedUser) user = upgradedUser;
    }

    const token = generateToken(user);
    return res.json({
      success: true,
      data: {
        user: safeUser(user),
        token
      }
    });
  } catch (error) {
    return sendControllerError(res, error, "Administrator login");
  }
};

// @desc    Dashboard statistics & analytics
// @route   GET /api/admin/stats
export const getAdminStats = (req, res) => {
  try {
    const users = listUsers();
    const usersById = new Map(users.map((u) => [String(u._id), u]));
    const restaurants = listRestaurants().map((r) => toAdminRestaurant(r, usersById));
    const orders = listOrders();
    const riders = users.filter((u) => u.role === "rider").map((r) => toAdminRider(r, orders));
    const customers = users.filter((u) => u.role === "customer");
    const adminNotifications = listNotificationsByUser(req.user._id);

    const pendingRestaurants = restaurants.filter((r) => r.status === "pending").length;
    const approvedRestaurants = restaurants.filter((r) => r.status === "approved").length;
    const rejectedRestaurants = restaurants.filter((r) => r.status === "rejected").length;
    const suspendedRestaurants = restaurants.filter((r) => r.status === "suspended").length;

    const pendingRiders = riders.filter((r) => r.status === "pending").length;
    const approvedRiders = riders.filter((r) => r.status === "approved").length;
    const rejectedRiders = riders.filter((r) => r.status === "rejected").length;
    const suspendedRiders = riders.filter((r) => r.status === "suspended").length;

    const validOrders = orders.filter((o) => o.status !== "CANCELLED");
    const totalRevenue = Math.round(validOrders.reduce((sum, o) => sum + (o.pricing?.total || 0), 0) * 100) / 100;
    const totalSubtotal = validOrders.reduce((sum, o) => sum + (o.pricing?.subtotal || 0), 0);
    const platformCommission = Math.round(
      validOrders.reduce((sum, o) => sum + (o.splits?.platformCommission ?? (o.pricing?.subtotal || 0) * 0.15), 0) * 100
    ) / 100;

    const orderStatusCounts = {
      PLACED: orders.filter((o) => o.status === "PLACED").length,
      CONFIRMED: orders.filter((o) => o.status === "CONFIRMED").length,
      PREPARING: orders.filter((o) => o.status === "PREPARING").length,
      READY_FOR_PICKUP: orders.filter((o) => o.status === "READY_FOR_PICKUP").length,
      OUT_FOR_DELIVERY: orders.filter((o) => o.status === "OUT_FOR_DELIVERY").length,
      DELIVERED: orders.filter((o) => o.status === "DELIVERED").length,
      CANCELLED: orders.filter((o) => o.status === "CANCELLED").length
    };

    return res.json({
      success: true,
      data: {
        totalRestaurants: restaurants.length,
        pendingRestaurants,
        approvedRestaurants,
        rejectedRestaurants,
        suspendedRestaurants,
        totalRiders: riders.length,
        pendingRiders,
        approvedRiders,
        rejectedRiders,
        suspendedRiders,
        totalCustomers: customers.length,
        totalOrders: orders.length,
        activeOrders: orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status)).length,
        deliveredOrders: orderStatusCounts.DELIVERED,
        cancelledOrders: orderStatusCounts.CANCELLED,
        totalRevenue,
        totalFoodSubtotal: Math.round(totalSubtotal * 100) / 100,
        platformCommission,
        unreadNotifications: adminNotifications.filter((n) => !n.isRead).length,
        charts: {
          restaurantBreakdown: [
            { label: "Approved", value: approvedRestaurants, color: "#10b981" },
            { label: "Pending", value: pendingRestaurants, color: "#f59e0b" },
            { label: "Rejected", value: rejectedRestaurants, color: "#ef4444" },
            { label: "Suspended", value: suspendedRestaurants, color: "#64748b" }
          ],
          riderBreakdown: [
            { label: "Approved", value: approvedRiders, color: "#10b981" },
            { label: "Pending", value: pendingRiders, color: "#f59e0b" },
            { label: "Rejected", value: rejectedRiders, color: "#ef4444" },
            { label: "Suspended", value: suspendedRiders, color: "#64748b" }
          ],
          orderBreakdown: Object.entries(orderStatusCounts).map(([label, value]) => ({ label, value }))
        }
      }
    });
  } catch (error) {
    return sendControllerError(res, error, "Dashboard statistics");
  }
};

// @desc    Get all restaurants for admin
// @route   GET /api/admin/restaurants
export const getAdminRestaurants = (req, res) => {
  try {
    const { status = "all", search = "" } = req.query;
    const usersById = new Map(listUsers().map((u) => [String(u._id), u]));
    let restaurants = listRestaurants().map((r) => toAdminRestaurant(r, usersById));

    if (status && status !== "all") {
      restaurants = restaurants.filter((r) => r.status === status);
    }

    const q = String(search || "").trim().toLowerCase();
    if (q) {
      restaurants = restaurants.filter((r) =>
        [
          r.name,
          r.ownerName,
          r.ownerEmail,
          r.ownerPhone,
          r.address?.street,
          r.address?.city,
          ...(r.cuisine || [])
        ].some((val) => String(val || "").toLowerCase().includes(q))
      );
    }

    restaurants.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    return res.json({ success: true, count: restaurants.length, data: restaurants });
  } catch (error) {
    return sendControllerError(res, error, "Admin restaurant listing");
  }
};

// @desc    Get pending restaurants
// @route   GET /api/admin/restaurants/pending
export const getPendingRestaurants = (req, res) => {
  req.query = { ...req.query, status: "pending" };
  return getAdminRestaurants(req, res);
};

// @desc    Approve a restaurant registration
// @route   PATCH /api/admin/restaurants/:id/approve
export const approveRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = findRestaurantById(id) || findRestaurantByOwnerId(id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const owner = restaurant.ownerId ? findUserById(restaurant.ownerId) : null;
    const now = new Date().toISOString();
    const historyEntry = {
      action: "approved",
      status: "approved",
      reason: null,
      adminId: String(req.user._id),
      adminName: req.user.name,
      timestamp: now
    };

    const updated = await runInMemoryTransaction(
      ["restaurants", "users", "notifications"],
      () => {
        const nextRestaurant = updateRestaurantById(restaurant._id, {
          ...restaurant,
          isApproved: true,
          isOpen: true,
          status: "approved",
          rejectionReason: null,
          approvalHistory: [...(restaurant.approvalHistory || []), historyEntry]
        });

        if (owner) {
          updateUserById(owner._id, {
            isApproved: true,
            isActive: true,
            status: "approved",
            rejectionReason: null,
            approvalHistory: [...(owner.approvalHistory || []), historyEntry]
          });

          createNotification({
            _id: createId(),
            userId: String(owner._id),
            role: "restaurant",
            type: "restaurant_approved",
            title: "Your restaurant has been approved",
            message: `Congratulations! "${restaurant.name}" has been approved by the platform administrator and is now visible to customers.`,
            reason: null,
            status: "approved",
            relatedEntityId: String(restaurant._id),
            isRead: false,
            createdAt: now,
            updatedAt: now
          });
        }

        return nextRestaurant;
      },
      req.user
    );

    const usersById = new Map(listUsers().map((u) => [String(u._id), u]));
    return res.json({
      success: true,
      message: `${restaurant.name} approved successfully`,
      data: toAdminRestaurant(updated, usersById)
    });
  } catch (error) {
    return sendControllerError(res, error, "Restaurant approval");
  }
};

// @desc    Reject a restaurant registration
// @route   PATCH /api/admin/restaurants/:id/reject
export const rejectRestaurant = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (!reason || reason.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid rejection reason (1 to 500 characters)"
      });
    }

    const restaurant = findRestaurantById(id) || findRestaurantByOwnerId(id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: "Restaurant not found" });
    }

    const owner = restaurant.ownerId ? findUserById(restaurant.ownerId) : null;
    const now = new Date().toISOString();
    const historyEntry = {
      action: "rejected",
      status: "rejected",
      reason,
      adminId: String(req.user._id),
      adminName: req.user.name,
      timestamp: now
    };

    const updated = await runInMemoryTransaction(
      ["restaurants", "users", "notifications"],
      () => {
        const nextRestaurant = updateRestaurantById(restaurant._id, {
          ...restaurant,
          isApproved: false,
          isOpen: false,
          status: "rejected",
          rejectionReason: reason,
          approvalHistory: [...(restaurant.approvalHistory || []), historyEntry]
        });

        if (owner) {
          updateUserById(owner._id, {
            isApproved: false,
            status: "rejected",
            rejectionReason: reason,
            approvalHistory: [...(owner.approvalHistory || []), historyEntry]
          });

          createNotification({
            _id: createId(),
            userId: String(owner._id),
            role: "restaurant",
            type: "restaurant_rejected",
            title: "Your restaurant registration has been rejected",
            message: `Your registration for "${restaurant.name}" was rejected. Reason: ${reason}`,
            reason,
            status: "rejected",
            relatedEntityId: String(restaurant._id),
            isRead: false,
            createdAt: now,
            updatedAt: now
          });
        }

        return nextRestaurant;
      },
      req.user
    );

    const usersById = new Map(listUsers().map((u) => [String(u._id), u]));
    return res.json({
      success: true,
      message: `${restaurant.name} rejected`,
      data: toAdminRestaurant(updated, usersById)
    });
  } catch (error) {
    return sendControllerError(res, error, "Restaurant rejection");
  }
};

// @desc    Get all riders for admin
// @route   GET /api/admin/riders
export const getAdminRiders = (req, res) => {
  try {
    const { status = "all", search = "" } = req.query;
    const orders = listOrders();
    let riders = listUsers()
      .filter((u) => u.role === "rider")
      .map((r) => toAdminRider(r, orders));

    if (status && status !== "all") {
      riders = riders.filter((r) => r.status === status);
    }

    const q = String(search || "").trim().toLowerCase();
    if (q) {
      riders = riders.filter((r) =>
        [
          r.name,
          r.email,
          r.phone,
          r.drivingLicenseNumber,
          r.vehicleDetails?.number,
          r.vehicleDetails?.type
        ].some((val) => String(val || "").toLowerCase().includes(q))
      );
    }

    riders.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    return res.json({ success: true, count: riders.length, data: riders });
  } catch (error) {
    return sendControllerError(res, error, "Admin rider listing");
  }
};

// @desc    Get pending riders
// @route   GET /api/admin/riders/pending
export const getPendingRiders = (req, res) => {
  req.query = { ...req.query, status: "pending" };
  return getAdminRiders(req, res);
};

// @desc    Approve a rider registration
// @route   PATCH /api/admin/riders/:id/approve
export const approveRider = async (req, res) => {
  try {
    const { id } = req.params;
    const rider = findUserById(id);
    if (!rider || rider.role !== "rider") {
      return res.status(404).json({ success: false, message: "Delivery rider not found" });
    }

    const now = new Date().toISOString();
    const historyEntry = {
      action: "approved",
      status: "approved",
      reason: null,
      adminId: String(req.user._id),
      adminName: req.user.name,
      timestamp: now
    };

    const updated = await runInMemoryTransaction(
      ["users", "notifications", "deliveryTransactions"],
      () => {
        const nextRider = updateUserById(rider._id, {
          isApproved: true,
          isActive: true,
          status: "approved",
          rejectionReason: null,
          approvalHistory: [...(rider.approvalHistory || []), historyEntry]
        });

        createNotification({
          _id: createId(),
          userId: String(rider._id),
          role: "rider",
          type: "rider_approved",
          title: "Your rider account has been approved",
          message: "Congratulations! Your delivery rider account has been approved. You can now go online and accept deliveries.",
          reason: null,
          status: "approved",
          relatedEntityId: String(rider._id),
          isRead: false,
          createdAt: now,
          updatedAt: now
        });

        return nextRider;
      },
      req.user
    );

    return res.json({
      success: true,
      message: `${rider.name} approved successfully`,
      data: toAdminRider(updated, listOrders())
    });
  } catch (error) {
    return sendControllerError(res, error, "Rider approval");
  }
};

// @desc    Reject a rider registration
// @route   PATCH /api/admin/riders/:id/reject
export const rejectRider = async (req, res) => {
  try {
    const { id } = req.params;
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
    if (!reason || reason.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid rejection reason (1 to 500 characters)"
      });
    }

    const rider = findUserById(id);
    if (!rider || rider.role !== "rider") {
      return res.status(404).json({ success: false, message: "Delivery rider not found" });
    }

    const now = new Date().toISOString();
    const historyEntry = {
      action: "rejected",
      status: "rejected",
      reason,
      adminId: String(req.user._id),
      adminName: req.user.name,
      timestamp: now
    };

    const updated = await runInMemoryTransaction(
      ["users", "notifications", "deliveryTransactions"],
      () => {
        const nextRider = updateUserById(rider._id, {
          isApproved: false,
          isAvailable: false,
          status: "rejected",
          rejectionReason: reason,
          approvalHistory: [...(rider.approvalHistory || []), historyEntry]
        });

        createNotification({
          _id: createId(),
          userId: String(rider._id),
          role: "rider",
          type: "rider_rejected",
          title: "Your rider registration has been rejected",
          message: `Your delivery rider registration was rejected. Reason: ${reason}`,
          reason,
          status: "rejected",
          relatedEntityId: String(rider._id),
          isRead: false,
          createdAt: now,
          updatedAt: now
        });

        return nextRider;
      },
      req.user
    );

    return res.json({
      success: true,
      message: `${rider.name} rejected`,
      data: toAdminRider(updated, listOrders())
    });
  } catch (error) {
    return sendControllerError(res, error, "Rider rejection");
  }
};

// @desc    Suspend or reactivate a rider
// @route   PATCH /api/admin/riders/:id/suspend
export const suspendRider = async (req, res) => {
  try {
    const { id } = req.params;
    const suspended = req.body?.suspended !== undefined ? Boolean(req.body.suspended) : true;
    const reason = typeof req.body?.reason === "string" ? req.body.reason.trim().slice(0, 500) : "";

    const rider = findUserById(id);
    if (!rider || rider.role !== "rider") {
      return res.status(404).json({ success: false, message: "Delivery rider not found" });
    }

    const now = new Date().toISOString();
    const nextStatus = suspended ? "suspended" : "approved";
    const historyEntry = {
      action: suspended ? "suspended" : "reactivated",
      status: nextStatus,
      reason: reason || null,
      adminId: String(req.user._id),
      adminName: req.user.name,
      timestamp: now
    };

    const updated = await runInMemoryTransaction(
      ["users", "notifications", "deliveryTransactions"],
      () => {
        const nextRider = updateUserById(rider._id, {
          isActive: !suspended,
          isAvailable: suspended ? false : rider.isAvailable,
          isApproved: suspended ? rider.isApproved : true,
          status: nextStatus,
          ...(suspended && reason ? { rejectionReason: reason } : !suspended ? { rejectionReason: null } : {}),
          approvalHistory: [...(rider.approvalHistory || []), historyEntry]
        });

        createNotification({
          _id: createId(),
          userId: String(rider._id),
          role: "rider",
          type: suspended ? "rider_suspended" : "rider_reactivated",
          title: suspended ? "Your rider account has been suspended" : "Your rider account has been reactivated",
          message: suspended
            ? `Your delivery rider account was suspended.${reason ? ` Reason: ${reason}` : ""}`
            : "Your delivery rider account has been reactivated by the platform administrator.",
          reason: reason || null,
          status: nextStatus,
          relatedEntityId: String(rider._id),
          isRead: false,
          createdAt: now,
          updatedAt: now
        });

        return nextRider;
      },
      req.user
    );

    return res.json({
      success: true,
      message: suspended ? `${rider.name} suspended` : `${rider.name} reactivated`,
      data: toAdminRider(updated, listOrders())
    });
  } catch (error) {
    return sendControllerError(res, error, "Rider suspension");
  }
};

// @desc    Get all customers
// @route   GET /api/admin/customers
export const getAdminCustomers = (req, res) => {
  try {
    const { search = "", status = "all" } = req.query;
    const orders = listOrders();
    let customers = listUsers()
      .filter((u) => u.role === "customer")
      .map((c) => {
        const customerOrders = orders.filter((o) => String(o.customerId) === String(c._id));
        const totalSpent = Math.round(
          customerOrders
            .filter((o) => o.status !== "CANCELLED")
            .reduce((sum, o) => sum + (o.pricing?.total || 0), 0) * 100
        ) / 100;
        return {
          _id: String(c._id),
          name: c.name,
          email: c.email,
          phone: c.phone || null,
          address: c.address || null,
          isActive: c.isActive !== false,
          orderCount: customerOrders.length,
          totalSpent,
          createdAt: c.createdAt || null
        };
      });

    if (status === "active") customers = customers.filter((c) => c.isActive);
    else if (status === "disabled") customers = customers.filter((c) => !c.isActive);

    const q = String(search || "").trim().toLowerCase();
    if (q) {
      customers = customers.filter((c) =>
        [c.name, c.email, c.phone].some((val) => String(val || "").toLowerCase().includes(q))
      );
    }

    customers.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

    return res.json({ success: true, count: customers.length, data: customers });
  } catch (error) {
    return sendControllerError(res, error, "Customer listing");
  }
};

// @desc    Get all orders for admin
// @route   GET /api/admin/orders
export const getAdminOrders = (req, res) => {
  try {
    const { status = "ALL", search = "" } = req.query;
    let list = listOrders();

    if (status && status !== "ALL") {
      if (status === "ACTIVE") {
        list = list.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status));
      } else {
        list = list.filter((o) => o.status === status);
      }
    }

    const q = String(search || "").trim().toLowerCase();
    if (q) {
      list = list.filter((o) =>
        [o.orderNumber, o.customerName, o.restaurantName, o.riderName]
          .some((val) => String(val || "").toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    return sendControllerError(res, error, "Admin order listing");
  }
};

// Existing Account endpoints preserved for full backwards compatibility
export const getAdminAccounts = (req, res) => {
  try {
    const accounts = listUsers()
      .map(toAdminAccount)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return res.json({ success: true, count: accounts.length, data: accounts });
  } catch (error) {
    return sendControllerError(res, error, "Account listing");
  }
};

export const setAccountApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { isApproved, reason } = req.body;
    if (typeof isApproved !== "boolean") {
      return res.status(400).json({ success: false, message: "isApproved must be a boolean" });
    }

    const account = findUserById(id);
    if (!account) {
      return res.status(404).json({ success: false, message: "Account not found" });
    }
    if (!["restaurant", "rider"].includes(account.role)) {
      return res.status(400).json({
        success: false,
        message: "Only restaurant and delivery rider accounts require approval"
      });
    }

    const restaurant = account.role === "restaurant" ? getRestaurantForOwner(account) : null;
    if (account.role === "restaurant" && !restaurant) {
      return res.status(409).json({
        success: false,
        message: "Restaurant account has no linked restaurant profile"
      });
    }

    const now = new Date().toISOString();
    const nextStatus = isApproved ? "approved" : reason ? "rejected" : "pending";
    const historyEntry = {
      action: isApproved ? "approved" : reason ? "rejected" : "revoked",
      status: nextStatus,
      reason: typeof reason === "string" && reason.trim() ? reason.trim() : null,
      adminId: String(req.user._id),
      adminName: req.user.name,
      timestamp: now
    };

    const updatedAccount = await runInMemoryTransaction(
      ["users", "restaurants", "notifications"],
      () => {
        const updates = {
          isApproved,
          status: nextStatus,
          rejectionReason: historyEntry.reason,
          approvalHistory: [...(account.approvalHistory || []), historyEntry]
        };
        if (account.role === "rider" && !isApproved) updates.isAvailable = false;
        const updatedUser = updateUserById(account._id, updates);
        if (!updatedUser) {
          throw Object.assign(new Error("Account not found"), { status: 404 });
        }

        if (restaurant) {
          const restaurantUpdates = {
            ...restaurant,
            isApproved,
            status: nextStatus,
            rejectionReason: historyEntry.reason,
            approvalHistory: [...(restaurant.approvalHistory || []), historyEntry]
          };
          if (!isApproved) restaurantUpdates.isOpen = false;
          updateRestaurantById(restaurant._id, restaurantUpdates);
        }

        createNotification({
          _id: createId(),
          userId: String(account._id),
          role: account.role,
          type: isApproved ? `${account.role}_approved` : `${account.role}_rejected`,
          title: isApproved
            ? account.role === "restaurant" ? "Your restaurant has been approved" : "Your rider account has been approved"
            : account.role === "restaurant" ? "Your restaurant registration has been rejected" : "Your rider registration has been rejected",
          message: isApproved
            ? "Your account has been approved by the platform administrator."
            : `Your approval was revoked.${historyEntry.reason ? ` Reason: ${historyEntry.reason}` : ""}`,
          reason: historyEntry.reason,
          status: nextStatus,
          relatedEntityId: restaurant ? String(restaurant._id) : String(account._id),
          isRead: false,
          createdAt: now,
          updatedAt: now
        });

        return updatedUser;
      },
      req.user
    );

    return res.json({
      success: true,
      message: isApproved ? "Account approved" : "Account approval revoked",
      data: toAdminAccount(updatedAccount)
    });
  } catch (error) {
    return sendControllerError(res, error, "Account approval update");
  }
};

export const setAccountActive = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;
    if (typeof isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive must be a boolean" });
    }

    const account = findUserById(id);
    if (!account) {
      return res.status(404).json({ success: false, message: "Account not found" });
    }
    if (!["customer", "restaurant", "rider"].includes(account.role)) {
      return res.status(400).json({ success: false, message: "The platform administrator cannot be disabled" });
    }

    const restaurant = account.role === "restaurant" ? getRestaurantForOwner(account) : null;
    const updatedAccount = await runInMemoryTransaction(
      ["users", "restaurants"],
      () => {
        const updates = {
          isActive,
          status: isActive ? (account.isApproved ? "approved" : "pending") : "suspended"
        };
        if (account.role === "rider" && !isActive) updates.isAvailable = false;
        const updatedUser = updateUserById(account._id, updates);
        if (!updatedUser) {
          throw Object.assign(new Error("Account not found"), { status: 404 });
        }
        if (restaurant && !isActive) {
          updateRestaurantById(restaurant._id, { ...restaurant, isOpen: false, status: "suspended" });
        } else if (restaurant && isActive) {
          updateRestaurantById(restaurant._id, {
            ...restaurant,
            status: restaurant.isApproved ? "approved" : "pending"
          });
        }
        return updatedUser;
      },
      req.user
    );

    return res.json({
      success: true,
      message: isActive ? "Account enabled" : "Account disabled",
      data: toAdminAccount(updatedAccount)
    });
  } catch (error) {
    return sendControllerError(res, error, "Account status update");
  }
};
