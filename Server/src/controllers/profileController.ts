import type { Response } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import type { AuthRequest } from "../middlewares/authMiddleware.js";

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().max(500).optional(),
  gender: z.enum(["Male", "Female"]).nullable().optional(),
});

const userSelect = {
  id: true,
  name: true,
  email: true,
  emailVerified: true,
  emailIsPlaceholder: true,
  username: true,
  displayUsername: true,
  profilePicture: true,
  description: true,
  gender: true,
  role: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class ProfileController {
  static async getProfile(req: AuthRequest, res: Response) {
    try {
      const userId = req.user!.id;
      const [user, accounts] = await Promise.all([
        prisma.user.findUnique({ where: { id: userId }, select: userSelect }),
        prisma.account.findMany({
          where: {
            userId,
            OR: [{ providerId: "google" }, { providerId: "credential", password: { not: null } }],
          },
          select: { providerId: true },
        }),
      ]);

      if (!user) {
        res.status(404).json({ error: "Account not found" });
        return;
      }

      res.json({
        user: {
          ...user,
          // Never expose the synthetic migration address as a real email.
          email: user.emailIsPlaceholder ? null : user.email,
        },
        methods: {
          hasPassword: accounts.some((account) => account.providerId === "credential"),
          googleConnected: accounts.some((account) => account.providerId === "google"),
        },
      });
    } catch (error) {
      console.error("Failed to load profile", error);
      res.status(500).json({ error: "Could not load profile" });
    }
  }

  static async updateProfile(req: AuthRequest, res: Response) {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid profile data" });
      return;
    }

    try {
      const data: { name?: string; description?: string | null; gender?: "Male" | "Female" | null } = {};
      if (parsed.data.name !== undefined) data.name = parsed.data.name;
      if (parsed.data.description !== undefined) {
        data.description = parsed.data.description === "" ? null : parsed.data.description;
      }
      if (parsed.data.gender !== undefined) data.gender = parsed.data.gender;
      if (Object.keys(data).length === 0) {
        res.status(400).json({ error: "Nothing to update" });
        return;
      }

      const user = await prisma.user.update({
        where: { id: req.user!.id },
        data,
        select: userSelect,
      });

      res.json({
        user: {
          ...user,
          email: user.emailIsPlaceholder ? null : user.email,
        },
      });
    } catch (error) {
      console.error("Failed to update profile", error);
      res.status(500).json({ error: "Could not save profile" });
    }
  }
}
