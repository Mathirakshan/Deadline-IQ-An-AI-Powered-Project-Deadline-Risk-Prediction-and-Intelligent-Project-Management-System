import { User } from "../models/userModel.js";

export const seedDatabase = async () => {
  try {
    console.log("[Database] Running database seeder check...");
    const defaultUsers = [
      {
        name: "Alex Admin",
        email: "admin@deadlineiq.com",
        password: "admin123",
        role: "admin",
      },
      {
        name: "Peter Manager",
        email: "pm@deadlineiq.com",
        password: "pm123456",
        role: "manager",
      },
      {
        name: "David Developer",
        email: "dev@deadlineiq.com",
        password: "dev12345",
        role: "member",
      },
      {
        name: "Sarah Developer",
        email: "sarah@deadlineiq.com",
        password: "dev12345",
        role: "member",
      },
      {
        name: "Emma Designer",
        email: "emma@deadlineiq.com",
        password: "dev12345",
        role: "member",
      },
      {
        name: "Sam Tester",
        email: "sam@deadlineiq.com",
        password: "dev12345",
        role: "member",
      },
    ];

    for (const u of defaultUsers) {
      const existingUser = await User.findOne({ where: { email: u.email } });
      if (!existingUser) {
        console.log(`[Database] Seeding default user: ${u.email}`);
        await User.create(u);
      } else {
        console.log(`[Database] User ${u.email} already exists. Ensuring correct password/role.`);
        existingUser.password = u.password;
        existingUser.role = u.role;
        existingUser.name = u.name;
        // This will trigger the beforeUpdate hook and hash the password correctly
        await existingUser.save();
      }
    }
    console.log("[Database] Database seeder check complete.");
  } catch (error) {
    console.error("[Database] Error seeding database:", error.message);
  }
};
