import { generateToken, safeUser } from "../middleware/authMiddleware.js";
import { createRestaurant } from "../repositories/restaurantRepository.js";
import { createUser, findUserByEmail, listUsers, updateUserById } from "../repositories/userRepository.js";
import { createNotification } from "../repositories/notificationRepository.js";
import { createId, runInMemoryTransaction } from "../repositories/unitOfWork.js";
import { hashPassword, passwordNeedsRehash, verifyPassword } from "../security/passwords.js";
import { logSecurityEvent } from "../middleware/securityEvents.js";
import { isValidDocumentId } from "./uploadController.js";

const isValidPhone = (value) => {
  if (typeof value !== "string" || !/^\+?[0-9\s().-]{7,32}$/.test(value.trim())) return false;
  const digitCount = value.replace(/\D/g, "").length;
  return digitCount >= 7 && digitCount <= 15;
};

const normalizeDocumentMeta = (doc) => {
  if (!doc) return undefined;
  if (typeof doc !== "object" || Array.isArray(doc) || !isValidDocumentId(doc.documentId)) {
    throw Object.assign(new Error("Invalid verification document reference"), { status: 400 });
  }
  return {
    documentId: doc.documentId,
    fileName: typeof doc.fileName === "string" ? doc.fileName.slice(0, 120) : doc.documentId,
    mimeType: typeof doc.mimeType === "string" ? doc.mimeType.slice(0, 64) : "application/octet-stream",
    size: Number.isFinite(Number(doc.size)) ? Number(doc.size) : 0,
    uploadedAt: doc.uploadedAt || new Date().toISOString()
  };
};

