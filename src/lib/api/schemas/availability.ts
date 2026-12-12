import { boolean, nullable, object, string, withDefault } from "@/lib/api/decode";

/** POST /auth/availability and POST /companies/applications/availability. */
export const availability = object({
  available: boolean,
  message: withDefault(nullable(string), null),
});
