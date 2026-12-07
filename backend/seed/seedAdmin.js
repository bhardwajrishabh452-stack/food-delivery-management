import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { closeDB, connectDB } from "../config/db.js";
import { ensurePlatformAdmin } from "../security/platformAdmin.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const readArg = (flag) => {
  const prefix = `--${flag}=`;
  const match = process.argv.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length).trim() : null;
};

const run = async () => {
  const emailArg = readArg("email");
  const passwordArg = readArg("password");
  const nameArg = readArg("name");

  if (emailArg) process.env.PLATFORM_ADMIN_EMAIL = emailArg;
  if (passwordArg) process.env.PLATFORM_ADMIN_PASSWORD = passwordArg;
  if (nameArg) process.env.PLATFORM_ADMIN_NAME = nameArg;

  if (!process.env.PLATFORM_ADMIN_EMAIL || !process.env.PLATFORM_ADMIN_PASSWORD) {
    console.error(
      "Usage: Configure PLATFORM_ADMIN_EMAIL and PLATFORM_ADMIN_PASSWORD in backend/.env or pass --email=... --password=..."
    );
    process.exitCode = 1;
    return;
  }

  await connectDB();
  const admin = await ensurePlatformAdmin();
  console.log(`[SeedAdmin] Platform administrator verified: ${admin.email} (id: ${admin._id})`);
};

try {
  await run();
} catch (error) {
  console.error(`[SeedAdmin] Failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await closeDB();
}