// @desc    Register new user
// @route   POST /api/auth/register
export const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role = "customer",
      phone,
      restaurantName,
      restaurantStreet,
      restaurantCity,
      cuisine,
      tagline,
      vehicleType,
      vehicleNumber,
      vehicleModel,
      drivingLicenseNumber,
      emergencyContact,
      address,
      addressStreet,
      addressCity,
      documents
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.trim().length > 100 ||
      typeof email !== "string" ||
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({ success: false, message: "Provide a valid name and email and a password of at least 8 characters and no more than 72 UTF-8 bytes" });
    }

    if (!["customer", "restaurant", "rider"].includes(role)) {
      return res.status(400).json({ success: false, message: "Public registration is limited to customer, restaurant, and rider accounts" });
    }

    const hasPhone = typeof phone === "string" && Boolean(phone.trim());
    if (hasPhone && !isValidPhone(phone)) {
      return res.status(400).json({ success: false, message: "Provide a valid phone number" });
    }

    if (role !== "customer" && !hasPhone) {
      return res.status(400).json({ success: false, message: "A phone number is required for this account type" });
    }

    if (
      role === "restaurant" &&
      (
        typeof restaurantName !== "string" ||
        !restaurantName.trim() ||
        restaurantName.trim().length > 100 ||
        typeof restaurantStreet !== "string" ||
        !restaurantStreet.trim() ||
        restaurantStreet.trim().length > 160 ||
        typeof restaurantCity !== "string" ||
        !restaurantCity.trim() ||
        restaurantCity.trim().length > 80
      )
    ) {
      return res.status(400).json({ success: false, message: "Restaurant name, street address, and city are required" });
    }

    if (
      role === "rider" &&
      (
        typeof vehicleType !== "string" ||
        !["Motorcycle", "Scooter", "Bicycle", "Car"].includes(vehicleType) ||
        typeof vehicleNumber !== "string" ||
        !vehicleNumber.trim() ||
        vehicleNumber.trim().length > 24 ||
        (vehicleModel !== undefined && (typeof vehicleModel !== "string" || vehicleModel.trim().length > 80)) ||
        (drivingLicenseNumber !== undefined && (typeof drivingLicenseNumber !== "string" || drivingLicenseNumber.trim().length > 40)) ||
        (emergencyContact !== undefined && emergencyContact !== "" && !isValidPhone(emergencyContact))
      )
    ) {
      return res.status(400).json({ success: false, message: "Provide valid rider vehicle and verification details" });
    }

    let sanitizedRestaurantDocs;
    let sanitizedRiderDocs;
    try {
      if (role === "restaurant" && documents && typeof documents === "object") {
        sanitizedRestaurantDocs = {
          ...(documents.businessLicense && { businessLicense: normalizeDocumentMeta(documents.businessLicense) }),
          ...(documents.restaurantPhoto && { restaurantPhoto: normalizeDocumentMeta(documents.restaurantPhoto) })
        };
      }
      if (role === "rider" && documents && typeof documents === "object") {
        sanitizedRiderDocs = {
          ...(documents.profilePhoto && { profilePhoto: normalizeDocumentMeta(documents.profilePhoto) }),
          ...(documents.drivingLicense && { drivingLicense: normalizeDocumentMeta(documents.drivingLicense) }),
          ...(documents.identityDocument && { identityDocument: normalizeDocumentMeta(documents.identityDocument) })
        };
      }
    } catch (docError) {
      return res.status(docError.status || 400).json({ success: false, message: docError.message });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = findUserByEmail(normalizedEmail);
    if (existingUser) {
      return res.status(409).json({ success: false, message: "User with this email already exists" });
    }

    const now = new Date().toISOString();
    const userId = createId();
    let restaurantId = null;
    let newRestaurant = null;

    // If registering as a restaurant partner, create their restaurant profile in pending status
    if (role === "restaurant") {
      restaurantId = createId();
      const parsedCuisines = Array.isArray(cuisine)
        ? cuisine.map((c) => String(c).trim()).filter(Boolean).slice(0, 6)
        : typeof cuisine === "string" && cuisine.trim()
          ? cuisine.split(",").map((c) => c.trim()).filter(Boolean).slice(0, 6)
          : ["Multi-Cuisine"];

      newRestaurant = {
        _id: restaurantId,
        ownerId: userId,
        name: restaurantName.trim(),
        tagline: typeof tagline === "string" && tagline.trim()
          ? tagline.trim().slice(0, 200)
          : "Freshly prepared gourmet dishes",
        cuisine: parsedCuisines.length > 0 ? parsedCuisines : ["Multi-Cuisine"],
        rating: 0,
        reviewCount: 0,
        deliveryTimeMinutes: 30,
        priceForTwo: 450,
        minOrderAmount: 150,
        commissionRate: 15,
        isOpen: false,
        isApproved: false,
        status: "pending",
        rejectionReason: null,
        ...(sanitizedRestaurantDocs && Object.keys(sanitizedRestaurantDocs).length > 0 && {
          documents: sanitizedRestaurantDocs
        }),
        approvalHistory: [
          {
            action: "submitted",
            status: "pending",
            reason: null,
            adminId: null,
            adminName: null,
            timestamp: now
          }
        ],
        featured: false,
        image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&auto=format&fit=crop&q=80",
        address: {
          street: restaurantStreet.trim(),
          city: restaurantCity.trim()
        },
        createdAt: now
      };
    }

    const riderStreet = typeof address === "object" && address?.street
      ? String(address.street).trim().slice(0, 160)
      : typeof addressStreet === "string" ? addressStreet.trim().slice(0, 160) : "";
    const riderCity = typeof address === "object" && address?.city
      ? String(address.city).trim().slice(0, 80)
      : typeof addressCity === "string" ? addressCity.trim().slice(0, 80) : "";

    const newUser = {
      _id: userId,
      name: name.trim(),
      email: normalizedEmail,
      password: await hashPassword(password),
      role,
      isActive: true,
      isApproved: role === "customer",
      status: role === "customer" ? "approved" : "pending",
      rejectionReason: null,
      phone: hasPhone ? phone.trim() : null,
      restaurantId,
      ...(role === "rider" && {
        isAvailable: false,
        drivingLicenseNumber: drivingLicenseNumber?.trim() || "",
        emergencyContact: emergencyContact?.trim() || "",
        ...( (riderStreet || riderCity) && {
          address: { street: riderStreet, city: riderCity }
        }),
        ...(sanitizedRiderDocs && Object.keys(sanitizedRiderDocs).length > 0 && {
          documents: sanitizedRiderDocs
        }),
        approvalHistory: [
          {
            action: "submitted",
            status: "pending",
            reason: null,
            adminId: null,
            adminName: null,
            timestamp: now
          }
        ],
        vehicleDetails: {
          type: vehicleType,
          number: vehicleNumber.trim(),
          model: vehicleModel?.trim() || ""
        }
      }),
      createdAt: now
    };

    const token = generateToken(newUser);
    const admins = listUsers().filter((entry) => entry.role === "admin");

    await runInMemoryTransaction(["users", "restaurants", "notifications"], () => {
      if (newRestaurant) createRestaurant(newRestaurant);
      createUser(newUser);

      if (role === "restaurant" || role === "rider") {
        createNotification({
          _id: createId(),
          userId: newUser._id,
          role: newUser.role,
          type: "registration_submitted",
          title: "Registration submitted successfully",
          message:
            role === "restaurant"
              ? `Your restaurant "${newRestaurant.name}" registration has been submitted and is pending administrator approval.`
              : "Your delivery rider registration has been submitted and is pending administrator approval.",
          reason: null,
          status: "pending",
          relatedEntityId: role === "restaurant" ? restaurantId : newUser._id,
          isRead: false,
          createdAt: now,
          updatedAt: now
        });

        for (const admin of admins) {
          createNotification({
            _id: createId(),
            userId: admin._id,
            role: "admin",
            type: role === "restaurant" ? "pending_restaurant" : "pending_rider",
            title: role === "restaurant" ? "New restaurant approval request" : "New rider approval request",
            message:
              role === "restaurant"
                ? `${newRestaurant.name} (${newUser.name}) registered and awaits verification.`
                : `${newUser.name} (${vehicleType} · ${vehicleNumber.trim()}) registered as a rider and awaits verification.`,
            reason: null,
            status: "pending",
            relatedEntityId: role === "restaurant" ? restaurantId : newUser._id,
            isRead: false,
            createdAt: now,
            updatedAt: now
          });
        }
      }
    }, newUser);

    res.status(201).json({
      success: true,
      data: {
        user: safeUser(newUser),
        token
      }
    });
  } catch (error) {
    console.error("[Auth] Registration failed", error);
    res.status(500).json({ success: false, message: "Unable to register account" });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
export const login = async (req, res) => {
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
      return res.status(400).json({ success: false, message: "Please provide a valid email and password" });
    }

    const matchingUser = findUserByEmail(email.trim().toLowerCase());
    let user = matchingUser &&
      await verifyPassword(password, matchingUser.password)
      ? matchingUser
      : null;

    if (!user) {
      logSecurityEvent("login_failed", req);
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }
    if (user.isActive === false) {
      logSecurityEvent("suspended_account_login", req);
      return res.status(403).json({ success: false, message: "This account is currently disabled" });
    }

    if (
      passwordNeedsRehash(user.password) &&
      Buffer.byteLength(password, "utf8") <= 72
    ) {
      const upgradedPassword = await hashPassword(password);
      const upgradedUser = await runInMemoryTransaction(
        ["users"],
        () => updateUserById(user._id, { password: upgradedPassword }),
        { _id: user._id, role: user.role }
      );
      if (!upgradedUser) throw new Error("Account changed during sign-in");
      user = upgradedUser;
    }

    const token = generateToken(user);

    res.json({
      success: true,
      data: {
        user: safeUser(user),
        token
      }
    });
  } catch (error) {
    console.error("[Auth] Sign-in failed", error);
    res.status(500).json({ success: false, message: "Unable to sign in" });
  }
};

// @desc    Get Current User Profile
// @route   GET /api/auth/me
export const getMe = (req, res) => {
  res.json({
    success: true,
    data: safeUser(req.user)
  });
};
