import { createAuthClient } from "better-auth/react";
import { lastLoginMethodClient, usernameClient } from "better-auth/client/plugins";
import { API_BASE } from "./api";

export const authClient = createAuthClient({
  ...(API_BASE ? { baseURL: API_BASE } : {}),
  fetchOptions: {
    credentials: "include",
  },
  plugins: [usernameClient(), lastLoginMethodClient()],
});

export type AppUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  emailIsPlaceholder?: boolean;
  username?: string | null;
  displayUsername?: string | null;
  image?: string | null;
  role?: string;
  gender?: string | null;
  description?: string | null;
};
