import { app } from "./app";
import { prisma } from "./config/prisma";
import { port, production } from "./config/env";

const startServer = async () => {
  try {
    await prisma.$connect();
    console.log("Database connected");
  } catch {
    console.error("Database connection failed");
    process.exit(1);
  }

  const host = production ? (process.env.HOST || "127.0.0.1") : "127.0.0.1";
  const server = app.listen(port, host, () => {
    console.log(`Server running on http://localhost:${port}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\nReceived ${signal}, shutting down...`);
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("unhandledRejection", async () => {
    console.error("Unhandled server rejection");
    await shutdown("unhandledRejection");
  });
};

startServer();
