import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { auth } from "./modules/auth";
import { stays } from "./modules/stays";
import { profile } from "./modules/profile";
import { bookings } from "./modules/bookings";
import { notificationsModule } from "./modules/notifications";
import { trips } from "./modules/trips";

const app = new Elysia()
  .use(cors())
  .use(swagger())
  .use(auth)
  .use(stays)
  .use(profile)
  .use(bookings)
  .use(notificationsModule)
  .use(trips)
  .get("/", () => "Hello Elysia")
  .listen(3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
