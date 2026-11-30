/** Which side of the platform a path belongs to. */
export const audienceOf = (pathname: string | null): "investors" | "companies" =>
  pathname?.startsWith("/companies") ? "companies" : "investors";
