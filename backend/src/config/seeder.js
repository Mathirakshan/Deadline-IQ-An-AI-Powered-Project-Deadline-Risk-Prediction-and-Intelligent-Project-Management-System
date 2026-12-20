import { User } from "../models/userModel.js";

export const seedDatabase = async () => {
  try {
    const forceReset = ["true", "1", "yes"].includes(
      String(process.env.SEED_FORCE_RESET || "false").toLowerCase()
    );

    console.log("[Database] Running database seeder check...");
    const defaultUsers = [
      {
        name: "Alex Admin",
        email: "admin@deadlineiq.com",
        password: "admin123",
        role: "admin",
        department: "Management",
        skills: ["Risk Assessment", "Strategic Planning", "Governance", "Project Delivery"],
        status: "Active",
        email_verified: true,
      },
      {
        name: "Peter Manager",
        email: "pm@deadlineiq.com",
        password: "pm123456",
        role: "manager",
        department: "Product Delivery",
        skills: ["Agile Management", "Sprint Planning", "Resource Allocation", "Scrum"],
        status: "Active",
        email_verified: true,
      },
      {
        name: "David Developer",
        email: "dev@deadlineiq.com",
        password: "dev12345",
        role: "member",
        department: "Software Engineering",
        skills: ["React", "TypeScript", "Design Systems", "SQL"],
        status: "Active",
        email_verified: true,
      },
      {
        name: "Sarah Developer",
        email: "sarah@deadlineiq.com",
        password: "dev12345",
        role: "member",
        department: "Software Engineering",
        skills: ["Node.js", "Express", "TiDB", "REST APIs"],
        status: "Active",
        email_verified: true,
      },
      {
        name: "Emma Designer",
        email: "emma@deadlineiq.com",
        password: "dev12345",
        role: "member",
        department: "Product Design",
        skills: ["UI/UX Design", "Figma", "BoardUI", "Prototyping"],
        status: "Active",
        email_verified: true,
      },
      {
        name: "Sam Tester",
        email: "sam@deadlineiq.com",
        password: "dev12345",
        role: "member",
        department: "Quality Assurance",
        skills: ["Playwright", "Integration Testing", "Regression QA"],
        status: "Active",
        email_verified: true,
      },
    ];

    for (const u of defaultUsers) {
      const existingUser = await User.findOne({ where: { email: u.email } });
      if (!existingUser) {
        console.log(`[Database] Seeding default user: ${u.email}`);
        await User.create(u);
      } else if (forceReset) {
        existingUser.password = u.password;
        existingUser.role = u.role;
        existingUser.name = u.name;
        existingUser.email_verified = true;
        await existingUser.save();
        console.log(`[Database] Reset demo user: ${u.email}`);
      } else if (!existingUser.email_verified) {
        existingUser.email_verified = true;
        await existingUser.save();
      }
    }
    console.log("[Database] Database seeder check complete.");
  } catch (error) {
    console.error("[Database] Error seeding database:", error.message);
  }
};
