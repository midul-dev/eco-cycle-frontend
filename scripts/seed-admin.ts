import "dotenv/config";
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient } from "mongodb";

async function seedAdmin(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminName = process.env.ADMIN_NAME?.trim() || "Eco Cycle Admin";
  const adminPhone = process.env.ADMIN_PHONE?.trim() || undefined;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is required");
  }
  if (!adminEmail || !adminPassword) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required");
  }

  const client = new MongoClient(mongoUri);
  await client.connect();

  try {
    const db = client.db("eco-cycle");
    const userCollection = db.collection("user");

    const existing = await userCollection.findOne({ email: adminEmail });

    if (existing) {
      if (existing.role === "ADMIN" && existing.isActive === true) {
        console.log(`Admin already exists: ${adminEmail}`);
        return;
      }

      await userCollection.updateOne(
        { _id: existing._id },
        { $set: { role: "ADMIN", isActive: true, updatedAt: new Date() } },
      );
      console.log(`Promoted existing user to ADMIN: ${adminEmail}`);
      return;
    }

    const seedAuth = betterAuth({
      secret: process.env.BETTER_AUTH_SECRET,
      database: mongodbAdapter(db, { client }),
      emailAndPassword: {
        enabled: true,
      },
      user: {
        additionalFields: {
          phone: {
            type: "string",
            required: false,
          },
          role: {
            type: "string",
            defaultValue: "CUSTOMER",
            input: false,
          },
          isActive: {
            type: "boolean",
            defaultValue: true,
            input: false,
          },
        },
      },
    });

    await seedAuth.api.signUpEmail({
      body: {
        name: adminName,
        email: adminEmail,
        password: adminPassword,
        ...(adminPhone ? { phone: adminPhone } : {}),
      },
    });

    await userCollection.updateOne(
      { email: adminEmail },
      { $set: { role: "ADMIN", isActive: true, updatedAt: new Date() } },
    );

    console.log(`Seeded ADMIN user: ${adminEmail}`);
  } finally {
    await client.close();
  }
}

seedAdmin().catch((error) => {
  console.error("Failed to seed admin:", error);
  process.exit(1);
});
