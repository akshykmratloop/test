import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as MicrosoftStrategy } from "passport-microsoft";
import { storage } from "./storage";
import { pool } from "./db";
import { registerObjectStorageRoutes } from "./replit_integrations/object_storage";
import { seedDatabase, seedSimInventory, seedOrderConfig } from "./seed";
import { scrypt, randomBytes, timingSafeEqual, createHash } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  const [hashedPart, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashedPart, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!(req.session as any).userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if ((req.session as any).userRole !== "admin") {
    return res.status(403).json({ message: "Forbidden" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  const PgSession = connectPgSimple(session);
  app.use(
    session({
      store: new PgSession({ pool, createTableIfMissing: true }),
      secret: process.env.SESSION_SECRET || "mvno-platform-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 },
    })
  );

  registerObjectStorageRoutes(app);

  app.use(passport.initialize());
  app.use(passport.session());

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user || null);
    } catch (err) {
      done(err, null);
    }
  });

  async function findOrCreateOAuthUser(profile: { email: string; firstName: string; lastName: string; avatarUrl?: string }) {
    let user = await storage.getUserByEmail(profile.email);
    if (!user) {
      const randomPass = await hashPassword(randomBytes(32).toString("hex"));
      const username = profile.email.split("@")[0] + "_" + randomBytes(4).toString("hex");
      user = await storage.createUser({
        username,
        email: profile.email,
        password: randomPass,
        firstName: profile.firstName,
        lastName: profile.lastName,
        avatarUrl: profile.avatarUrl || null,
        role: "customer",
        countryCode: "GB",
        currency: "GBP",
        isActive: true,
      });
    }
    return user;
  }

  const appUrl = process.env.REPLIT_DEV_DOMAIN
    ? `https://${process.env.REPLIT_DEV_DOMAIN}`
    : `http://localhost:5000`;

  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: `${appUrl}/api/auth/google/callback`,
        },
        async (_accessToken, _refreshToken, profile, done) => {
          try {
            const email = profile.emails?.[0]?.value;
            if (!email) return done(new Error("No email from Google"), undefined);
            const user = await findOrCreateOAuthUser({
              email,
              firstName: profile.name?.givenName || "",
              lastName: profile.name?.familyName || "",
              avatarUrl: profile.photos?.[0]?.value,
            });
            done(null, user);
          } catch (err) {
            done(err as Error, undefined);
          }
        }
      )
    );
  }

  if (process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET) {
    passport.use(
      new MicrosoftStrategy(
        {
          clientID: process.env.MICROSOFT_CLIENT_ID,
          clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
          callbackURL: `${appUrl}/api/auth/microsoft/callback`,
          scope: ["user.read"],
        },
        async (_accessToken: string, _refreshToken: string, profile: any, done: any) => {
          try {
            const email = profile.emails?.[0]?.value || profile._json?.mail || profile._json?.userPrincipalName;
            if (!email) return done(new Error("No email from Microsoft"), undefined);
            const user = await findOrCreateOAuthUser({
              email,
              firstName: profile.name?.givenName || profile.displayName?.split(" ")[0] || "",
              lastName: profile.name?.familyName || profile.displayName?.split(" ").slice(1).join(" ") || "",
              avatarUrl: undefined,
            });
            done(null, user);
          } catch (err) {
            done(err as Error, undefined);
          }
        }
      )
    );
  }

  const googleConfigured = !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const microsoftConfigured = !!(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);

  if (googleConfigured) {
    app.get("/api/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));
    app.get(
      "/api/auth/google/callback",
      passport.authenticate("google", { failureRedirect: "/login?error=google_failed" }),
      (req: Request, res: Response) => {
        const user = req.user as any;
        (req.session as any).userId = user.id;
        (req.session as any).userRole = user.role;
        res.redirect("/");
      }
    );
  } else {
    app.get("/api/auth/google", (_req, res) => res.status(503).json({ message: "Google login not configured" }));
    app.get("/api/auth/google/callback", (_req, res) => res.status(503).json({ message: "Google login not configured" }));
  }

  if (microsoftConfigured) {
    app.get("/api/auth/microsoft", passport.authenticate("microsoft", { prompt: "select_account" }));
    app.get(
      "/api/auth/microsoft/callback",
      passport.authenticate("microsoft", { failureRedirect: "/login?error=microsoft_failed" }),
      (req: Request, res: Response) => {
        const user = req.user as any;
        (req.session as any).userId = user.id;
        (req.session as any).userRole = user.role;
        res.redirect("/");
      }
    );
  } else {
    app.get("/api/auth/microsoft", (_req, res) => res.status(503).json({ message: "Microsoft login not configured" }));
    app.get("/api/auth/microsoft/callback", (_req, res) => res.status(503).json({ message: "Microsoft login not configured" }));
  }

  app.get("/api/auth/providers", (_req, res) => {
    res.json({
      google: googleConfigured,
      microsoft: microsoftConfigured,
    });
  });

  // Seed database on startup
  try {
    await seedDatabase();
    await seedSimInventory();
  } catch (err) {
    console.error("Seed error:", err);
  }

  // Auth routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { username, email, password, firstName, lastName, phone, role, countryCode } = req.body;
      const existing = await storage.getUserByUsername(username);
      if (existing) return res.status(400).json({ message: "Username already taken" });
      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) return res.status(400).json({ message: "Email already in use" });
      const hashed = await hashPassword(password);
      const currencyMap: Record<string, string> = { GB: "GBP", US: "USD", AU: "AUD", IN: "INR" };
      const user = await storage.createUser({
        username, email, password: hashed, firstName, lastName,
        phone: phone || null, role: role || "customer",
        countryCode: countryCode || "GB", currency: currencyMap[countryCode || "GB"] || "GBP",
        isActive: true,
      });
      (req.session as any).userId = user.id;
      (req.session as any).userRole = user.role;
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      if (!user) return res.status(401).json({ message: "Invalid credentials" });
      const valid = await comparePasswords(password, user.password);
      if (!valid) return res.status(401).json({ message: "Invalid credentials" });
      (req.session as any).userId = user.id;
      (req.session as any).userRole = user.role;
      const { password: _, ...safeUser } = user;
      res.json(safeUser);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logged out" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    const userId = (req.session as any).userId;
    if (!userId) return res.status(401).json({ message: "Not authenticated" });
    const user = await storage.getUser(userId);
    if (!user) return res.status(401).json({ message: "User not found" });
    const { password: _, ...safeUser } = user;
    const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
    const impersonatedPartnerName = (req.session as any).impersonatedPartnerName;
    res.json({
      ...safeUser,
      impersonatedPartnerId: impersonatedPartnerId || null,
      impersonatedPartnerName: impersonatedPartnerName || null,
    });
  });

  // Dashboard stats
  app.get("/api/dashboard/stats", requireAuth, async (req, res) => {
    try {
      const countryFilter = req.query.country ? String(req.query.country).toUpperCase() : undefined;
      const startDateStr = req.query.startDate ? String(req.query.startDate) : undefined;
      const endDateStr = req.query.endDate ? String(req.query.endDate) : undefined;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;

      const startDate = startDateStr ? new Date(startDateStr + "T00:00:00Z") : undefined;
      const endDate = endDateStr ? new Date(endDateStr + "T23:59:59Z") : undefined;

      let currencySymbol = "\u00a3";
      if (countryFilter) {
        const country = await storage.getCountryByCode(countryFilter);
        if (country) {
          currencySymbol = country.currencySymbol;
        }
      }

      let customers;
      if (impersonatedPartnerId) {
        customers = await storage.getCustomersByPartner(impersonatedPartnerId);
        if (countryFilter) {
          customers = customers.filter((c) => c.countryCode === countryFilter);
        }
      } else {
        customers = await storage.getCustomers(countryFilter);
      }

      const customerIds = new Set(customers.map((c) => c.id));

      const rawPaymentsAll = countryFilter ? await storage.getPaymentsByCountry(countryFilter) : await storage.getPayments();
      const rawPayments = impersonatedPartnerId
        ? rawPaymentsAll.filter((p) => customerIds.has(p.userId))
        : rawPaymentsAll;

      const allPlans = await storage.getPlans(countryFilter);

      const rawUsageAll = countryFilter ? await storage.getUsageRecordsByCountry(countryFilter) : await storage.getUsageRecords();
      const rawUsage = impersonatedPartnerId
        ? rawUsageAll.filter((u) => customerIds.has(u.userId))
        : rawUsageAll;

      const allPartners = impersonatedPartnerId
        ? [await storage.getPartner(impersonatedPartnerId)].filter(Boolean) as any[]
        : await storage.getPartners(countryFilter);

      const allKycAll = await storage.getKycRecords(countryFilter);
      const allKyc = impersonatedPartnerId
        ? allKycAll.filter((k) => customerIds.has(k.userId))
        : allKycAll;

      const inventory = await storage.getSimInventory(countryFilter);
      const allSubscriptions = await storage.getSubscriptions();

      const allPayments = rawPayments.filter((p) => {
        if (!startDate && !endDate) return true;
        const pd = p.paymentDate ? new Date(p.paymentDate) : null;
        if (!pd) return true;
        if (startDate && pd < startDate) return false;
        if (endDate && pd > endDate) return false;
        return true;
      });

      const allUsage = rawUsage.filter((u) => {
        if (!startDate && !endDate) return true;
        const ud = u.recordDate ? new Date(u.recordDate) : null;
        if (!ud) return true;
        if (startDate && ud < startDate) return false;
        if (endDate && ud > endDate) return false;
        return true;
      });

      const activeCustomers = customers.filter((c) => c.isActive).length;
      const completedPayments = allPayments.filter((p) => p.status === "completed");
      const monthlyRevenue = completedPayments.reduce((s, p) => s + Number(p.amount), 0);
      const totalUsageCost = allUsage.reduce((s, u) => s + Number(u.totalCost), 0);
      const activeSims = customers.length;
      const pendingKyc = allKyc.filter((k) => k.status === "pending" || k.status === "submitted").length;
      const profitMargin = monthlyRevenue > 0 ? Math.round(((monthlyRevenue - totalUsageCost) / monthlyRevenue) * 100) : 0;
      const arpu = customers.length > 0 ? monthlyRevenue / customers.length : 0;
      const unpaidInvoices = allPayments.filter((p) => p.status === "pending").length;
      const unpaidAmount = allPayments.filter((p) => p.status === "pending").reduce((s, p) => s + Number(p.amount), 0);
      const reconciledPayments = allPayments.filter((p) => p.reconciled).length;
      const reconciliationRate = allPayments.length > 0 ? Math.round((reconciledPayments / allPayments.length) * 100) : 100;

      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
      const revenueChart = months.map((month, i) => ({
        month,
        revenue: Math.round(monthlyRevenue * (0.7 + Math.random() * 0.6)),
        cost: Math.round(totalUsageCost * (0.7 + Math.random() * 0.6)),
      }));

      const dailyUsage = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        return {
          day: d.toLocaleDateString("en-GB", { weekday: "short" }),
          data: Math.round(Math.random() * 500 + 100),
          voice: Math.round(Math.random() * 120 + 30),
        };
      });

      const usageBreakdown = [
        { name: "Data", value: 45 },
        { name: "Voice", value: 25 },
        { name: "SMS", value: 15 },
        { name: "International", value: 15 },
      ];

      const paymentStatus = [
        { name: "Completed", count: completedPayments.length, percentage: allPayments.length > 0 ? Math.round((completedPayments.length / allPayments.length) * 100) : 0 },
        { name: "Pending", count: unpaidInvoices, percentage: allPayments.length > 0 ? Math.round((unpaidInvoices / allPayments.length) * 100) : 0 },
        { name: "Failed", count: allPayments.filter((p) => p.status === "failed").length, percentage: allPayments.length > 0 ? Math.round((allPayments.filter((p) => p.status === "failed").length / allPayments.length) * 100) : 0 },
      ];

      const recentActivityItems: any[] = [];
      const now = new Date();
      const timeAgo = (d: Date) => {
        const diffMs = now.getTime() - d.getTime();
        const mins = Math.floor(diffMs / 60000);
        if (mins < 1) return "Just now";
        if (mins < 60) return `${mins} min ago`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs} hour${hrs > 1 ? "s" : ""} ago`;
        const days = Math.floor(hrs / 24);
        return `${days} day${days > 1 ? "s" : ""} ago`;
      };

      for (const p of rawPayments.slice(0, 5)) {
        const pDate = p.paymentDate ? new Date(p.paymentDate) : p.createdAt ? new Date(p.createdAt) : null;
        if (pDate) {
          const cust = customers.find(c => c.id === p.userId);
          recentActivityItems.push({
            type: "payment",
            message: `Payment ${p.status === "completed" ? "received" : p.status} - ${p.description || "Subscription"}${cust ? ` (${cust.firstName} ${cust.lastName})` : ""}`,
            time: timeAgo(pDate),
            timestamp: pDate.getTime(),
            refId: p.id,
          });
        }
      }
      for (const k of allKyc.slice(0, 3)) {
        const kDate = k.submissionDate ? new Date(k.submissionDate) : null;
        if (kDate) {
          const cust = customers.find(c => c.id === k.userId);
          recentActivityItems.push({
            type: "kyc",
            message: `KYC ${k.status} - ${cust ? `${cust.firstName} ${cust.lastName}` : "Customer"}`,
            time: timeAgo(kDate),
            timestamp: kDate.getTime(),
            refId: k.id,
          });
        }
      }
      const latestCustomers = [...customers].sort((a, b) => {
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return db - da;
      }).slice(0, 3);
      for (const c of latestCustomers) {
        const cDate = c.createdAt ? new Date(c.createdAt) : null;
        if (cDate) {
          recentActivityItems.push({
            type: "customer",
            message: `New customer registered - ${c.firstName} ${c.lastName}`,
            time: timeAgo(cDate),
            timestamp: cDate.getTime(),
            refId: c.id,
          });
        }
      }
      recentActivityItems.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      const recentActivity = recentActivityItems.slice(0, 8);

      const planSubCounts: Record<string, { plan: any; count: number; revenue: number }> = {};
      for (const sub of relevantSubs) {
        const plan = planMap.get(sub.planId);
        if (plan) {
          if (!planSubCounts[plan.id]) {
            planSubCounts[plan.id] = { plan, count: 0, revenue: 0 };
          }
          planSubCounts[plan.id].count++;
          planSubCounts[plan.id].revenue += Number(plan.monthlyPrice || 0);
        }
      }
      const topSellingPlans = Object.values(planSubCounts)
        .sort((a, b) => b.count - a.count)
        .slice(0, 5)
        .map((item, i, arr) => ({
          name: item.plan.name,
          type: item.plan.planType || "base",
          orders: item.count,
          revenue: Math.round(item.revenue * 100) / 100,
          performance: arr[0]?.count > 0 ? Math.round((item.count / arr[0].count) * 100) : 0,
        }));

      const esimRecords = inventory.filter(i => i.simType === "eSIM");
      const psimRecords = inventory.filter(i => i.simType === "pSIM");
      const esimTotal = esimRecords.reduce((s, i) => s + i.totalStock, 0);
      const esimAllocated = esimRecords.reduce((s, i) => s + i.allocated, 0);
      const esimDamaged = esimRecords.reduce((s, i) => s + i.damaged, 0);
      const psimTotal = psimRecords.reduce((s, i) => s + i.totalStock, 0);
      const psimAllocated = psimRecords.reduce((s, i) => s + i.allocated, 0);
      const psimDamaged = psimRecords.reduce((s, i) => s + i.damaged, 0);

      const inventoryStats = {
        eSIM: { total: esimTotal, allocated: esimAllocated, available: esimTotal - esimAllocated - esimDamaged, damaged: esimDamaged },
        pSIM: { total: psimTotal, allocated: psimAllocated, available: psimTotal - psimAllocated - psimDamaged, damaged: psimDamaged },
      };

      const allPlansUnfiltered = countryFilter ? await storage.getPlans() : allPlans;
      const planMapFull = new Map(allPlansUnfiltered.map((p) => [p.id, p]));

      const filteredSubs = allSubscriptions.filter((s) => {
        if (startDate && s.createdAt < startDate) return false;
        if (endDate && s.createdAt > endDate) return false;
        return true;
      });

      const relevantSubs = impersonatedPartnerId
        ? filteredSubs.filter((s) => customerIds.has(s.userId))
        : countryFilter
          ? filteredSubs.filter((s) => {
              const plan = planMapFull.get(s.planId);
              return plan?.countryCode === countryFilter;
            })
          : filteredSubs;

      const planMap = planMapFull;

      const ordersByPlanType = { base: 0, topup: 0, roaming: 0 };
      const ordersByValidity: Record<string, number> = {};
      let portInCount = 0;
      let portOutCount = 0;
      let completedOrders = 0;
      let failedOrders = 0;
      let pendingOrders = 0;
      let processingOrders = 0;
      let cancelledOrders = 0;

      for (const sub of relevantSubs) {
        const plan = planMap.get(sub.planId);
        if (plan) {
          const pt = plan.planType || "base";
          if (pt in ordersByPlanType) ordersByPlanType[pt as keyof typeof ordersByPlanType]++;
          const days = plan.validityDays || 30;
          const mode = days <= 7 ? "Weekly" : days <= 14 ? "Fortnightly" : days <= 30 ? "Monthly" : days <= 90 ? "Quarterly" : days <= 180 ? "Half-Yearly" : "Annual";
          ordersByValidity[mode] = (ordersByValidity[mode] || 0) + 1;
        }
        if (sub.portType === "port_in") portInCount++;
        if (sub.portType === "port_out") portOutCount++;
        if (sub.orderStatus === "completed") completedOrders++;
        if (sub.orderStatus === "failed") failedOrders++;
        if (sub.orderStatus === "pending") pendingOrders++;
        if (sub.orderStatus === "processing") processingOrders++;
        if (sub.orderStatus === "cancelled") cancelledOrders++;
      }

      const allOrderSources = await storage.getOrderSources();
      const allPipelineStages = await storage.getOrderPipelineStages();

      const sourceMap = new Map(allOrderSources.map(s => [s.id, s]));
      const stageMap = new Map(allPipelineStages.map(s => [s.id, s]));

      const bySourceCount: Record<string, number> = {};
      const byStageCount: Record<string, number> = {};
      const ordersByDate: Record<string, number> = {};

      for (const source of allOrderSources) {
        if (source.isActive) bySourceCount[source.id] = 0;
      }
      for (const stage of allPipelineStages) {
        if (stage.isActive) byStageCount[stage.id] = 0;
      }

      for (const sub of relevantSubs) {
        if (sub.orderSourceId && bySourceCount[sub.orderSourceId] !== undefined) {
          bySourceCount[sub.orderSourceId]++;
        }
        if (sub.pipelineStageId && byStageCount[sub.pipelineStageId] !== undefined) {
          byStageCount[sub.pipelineStageId]++;
        }
        const dateKey = sub.createdAt ? new Date(sub.createdAt).toISOString().split("T")[0] : "unknown";
        ordersByDate[dateKey] = (ordersByDate[dateKey] || 0) + 1;
      }

      const bySource = allOrderSources
        .filter(s => s.isActive)
        .map(s => ({ id: s.id, name: s.name, code: s.code, count: bySourceCount[s.id] || 0 }));

      const byPipeline = allPipelineStages
        .filter(s => s.isActive)
        .map(s => ({ id: s.id, name: s.name, code: s.code, color: s.color, count: byStageCount[s.id] || 0 }));

      const orderDateSeries = Object.entries(ordersByDate)
        .filter(([k]) => k !== "unknown")
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));

      const orderAnalytics = {
        totalOrders: relevantSubs.length,
        byPlanType: [
          { name: "Base Plan", count: ordersByPlanType.base },
          { name: "Top Up", count: ordersByPlanType.topup },
          { name: "Roaming", count: ordersByPlanType.roaming },
        ],
        byValidity: Object.entries(ordersByValidity).map(([name, count]) => ({ name, count })),
        porting: { portIn: portInCount, portOut: portOutCount, newLines: relevantSubs.filter((s) => s.portType === "new").length },
        byStatus: [
          { name: "Completed", count: completedOrders },
          { name: "Processing", count: processingOrders },
          { name: "Pending", count: pendingOrders },
          { name: "Failed", count: failedOrders },
          { name: "Cancelled", count: cancelledOrders },
        ],
        bySource,
        byPipeline,
        orderDateSeries,
      };

      const openOrders = pendingOrders + processingOrders;
      const blockedOrders = failedOrders;
      const totalSubscriptionCount = relevantSubs.length;
      const subscriptionRate = customers.length > 0 ? Math.round((totalSubscriptionCount / customers.length) * 100 * 10) / 10 : 0;

      const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (6 - i));
        return d.toISOString().split("T")[0];
      });
      const openOrdersSpark = last7Days.map(date => ({
        date,
        count: relevantSubs.filter(s => {
          const sd = s.createdAt ? new Date(s.createdAt).toISOString().split("T")[0] : "";
          return sd === date && (s.orderStatus === "pending" || s.orderStatus === "processing");
        }).length,
      }));
      const blockedOrdersSpark = last7Days.map(date => ({
        date,
        count: relevantSubs.filter(s => {
          const sd = s.createdAt ? new Date(s.createdAt).toISOString().split("T")[0] : "";
          return sd === date && s.orderStatus === "failed";
        }).length,
      }));

      res.json({
        totalCustomers: customers.length, activeCustomers, monthlyRevenue,
        totalUsageCost, activeSims, pendingKyc, profitMargin, arpu,
        unpaidInvoices, unpaidAmount, reconciledPayments, totalPayments: allPayments.length,
        reconciliationRate, currencySymbol, selectedCountry: countryFilter || "all",
        dateFilter: { startDate: startDateStr || null, endDate: endDateStr || null },
        revenueChart, dailyUsage, usageBreakdown, paymentStatus, recentActivity,
        inventory: inventoryStats, orderAnalytics, topSellingPlans,
        openOrders, blockedOrders, subscriptionRate,
        openOrdersSpark, blockedOrdersSpark,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Customers
  app.get("/api/customers", requireAuth, async (req, res) => {
    try {
      const userRole = (req.session as any).userRole;
      const userId = (req.session as any).userId;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      let customers;
      if (impersonatedPartnerId) {
        customers = await storage.getCustomersByPartner(impersonatedPartnerId);
      } else if (userRole === "partner") {
        const partner = await storage.getPartnerByUserId(userId);
        customers = partner ? await storage.getCustomersByPartner(partner.id) : [];
      } else {
        customers = await storage.getCustomers();
      }
      const kycRecordsAll = await storage.getKycRecords();
      const enriched = customers.map((c) => {
        const kyc = kycRecordsAll.find((k) => k.userId === c.id);
        return { ...c, password: undefined, kycStatus: kyc?.status || "pending" };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/customers/:id", requireAuth, async (req, res) => {
    try {
      const userRole = (req.session as any).userRole;
      const sessionUserId = (req.session as any).userId;
      const customerId = req.params.id;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;

      const customer = await storage.getUser(customerId);
      if (!customer) return res.status(404).json({ message: "Customer not found" });

      if (userRole === "customer" && sessionUserId !== customerId) {
        return res.status(403).json({ message: "Access denied" });
      }
      if (userRole === "partner") {
        const partner = await storage.getPartnerByUserId(sessionUserId);
        if (!partner || customer.partnerId !== partner.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }
      if (impersonatedPartnerId && customer.partnerId !== impersonatedPartnerId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const kyc = await storage.getKycByUserId(customerId);
      const allSubs = await storage.getSubscriptions();
      const customerSubs = allSubs.filter((s) => s.userId === customerId);
      const plans = await storage.getPlans();
      const planMap = new Map(plans.map((p) => [p.id, p]));
      const enrichedSubs = customerSubs.map((s) => {
        const plan = planMap.get(s.planId);
        return { ...s, planName: plan?.name || "Unknown", monthlyPrice: plan?.monthlyPrice, planType: plan?.planType, dataLimitMb: plan?.dataLimitMb, voiceMinutesAllowed: plan?.voiceMinutes, smsLimit: plan?.smsLimit, validityDays: plan?.validityDays, currency: plan?.currency };
      });

      const usageRecords = await storage.getUsageRecords({ userId: customerId });
      const payments = await storage.getPayments({ userId: customerId });
      const partner = customer.partnerId ? await storage.getPartner(customer.partnerId) : null;

      res.json({
        customer: { ...customer, password: undefined },
        kyc: kyc || null,
        subscriptions: enrichedSubs,
        usageRecords,
        payments,
        partnerName: partner ? partner.companyName : null,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // KYC
  app.get("/api/kyc", requireAuth, async (req, res) => {
    try {
      const userRole = (req.session as any).userRole;
      const userId = (req.session as any).userId;
      let records;
      if (userRole === "customer") {
        const kyc = await storage.getKycByUserId(userId);
        records = kyc ? [kyc] : [];
      } else {
        records = await storage.getKycRecords();
      }
      const users_list = await storage.getCustomers();
      const enriched = records.map((k) => {
        const user = users_list.find((u) => u.id === k.userId);
        return { ...k, userName: user ? `${user.firstName} ${user.lastName}` : "Unknown" };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/kyc", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const kyc = await storage.createKyc({ ...req.body, userId, status: "submitted" });
      res.json(kyc);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/kyc/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { status, rejectionReason } = req.body;
      const data: any = { status };
      if (status === "verified") data.verifiedAt = new Date();
      if (rejectionReason) data.rejectionReason = rejectionReason;
      const kyc = await storage.updateKyc(req.params.id, data);
      res.json(kyc);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Plans
  app.get("/api/plans", async (req, res) => {
    try {
      const allPlans = await storage.getPlans();
      res.json(allPlans);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/plans/all", requireAuth, requireAdmin, async (req, res) => {
    try {
      const countryCode = req.query.countryCode as string | undefined;
      const allPlans = await storage.getAllPlans(countryCode);
      res.json(allPlans);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/plans", requireAuth, requireAdmin, async (req, res) => {
    try {
      const plan = await storage.createPlan(req.body);
      res.status(201).json(plan);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/plans/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const plan = await storage.updatePlan(req.params.id, req.body);
      res.json(plan);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/plans/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      await storage.deletePlan(req.params.id);
      res.json({ message: "Plan deactivated" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Subscriptions
  app.get("/api/subscriptions/my", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const sub = await storage.getSubscriptionByUser(userId);
      if (!sub) return res.json(null);
      const plan = await storage.getPlan(sub.planId);
      res.json({ ...sub, planName: plan?.name, monthlyPrice: plan?.monthlyPrice, currency: plan?.currency });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Usage
  app.get("/api/usage", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).userRole;
      const period = (req.query.period as string) || "7d";
      const now = new Date();
      let from: Date;
      switch (period) {
        case "today": from = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
        case "30d": from = new Date(now.getTime() - 30 * 86400000); break;
        case "90d": from = new Date(now.getTime() - 90 * 86400000); break;
        default: from = new Date(now.getTime() - 7 * 86400000);
      }
      const filters: any = { from, to: now };
      if (userRole === "customer") filters.userId = userId;
      const records = await storage.getUsageRecords(filters);
      const summary = {
        dataMb: records.reduce((s, r) => s + Number(r.dataMb), 0),
        voiceMinutes: records.reduce((s, r) => s + Number(r.voiceMinutes), 0),
        smsCount: records.reduce((s, r) => s + r.smsCount, 0),
        intlMinutes: records.reduce((s, r) => s + Number(r.intlMinutes), 0),
      };
      const costBreakdown = {
        dataCost: records.reduce((s, r) => s + Number(r.dataCost), 0),
        voiceCost: records.reduce((s, r) => s + Number(r.voiceCost), 0),
        smsCost: records.reduce((s, r) => s + Number(r.smsCost), 0),
        intlCost: records.reduce((s, r) => s + Number(r.intlCost), 0),
        totalCost: records.reduce((s, r) => s + Number(r.totalCost), 0),
      };

      const plan = userRole === "customer"
        ? await (async () => { const sub = await storage.getSubscriptionByUser(userId); return sub ? await storage.getPlan(sub.planId) : null; })()
        : { dataLimitMb: 50000, voiceMinutes: 5000, smsLimit: 5000, intlMinutes: 1000, currency: "GBP" };

      const dayCount = Math.max(1, Math.ceil((now.getTime() - from.getTime()) / 86400000));
      const dailyUsage = Array.from({ length: Math.min(dayCount, 14) }, (_, i) => {
        const d = new Date(from.getTime() + i * 86400000);
        const dayRecords = records.filter((r) => {
          const rd = new Date(r.date);
          return rd.toDateString() === d.toDateString();
        });
        return {
          date: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
          dataMb: dayRecords.reduce((s, r) => s + Number(r.dataMb), 0),
          voiceMin: dayRecords.reduce((s, r) => s + Number(r.voiceMinutes), 0),
          sms: dayRecords.reduce((s, r) => s + r.smsCount, 0),
        };
      });

      res.json({ summary, costBreakdown, plan, dailyUsage });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/usage/history", requireAuth, async (req, res) => {
    try {
      const records = await storage.getUsageRecords();
      const customers = await storage.getCustomers();
      const enriched = records.slice(0, 50).map((r) => {
        const user = customers.find((u) => u.id === r.userId);
        return { ...r, userName: user ? `${user.firstName} ${user.lastName}` : "Unknown" };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Partners
  app.get("/api/partners", requireAuth, async (req, res) => {
    try {
      const allPartners = await storage.getPartners();
      const customers = await storage.getCustomers();
      const enriched = allPartners.map((p) => ({
        ...p,
        customerCount: customers.filter((c) => c.partnerId === p.id).length,
      }));
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/partners", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { companyName, contactEmail, contactPhone, commissionRate, tier } = req.body;
      const partnerUser = await storage.createUser({
        username: companyName.toLowerCase().replace(/\s+/g, "_") + "_" + Date.now(),
        email: contactEmail,
        password: await hashPassword("partner123"),
        firstName: companyName,
        lastName: "Partner",
        role: "partner",
        isActive: true,
        countryCode: "GB",
        currency: "GBP",
      });
      const partner = await storage.createPartner({
        userId: partnerUser.id,
        companyName, contactEmail,
        contactPhone: contactPhone || null,
        commissionRate: commissionRate || "10",
        commissionType: "percentage",
        tier: tier || "silver",
        isActive: true,
        countryCode: "GB",
      });
      res.json(partner);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Payments
  app.get("/api/payments", requireAuth, async (req, res) => {
    try {
      const userRole = (req.session as any).userRole;
      const userId = (req.session as any).userId;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      const filters: any = {};
      if (userRole === "customer") filters.userId = userId;
      const allPayments = await storage.getPayments(filters);
      const customers = await storage.getCustomers();

      let filteredPayments = allPayments;
      if (impersonatedPartnerId) {
        const partnerCustomerIds = new Set(
          customers.filter((c) => c.partnerId === impersonatedPartnerId).map((c) => c.id)
        );
        filteredPayments = allPayments.filter((p) => partnerCustomerIds.has(p.userId));
      }

      const enriched = filteredPayments.map((p) => {
        const user = customers.find((u) => u.id === p.userId);
        return { ...p, userName: user ? `${user.firstName} ${user.lastName}` : "Unknown" };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/payments/unreconciled", requireAuth, requireAdmin, async (req, res) => {
    try {
      const allPayments = await storage.getPayments({ reconciled: false });
      const customers = await storage.getCustomers();
      const enriched = allPayments.map((p) => {
        const user = customers.find((u) => u.id === p.userId);
        return { ...p, userName: user ? `${user.firstName} ${user.lastName}` : "Unknown" };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/payments/:id/reconcile", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { discrepancyNote } = req.body;
      const payment = await storage.updatePayment(req.params.id, {
        reconciled: true,
        reconciledAt: new Date(),
        discrepancyNote: discrepancyNote || null,
      });
      res.json(payment);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Reminders
  app.get("/api/reminders", requireAuth, async (req, res) => {
    try {
      const reminders = await storage.getReminders();
      const customers = await storage.getCustomers();
      const allPayments = await storage.getPayments();
      const enriched = reminders.map((r) => {
        const user = customers.find((u) => u.id === r.userId);
        const payment = allPayments.find((p) => p.id === r.paymentId);
        return { ...r, userName: user ? `${user.firstName} ${user.lastName}` : "Unknown", paymentAmount: payment?.amount || 0 };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/reminders/:id/send", requireAuth, requireAdmin, async (req, res) => {
    try {
      const reminder = await storage.updateReminder(req.params.id, {
        status: "sent",
        sentAt: new Date(),
      });
      res.json(reminder);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Commissions
  app.get("/api/commissions", requireAuth, async (req, res) => {
    try {
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      const allPartners = impersonatedPartnerId
        ? [await storage.getPartner(impersonatedPartnerId)].filter(Boolean) as any[]
        : await storage.getPartners();
      const allCustomers = await storage.getCustomers();
      const customers = impersonatedPartnerId
        ? allCustomers.filter((c) => c.partnerId === impersonatedPartnerId)
        : allCustomers;
      const allPayments = await storage.getPayments();
      const allUsage = await storage.getUsageRecords();
      const allPlans = await storage.getPlans();
      const allSubs = customers.length > 0 ? await Promise.all(customers.map(async (c) => {
        const sub = await storage.getSubscriptionByUser(c.id);
        return sub ? { userId: c.id, sub } : null;
      })) : [];
      const subsMap = allSubs.filter(Boolean).reduce((m: any, s: any) => { m[s.userId] = s.sub; return m; }, {});

      let totalCommissions = 0;
      const perUser: any[] = [];

      for (const customer of customers) {
        const sub = subsMap[customer.id];
        const plan = sub ? allPlans.find((p) => p.id === sub.planId) : null;
        const revenue = plan ? Number(plan.monthlyPrice) : 0;
        const cost = plan ? Number(plan.costPerUser) : 0;
        const partner = allPartners.find((p) => p.id === customer.partnerId);
        const commissionRate = partner ? Number(partner.commissionRate) / 100 : 0;
        const commission = revenue * commissionRate;
        totalCommissions += commission;
        const profit = revenue - cost - commission;
        perUser.push({
          userId: customer.id,
          userName: `${customer.firstName} ${customer.lastName}`,
          revenue, cost, commission, profit,
          partnerName: partner?.companyName || "Direct",
        });
      }

      const avgCommissionPerUser = customers.length > 0 ? totalCommissions / customers.length : 0;
      const avgRevenuePerUser = perUser.length > 0 ? perUser.reduce((s, u) => s + u.revenue, 0) / perUser.length : 0;
      const avgProfitPerUser = perUser.length > 0 ? perUser.reduce((s, u) => s + u.profit, 0) / perUser.length : 0;

      const chartData = allPartners.map((p) => ({
        partner: p.companyName,
        commission: perUser.filter((u) => u.partnerName === p.companyName).reduce((s, u) => s + u.commission, 0),
      }));

      res.json({
        stats: { totalCommissions, avgCommissionPerUser, avgRevenuePerUser, avgProfitPerUser },
        perUser: perUser.slice(0, 20),
        chartData,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Reports
  app.get("/api/reports", requireAuth, async (req, res) => {
    try {
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      const allCustomers = await storage.getCustomers();
      const allPartners = await storage.getPartners();
      const allPaymentsRaw = await storage.getPayments();
      const allPlans = await storage.getPlans();
      const usageRecords_all_raw = await storage.getUsageRecords();

      const customers = impersonatedPartnerId
        ? allCustomers.filter((c) => c.partnerId === impersonatedPartnerId)
        : allCustomers;
      const customerIds = new Set(customers.map((c) => c.id));

      const allPayments = impersonatedPartnerId
        ? allPaymentsRaw.filter((p) => customerIds.has(p.userId))
        : allPaymentsRaw;
      const usageRecords_all = impersonatedPartnerId
        ? usageRecords_all_raw.filter((u) => customerIds.has(u.userId))
        : usageRecords_all_raw;

      const completedPayments = allPayments.filter((p) => p.status === "completed");
      const totalRevenue = completedPayments.reduce((s, p) => s + Number(p.amount), 0);
      const totalCost = usageRecords_all.reduce((s, r) => s + Number(r.totalCost), 0);
      const netProfit = totalRevenue - totalCost;
      const margin = totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

      const chartData = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((label) => ({
        label,
        revenue: Math.round(totalRevenue * (0.6 + Math.random() * 0.8) / 6),
        cost: Math.round(totalCost * (0.6 + Math.random() * 0.8) / 6),
        commission: Math.round(totalRevenue * 0.1 * (0.6 + Math.random() * 0.8) / 6),
      }));

      const reportPartners = impersonatedPartnerId
        ? allPartners.filter((p) => p.id === impersonatedPartnerId)
        : allPartners;

      const details = (req.query.level === "partner" ? reportPartners : customers).map((item: any) => ({
        name: item.companyName || `${item.firstName} ${item.lastName}`,
        customerCount: item.companyName ? customers.filter((c) => c.partnerId === item.id).length : undefined,
        revenue: Math.round(totalRevenue / Math.max(customers.length, 1) * (0.5 + Math.random())),
        cost: Math.round(totalCost / Math.max(customers.length, 1) * (0.5 + Math.random())),
        commission: Math.round(totalRevenue * 0.1 / Math.max(customers.length, 1)),
        profit: Math.round((totalRevenue - totalCost) / Math.max(customers.length, 1) * (0.5 + Math.random())),
        margin: Math.round(margin * (0.8 + Math.random() * 0.4)),
      })).slice(0, 20);

      res.json({ totalRevenue, totalCost, netProfit, margin, chartData, details });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Countries
  app.get("/api/countries", async (req, res) => {
    try {
      res.json(await storage.getCountries());
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/countries/summary", requireAuth, async (req, res) => {
    try {
      const allCountries = await storage.getCountries();
      const allCustomers = await storage.getCustomers();
      const allPartners = await storage.getPartners();
      const allPlans = await storage.getPlans();
      const allPayments = await storage.getPayments();
      const completedPayments = allPayments.filter((p) => p.status === "completed");

      const customersByCountry = allCustomers.reduce((acc, c) => {
        const cc = c.countryCode || "GB";
        acc[cc] = (acc[cc] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const partnersByCountry = allPartners.reduce((acc, p) => {
        const cc = p.countryCode || "GB";
        acc[cc] = (acc[cc] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const plansByCountry = allPlans.reduce((acc, p) => {
        const cc = p.countryCode || "GB";
        acc[cc] = (acc[cc] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const customerIdToCountry: Record<string, string> = {};
      allCustomers.forEach((c) => { customerIdToCountry[c.id] = c.countryCode || "GB"; });

      const revenueByCountry = completedPayments.reduce((acc, p) => {
        const cc = customerIdToCountry[p.userId] || "GB";
        acc[cc] = (acc[cc] || 0) + Number(p.amount);
        return acc;
      }, {} as Record<string, number>);

      const summaries = allCountries.map((country) => ({
        ...country,
        customerCount: customersByCountry[country.code] || 0,
        partnerCount: partnersByCountry[country.code] || 0,
        planCount: plansByCountry[country.code] || 0,
        revenue: revenueByCountry[country.code] || 0,
      }));

      res.json(summaries);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/countries/:code", requireAuth, async (req, res) => {
    try {
      const country = await storage.getCountryByCode(String(req.params.code).toUpperCase());
      if (!country) return res.status(404).json({ message: "Country not found" });
      res.json(country);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/countries", requireAuth, requireAdmin, async (req, res) => {
    try {
      const country = await storage.createCountry(req.body);
      res.json(country);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/countries/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const country = await storage.updateCountry(String(req.params.id), req.body);
      res.json(country);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Order Sources CRUD
  app.get("/api/order-sources", requireAuth, async (req, res) => {
    try {
      const sources = await storage.getOrderSources();
      res.json(sources);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/order-sources", requireAuth, requireAdmin, async (req, res) => {
    try {
      const source = await storage.createOrderSource(req.body);
      res.json(source);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/order-sources/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const source = await storage.updateOrderSource(String(req.params.id), req.body);
      res.json(source);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/order-sources/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      await storage.deleteOrderSource(String(req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Order Pipeline Stages CRUD
  app.get("/api/pipeline-stages", requireAuth, async (req, res) => {
    try {
      const stages = await storage.getOrderPipelineStages();
      res.json(stages);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/pipeline-stages", requireAuth, requireAdmin, async (req, res) => {
    try {
      const stage = await storage.createOrderPipelineStage(req.body);
      res.json(stage);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/pipeline-stages/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const stage = await storage.updateOrderPipelineStage(String(req.params.id), req.body);
      res.json(stage);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/pipeline-stages/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      await storage.deleteOrderPipelineStage(String(req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/dashboard/stats/:countryCode", requireAuth, async (req, res) => {
    try {
      const countryCode = String(req.params.countryCode).toUpperCase();
      const country = await storage.getCountryByCode(countryCode);
      if (!country) return res.status(404).json({ message: "Country not found" });

      const customers = await storage.getCustomers(countryCode);
      const allPayments = await storage.getPaymentsByCountry(countryCode);
      const allPlans = await storage.getPlans(countryCode);
      const allUsage = await storage.getUsageRecordsByCountry(countryCode);
      const allPartners = await storage.getPartners(countryCode);
      const allKyc = await storage.getKycRecords(countryCode);

      const activeCustomers = customers.filter((c) => c.isActive).length;
      const completedPayments = allPayments.filter((p) => p.status === "completed");
      const monthlyRevenue = completedPayments.reduce((s, p) => s + Number(p.amount), 0);
      const totalUsageCost = allUsage.reduce((s, u) => s + Number(u.totalCost), 0);
      const activeSims = customers.length;
      const pendingKyc = allKyc.filter((k) => k.status === "pending" || k.status === "submitted").length;
      const profitMargin = monthlyRevenue > 0 ? Math.round(((monthlyRevenue - totalUsageCost) / monthlyRevenue) * 100) : 0;
      const arpu = customers.length > 0 ? monthlyRevenue / customers.length : 0;
      const unpaidInvoices = allPayments.filter((p) => p.status === "pending").length;
      const unpaidAmount = allPayments.filter((p) => p.status === "pending").reduce((s, p) => s + Number(p.amount), 0);
      const reconciledPayments = allPayments.filter((p) => p.reconciled).length;
      const reconciliationRate = allPayments.length > 0 ? Math.round((reconciledPayments / allPayments.length) * 100) : 0;

      const currencyMap: Record<string, string> = { GB: "£", US: "$", AU: "A$", IN: "₹" };
      const currencySymbol = country.currencySymbol || currencyMap[countryCode] || "$";

      const revenueChart = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"].map((month) => ({
        month,
        revenue: Math.round(monthlyRevenue * (0.6 + Math.random() * 0.8)),
        cost: Math.round(totalUsageCost * (0.6 + Math.random() * 0.8)),
      }));

      const dailyUsage = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => ({
        day,
        data: Math.round(100 + Math.random() * 500),
        voice: Math.round(30 + Math.random() * 120),
      }));

      res.json({
        country: { code: country.code, name: country.name, currency: country.currency, currencySymbol, taxEngine: country.taxEngine, taxRate: country.taxRate },
        totalCustomers: customers.length,
        activeCustomers,
        monthlyRevenue,
        totalUsageCost,
        activeSims,
        pendingKyc,
        profitMargin,
        arpu,
        unpaidInvoices,
        unpaidAmount,
        reconciledPayments,
        totalPayments: allPayments.length,
        reconciliationRate,
        totalPartners: allPartners.length,
        totalPlans: allPlans.length,
        currencySymbol,
        revenueChart,
        dailyUsage,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // User Management (admin only)
  app.get("/api/users", requireAuth, requireAdmin, async (req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      const allPartners = await storage.getPartners();
      const enriched = allUsers.map((u) => {
        const partner = allPartners.find((p) => p.userId === u.id);
        return { ...u, password: undefined, partnerName: partner?.companyName || null };
      });
      res.json(enriched);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/users/:id/role", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { role } = req.body;
      if (!["admin", "partner", "customer"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      const targetUser = await storage.getUser(req.params.id);
      if (!targetUser) return res.status(404).json({ message: "User not found" });
      if (targetUser.id === (req.session as any).userId) {
        return res.status(400).json({ message: "Cannot change your own role" });
      }
      const updated = await storage.updateUser(req.params.id, { role });
      res.json({ ...updated, password: undefined });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/users/:id/status", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { isActive } = req.body;
      const targetUser = await storage.getUser(req.params.id);
      if (!targetUser) return res.status(404).json({ message: "User not found" });
      if (targetUser.id === (req.session as any).userId) {
        return res.status(400).json({ message: "Cannot deactivate your own account" });
      }
      const updated = await storage.updateUser(req.params.id, { isActive: !!isActive });
      res.json({ ...updated, password: undefined });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Partner API Key Management ---
  function generateApiKey(): string {
    return "mvno_" + randomBytes(32).toString("hex");
  }

  function hashApiKey(key: string): string {
    return createHash("sha256").update(key).digest("hex");
  }

  app.patch("/api/partners/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { companyName, contactEmail, contactPhone, commissionRate, tier, apiEnabled, webhookUrl, logoUrl, colorTheme } = req.body;
      const data: any = {};
      if (companyName !== undefined) data.companyName = companyName;
      if (contactEmail !== undefined) data.contactEmail = contactEmail;
      if (contactPhone !== undefined) data.contactPhone = contactPhone;
      if (commissionRate !== undefined) data.commissionRate = commissionRate;
      if (tier !== undefined) data.tier = tier;
      if (apiEnabled !== undefined) data.apiEnabled = apiEnabled;
      if (webhookUrl !== undefined) data.webhookUrl = webhookUrl;
      if (logoUrl !== undefined) data.logoUrl = logoUrl;
      if (colorTheme !== undefined) data.colorTheme = colorTheme;
      const partner = await storage.updatePartner(req.params.id, data);
      res.json(partner);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/partners/:id/logo", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { objectPath } = req.body;
      if (!objectPath) return res.status(400).json({ message: "objectPath required" });
      const { ObjectStorageService } = await import("./replit_integrations/object_storage/objectStorage");
      const objectStorageService = new ObjectStorageService();
      const normalizedPath = await objectStorageService.trySetObjectEntityAclPolicy(objectPath, {
        visibility: "public",
      });
      const partner = await storage.updatePartner(req.params.id, { logoUrl: normalizedPath });
      res.json(partner);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // Affiliate routes
  function generateAffiliateCode(): string {
    return randomBytes(6).toString("base64url").substring(0, 8).toUpperCase();
  }

  app.get("/api/affiliates/summary", requireAuth, requireAdmin, async (req, res) => {
    try {
      const allPartners = await storage.getPartners();
      const allReferrals = await storage.getAffiliateReferrals();
      const totalPartners = allPartners.filter(p => p.affiliateCode).length;
      const totalClicks = allReferrals.length;
      const totalSignups = allReferrals.filter(r => r.status === "signed_up" || r.status === "subscribed" || r.status === "converted").length;
      const totalConversions = allReferrals.filter(r => r.status === "converted").length;
      const totalRevenue = allReferrals.reduce((sum, r) => sum + parseFloat(r.attributedRevenue || "0"), 0);
      const totalCommissions = allReferrals.reduce((sum, r) => sum + parseFloat(r.commissionEarned || "0"), 0);
      const conversionRate = totalClicks > 0 ? ((totalConversions / totalClicks) * 100).toFixed(1) : "0.0";

      const partnerAffiliates = allPartners
        .filter(p => p.affiliateCode)
        .map(p => {
          const partnerRefs = allReferrals.filter(r => r.partnerId === p.id);
          return {
            partnerId: p.id,
            companyName: p.companyName,
            affiliateCode: p.affiliateCode,
            tier: p.tier,
            isActive: p.isActive,
            logoUrl: p.logoUrl,
            colorTheme: p.colorTheme,
            clicks: partnerRefs.length,
            signups: partnerRefs.filter(r => r.status === "signed_up" || r.status === "subscribed" || r.status === "converted").length,
            conversions: partnerRefs.filter(r => r.status === "converted").length,
            revenue: partnerRefs.reduce((s, r) => s + parseFloat(r.attributedRevenue || "0"), 0).toFixed(2),
            commissions: partnerRefs.reduce((s, r) => s + parseFloat(r.commissionEarned || "0"), 0).toFixed(2),
          };
        });

      res.json({
        summary: { totalPartners, totalClicks, totalSignups, totalConversions, conversionRate, totalRevenue: totalRevenue.toFixed(2), totalCommissions: totalCommissions.toFixed(2) },
        partners: partnerAffiliates,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/affiliates/:partnerId/referrals", requireAuth, requireAdmin, async (req, res) => {
    try {
      const referrals = await storage.getAffiliateReferrals(req.params.partnerId);
      res.json(referrals);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/affiliates/generate-code/:partnerId", requireAuth, requireAdmin, async (req, res) => {
    try {
      const partner = await storage.getPartner(req.params.partnerId);
      if (!partner) return res.status(404).json({ message: "Partner not found" });
      let code = generateAffiliateCode();
      let existing = await storage.getPartnerByAffiliateCode(code);
      let attempts = 0;
      while (existing && attempts < 10) {
        code = generateAffiliateCode();
        existing = await storage.getPartnerByAffiliateCode(code);
        attempts++;
      }
      const updated = await storage.updatePartner(req.params.partnerId, { affiliateCode: code });
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/affiliates/track", async (req, res) => {
    try {
      const { code, email } = req.body;
      if (!code) return res.status(400).json({ message: "Affiliate code required" });
      const partner = await storage.getPartnerByAffiliateCode(code);
      if (!partner) return res.status(404).json({ message: "Invalid affiliate code" });
      const referral = await storage.createAffiliateReferral({
        partnerId: partner.id,
        affiliateCode: code,
        referredEmail: email || null,
        status: "clicked",
        ipAddress: (req.headers["x-forwarded-for"] as string) || req.socket.remoteAddress || null,
        userAgent: req.headers["user-agent"] || null,
      });
      res.json(referral);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/affiliates/referrals/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { status, referredUserId, referredEmail, attributedRevenue, commissionEarned } = req.body;
      const data: any = {};
      if (status) data.status = status;
      if (referredUserId) data.referredUserId = referredUserId;
      if (referredEmail) data.referredEmail = referredEmail;
      if (attributedRevenue !== undefined) data.attributedRevenue = attributedRevenue;
      if (commissionEarned !== undefined) data.commissionEarned = commissionEarned;
      if (status === "converted") data.convertedAt = new Date();
      const referral = await storage.updateAffiliateReferral(req.params.id, data);
      res.json(referral);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/partners/:id/api-keys", requireAuth, async (req, res) => {
    try {
      const keys = await storage.getPartnerApiKeys(req.params.id);
      res.json(keys.map(k => ({ ...k, keyHash: undefined })));
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/partners/:id/api-keys", requireAuth, async (req, res) => {
    try {
      const partner = await storage.getPartner(req.params.id);
      if (!partner) return res.status(404).json({ message: "Partner not found" });
      if (!partner.apiEnabled) return res.status(400).json({ message: "API access is not enabled for this partner" });

      const rawKey = generateApiKey();
      const keyHash = hashApiKey(rawKey);
      const keyPrefix = rawKey.substring(0, 12);
      const label = req.body.label || "Default";

      await storage.createPartnerApiKey({ partnerId: req.params.id, keyHash, keyPrefix, label, isActive: true });
      res.json({ key: rawKey, prefix: keyPrefix, label, message: "Store this key securely. It will not be shown again." });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/partner-api-keys/:id", requireAuth, async (req, res) => {
    try {
      const { isActive, label } = req.body;
      const data: any = {};
      if (isActive !== undefined) data.isActive = isActive;
      if (label !== undefined) data.label = label;
      const key = await storage.updatePartnerApiKey(req.params.id, data);
      res.json({ ...key, keyHash: undefined });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/partner-api-keys/:id", requireAuth, async (req, res) => {
    try {
      await storage.deletePartnerApiKey(req.params.id);
      res.json({ message: "API key deleted" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Partner API Middleware (for external API calls) ---
  async function authenticateApiKey(req: Request, res: Response, next: NextFunction) {
    const authHeader = req.headers["x-api-key"] || req.headers["authorization"];
    if (!authHeader) return res.status(401).json({ message: "API key required" });

    const apiKey = String(authHeader).replace(/^Bearer\s+/i, "");
    const keyHash = hashApiKey(apiKey);
    const keyRecord = await storage.getPartnerApiKeyByHash(keyHash);

    if (!keyRecord || !keyRecord.isActive) {
      return res.status(401).json({ message: "Invalid or inactive API key" });
    }

    const partner = await storage.getPartner(keyRecord.partnerId);
    if (!partner || !partner.apiEnabled || !partner.isActive) {
      return res.status(403).json({ message: "Partner API access disabled" });
    }

    await storage.updatePartnerApiKey(keyRecord.id, { lastUsedAt: new Date() });
    (req as any).partnerId = partner.id;
    (req as any).partner = partner;
    next();
  }

  // --- Partner Sub-User Management ---
  app.get("/api/partners/:id/sub-users", requireAuth, async (req, res) => {
    try {
      const subs = await storage.getPartnerSubUsers(req.params.id);
      const userDetails = await Promise.all(subs.map(async (s) => {
        const user = await storage.getUser(s.userId);
        return { ...s, userName: user ? `${user.firstName} ${user.lastName}` : "Unknown", email: user?.email || "" };
      }));
      res.json(userDetails);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/partners/:id/sub-users", requireAuth, async (req, res) => {
    try {
      const { email, subRole, firstName, lastName } = req.body;
      const partner = await storage.getPartner(req.params.id);
      if (!partner) return res.status(404).json({ message: "Partner not found" });

      let user = await storage.getUserByEmail(email);
      if (!user) {
        const username = email.split("@")[0] + "_" + randomBytes(4).toString("hex");
        user = await storage.createUser({
          username, email,
          password: await hashPassword("subuser123"),
          firstName: firstName || "", lastName: lastName || "",
          role: "partner", isActive: true,
          countryCode: partner.countryCode || "GB",
          currency: "GBP",
          parentPartnerId: partner.id,
        });
      } else {
        await storage.updateUser(user.id, { parentPartnerId: partner.id });
      }

      const sub = await storage.createPartnerSubUser({
        partnerId: req.params.id, userId: user.id, subRole: subRole || "viewer", isActive: true,
      });
      res.json({ ...sub, userName: `${user.firstName} ${user.lastName}`, email: user.email });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/partner-sub-users/:id", requireAuth, async (req, res) => {
    try {
      const { subRole, isActive } = req.body;
      const data: any = {};
      if (subRole !== undefined) data.subRole = subRole;
      if (isActive !== undefined) data.isActive = isActive;
      const sub = await storage.updatePartnerSubUser(req.params.id, data);
      res.json(sub);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete("/api/partner-sub-users/:id", requireAuth, async (req, res) => {
    try {
      await storage.deletePartnerSubUser(req.params.id);
      res.json({ message: "Sub-user removed" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Payment Links ---
  app.get("/api/partners/:id/payment-links", requireAuth, async (req, res) => {
    try {
      const links = await storage.getPaymentLinks(req.params.id);
      res.json(links);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/partners/:id/payment-links", requireAuth, async (req, res) => {
    try {
      const { customerId, customerEmail, amount, currency, description, expiresInDays } = req.body;
      const token = randomBytes(24).toString("hex");
      const expiresAt = expiresInDays ? new Date(Date.now() + expiresInDays * 86400000) : new Date(Date.now() + 7 * 86400000);

      const link = await storage.createPaymentLink({
        partnerId: req.params.id,
        customerId: customerId || null,
        customerEmail: customerEmail || null,
        amount: String(amount),
        currency: currency || "GBP",
        description: description || null,
        token,
        status: "active",
        expiresAt,
      });
      res.json({ ...link, paymentUrl: `/pay/${token}` });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/payment-links/:id", requireAuth, async (req, res) => {
    try {
      const { status } = req.body;
      const link = await storage.updatePaymentLink(req.params.id, { status });
      res.json(link);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/pay/:token", async (req, res) => {
    try {
      const link = await storage.getPaymentLinkByToken(req.params.token);
      if (!link) return res.status(404).json({ message: "Payment link not found" });
      if (link.status !== "active") return res.status(400).json({ message: `Payment link is ${link.status}` });
      if (link.expiresAt && new Date(link.expiresAt) < new Date()) {
        await storage.updatePaymentLink(link.id, { status: "expired" });
        return res.status(400).json({ message: "Payment link has expired" });
      }
      const partner = await storage.getPartner(link.partnerId);
      res.json({ ...link, partnerName: partner?.companyName || "Unknown" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/pay/:token", async (req, res) => {
    try {
      const link = await storage.getPaymentLinkByToken(req.params.token);
      if (!link) return res.status(404).json({ message: "Payment link not found" });
      if (link.status !== "active") return res.status(400).json({ message: `Payment link is ${link.status}` });

      const payment = await storage.createPayment({
        userId: link.customerId || (req.session as any).userId || "",
        amount: link.amount,
        currency: link.currency,
        status: "completed",
        paymentMethod: "payment_link",
        description: link.description || "Payment via link",
        transactionRef: `PL-${link.token.substring(0, 8)}`,
        paidAt: new Date(),
        paymentLinkId: link.id,
        paidByPartnerId: null,
      });

      await storage.updatePaymentLink(link.id, { status: "paid", paidAt: new Date() });
      res.json(payment);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Partner Pay on Behalf ---
  app.post("/api/partners/:id/pay-on-behalf", requireAuth, async (req, res) => {
    try {
      const { customerId, amount, currency, description } = req.body;
      const partner = await storage.getPartner(req.params.id);
      if (!partner) return res.status(404).json({ message: "Partner not found" });

      const payment = await storage.createPayment({
        userId: customerId,
        amount: String(amount),
        currency: currency || "GBP",
        status: "completed",
        paymentMethod: "partner_payment",
        description: description || `Payment by ${partner.companyName}`,
        transactionRef: `PP-${randomBytes(6).toString("hex")}`,
        paidAt: new Date(),
        paidByPartnerId: partner.id,
        paymentLinkId: null,
      });
      res.json(payment);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Partner Profile ---
  app.get("/api/partner/profile", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).userRole;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      let partner;
      if (impersonatedPartnerId) {
        partner = await storage.getPartner(impersonatedPartnerId);
      } else if (userRole === "partner") {
        partner = await storage.getPartnerByUserId(userId);
      } else {
        return res.status(403).json({ message: "Not a partner" });
      }
      if (!partner) return res.status(404).json({ message: "Partner not found" });
      res.json(partner);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch("/api/partner/profile", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).userRole;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      let partnerId: string | undefined;
      if (impersonatedPartnerId) {
        partnerId = impersonatedPartnerId;
      } else if (userRole === "partner") {
        const partner = await storage.getPartnerByUserId(userId);
        partnerId = partner?.id;
      }
      if (!partnerId) return res.status(403).json({ message: "Not a partner" });
      const allowedFields = [
        "addressLine1", "addressLine2", "city", "state", "postalCode", "addressCountry",
        "taxId", "taxRegNo",
        "bankName", "bankAccountName", "bankAccountNumber", "bankSortCode", "bankSwift", "bankIban",
        "contractStart", "contractEnd", "contactPhone",
      ];
      const sanitized: Record<string, any> = {};
      for (const key of allowedFields) {
        if (req.body[key] !== undefined) sanitized[key] = req.body[key];
      }
      const updated = await storage.updatePartner(partnerId, sanitized);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/partner/documents", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).userRole;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      let partnerId: string | undefined;
      if (impersonatedPartnerId) {
        partnerId = impersonatedPartnerId;
      } else if (userRole === "partner") {
        const partner = await storage.getPartnerByUserId(userId);
        partnerId = partner?.id;
      }
      if (!partnerId) return res.status(403).json({ message: "Not a partner" });
      const category = req.query.category as string | undefined;
      const docs = await storage.getPartnerDocuments(partnerId, category);
      res.json(docs);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/partner/documents", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const userRole = (req.session as any).userRole;
      const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
      let partnerId: string | undefined;
      if (impersonatedPartnerId) {
        partnerId = impersonatedPartnerId;
      } else if (userRole === "partner") {
        const partner = await storage.getPartnerByUserId(userId);
        partnerId = partner?.id;
      }
      if (!partnerId) return res.status(403).json({ message: "Not a partner" });
      const doc = await storage.createPartnerDocument({ ...req.body, partnerId, uploadedBy: userId });
      res.status(201).json(doc);
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Public Referral Page ---
  app.get("/api/refer/:code", async (req, res) => {
    try {
      const partner = await storage.getPartnerByAffiliateCode(req.params.code);
      if (!partner) return res.status(404).json({ message: "Invalid referral code" });
      res.json({
        partnerName: partner.companyName,
        affiliateCode: partner.affiliateCode,
        logoUrl: partner.logoUrl,
        colorTheme: partner.colorTheme,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/refer/:code/submit", async (req, res) => {
    try {
      const partner = await storage.getPartnerByAffiliateCode(req.params.code);
      if (!partner) return res.status(404).json({ message: "Invalid referral code" });
      const { firstName, lastName, email, phone, documentType, documentNumber, dateOfBirth, addressLine1, city, postalCode, country } = req.body;
      const referral = await storage.createAffiliateReferral({
        partnerId: partner.id,
        affiliateCode: partner.affiliateCode!,
        referredEmail: email || null,
        status: "signed_up",
        ipAddress: req.ip || null,
        userAgent: req.headers["user-agent"] || null,
      });
      res.json({ message: "Application submitted successfully", referralId: referral.id });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Admin Impersonation ---
  app.post("/api/admin/impersonate/:partnerId", requireAuth, requireAdmin, async (req, res) => {
    try {
      const partner = await storage.getPartner(req.params.partnerId);
      if (!partner) return res.status(404).json({ message: "Partner not found" });
      (req.session as any).impersonatedPartnerId = partner.id;
      (req.session as any).impersonatedPartnerName = partner.companyName;
      (req.session as any).originalRole = (req.session as any).userRole;
      res.json({ message: `Now viewing as ${partner.companyName}`, partnerId: partner.id, partnerName: partner.companyName });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/admin/exit-impersonation", requireAuth, async (req, res) => {
    try {
      delete (req.session as any).impersonatedPartnerId;
      delete (req.session as any).impersonatedPartnerName;
      delete (req.session as any).originalRole;
      res.json({ message: "Exited partner mode" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get("/api/admin/impersonation-status", requireAuth, async (req, res) => {
    const impersonatedPartnerId = (req.session as any).impersonatedPartnerId;
    const impersonatedPartnerName = (req.session as any).impersonatedPartnerName;
    res.json({
      isImpersonating: !!impersonatedPartnerId,
      partnerId: impersonatedPartnerId || null,
      partnerName: impersonatedPartnerName || null,
    });
  });

  // --- External Partner REST API ---
  app.get("/api/v1/partner/me", async (req, res) => {
    const apiKey = String(req.headers["x-api-key"] || "");
    if (!apiKey) return res.status(401).json({ message: "API key required" });
    const keyHash = hashApiKey(apiKey);
    const keyRecord = await storage.getPartnerApiKeyByHash(keyHash);
    if (!keyRecord || !keyRecord.isActive) return res.status(401).json({ message: "Invalid API key" });
    const partner = await storage.getPartner(keyRecord.partnerId);
    if (!partner || !partner.apiEnabled) return res.status(403).json({ message: "API access disabled" });
    await storage.updatePartnerApiKey(keyRecord.id, { lastUsedAt: new Date() });
    res.json({ id: partner.id, companyName: partner.companyName, tier: partner.tier, isActive: partner.isActive });
  });

  app.get("/api/v1/partner/customers", async (req, res) => {
    const apiKey = String(req.headers["x-api-key"] || "");
    if (!apiKey) return res.status(401).json({ message: "API key required" });
    const keyHash = hashApiKey(apiKey);
    const keyRecord = await storage.getPartnerApiKeyByHash(keyHash);
    if (!keyRecord || !keyRecord.isActive) return res.status(401).json({ message: "Invalid API key" });
    const partner = await storage.getPartner(keyRecord.partnerId);
    if (!partner || !partner.apiEnabled) return res.status(403).json({ message: "API access disabled" });
    await storage.updatePartnerApiKey(keyRecord.id, { lastUsedAt: new Date() });
    const customers = await storage.getCustomersByPartner(partner.id);
    res.json(customers.map(c => ({ id: c.id, firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone, isActive: c.isActive })));
  });

  app.get("/api/v1/partner/plans", async (req, res) => {
    const apiKey = String(req.headers["x-api-key"] || "");
    if (!apiKey) return res.status(401).json({ message: "API key required" });
    const keyHash = hashApiKey(apiKey);
    const keyRecord = await storage.getPartnerApiKeyByHash(keyHash);
    if (!keyRecord || !keyRecord.isActive) return res.status(401).json({ message: "Invalid API key" });
    const partner = await storage.getPartner(keyRecord.partnerId);
    if (!partner || !partner.apiEnabled) return res.status(403).json({ message: "API access disabled" });
    const plans = await storage.getPlans(partner.countryCode || undefined);
    res.json(plans);
  });

  // CMS Routes
  app.get("/api/cms/pages", requireAuth, async (req, res) => {
    const channel = req.query.channel as string | undefined;
    const pages = await storage.getCmsPages(channel);
    res.json(pages);
  });

  app.get("/api/cms/pages/:id", requireAuth, async (req, res) => {
    const page = await storage.getCmsPage(req.params.id);
    if (!page) return res.status(404).json({ message: "Page not found" });
    res.json(page);
  });

  app.post("/api/cms/pages", requireAdmin, async (req, res) => {
    const page = await storage.createCmsPage(req.body);
    res.status(201).json(page);
  });

  app.patch("/api/cms/pages/:id", requireAdmin, async (req, res) => {
    const page = await storage.updateCmsPage(req.params.id, req.body);
    res.json(page);
  });

  app.delete("/api/cms/pages/:id", requireAdmin, async (req, res) => {
    await storage.deleteCmsPage(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/cms/pages/:id/versions", requireAuth, async (req, res) => {
    const versions = await storage.getCmsVersions(req.params.id);
    res.json(versions);
  });

  app.post("/api/cms/pages/:id/deploy/:env", requireAdmin, async (req, res) => {
    const { id, env } = req.params;
    if (!["test", "production"].includes(env)) return res.status(400).json({ message: "Invalid environment" });
    const page = await storage.getCmsPage(id);
    if (!page) return res.status(404).json({ message: "Page not found" });

    if (env === "production" && !page.testContent) {
      return res.status(400).json({ message: "Must deploy to Test environment first before promoting to Production" });
    }
    const contentToDeploy = env === "test" ? page.draftContent : page.testContent;
    const existingVersions = await storage.getCmsVersions(id);
    const envVersions = existingVersions.filter((v: any) => v.environment === env);
    const nextVersionNum = envVersions.length > 0 ? Math.max(...envVersions.map((v: any) => v.versionNumber)) + 1 : 1;

    await storage.createCmsVersion({
      pageId: id,
      versionNumber: nextVersionNum,
      content: contentToDeploy as any,
      environment: env as any,
      deployedBy: (req as any).user?.id || null,
      note: req.body.note || `Deployed to ${env} v${nextVersionNum}`,
    });

    await storage.deleteOldCmsVersions(id, env, 5);

    const updateData: any = {};
    if (env === "test") {
      updateData.testContent = contentToDeploy;
      updateData.testVersion = nextVersionNum;
      updateData.testDeployedAt = new Date();
    } else {
      updateData.productionContent = contentToDeploy;
      updateData.productionVersion = nextVersionNum;
      updateData.productionDeployedAt = new Date();
    }

    const updated = await storage.updateCmsPage(id, updateData);
    res.json({ page: updated, version: nextVersionNum, environment: env });
  });

  app.post("/api/cms/pages/:id/restore/:versionId", requireAdmin, async (req, res) => {
    const { id, versionId } = req.params;
    const page = await storage.getCmsPage(id);
    if (!page) return res.status(404).json({ message: "Page not found" });
    const versions = await storage.getCmsVersions(id);
    const version = versions.find((v: any) => v.id === versionId);
    if (!version) return res.status(404).json({ message: "Version not found" });
    const updated = await storage.updateCmsPage(id, { draftContent: version.content as any });
    res.json(updated);
  });

  app.get("/api/cms/preview/:id", requireAuth, async (req, res) => {
    const page = await storage.getCmsPage(req.params.id);
    if (!page) return res.status(404).send("Page not found");
    const env = (req.query.env as string) || "draft";
    let content: any = page.draftContent;
    if (env === "test") content = page.testContent || page.draftContent;
    if (env === "production") content = page.productionContent || page.testContent || page.draftContent;

    if (typeof content === "string") {
      try { content = JSON.parse(content); } catch { content = {}; }
    }

    let blocks: any[] = content?.blocks || [];
    if (blocks.length === 0 && content && typeof content === "object") {
      if (content.title || content.subtitle || content.ctaText) {
        blocks.push({ type: "hero", title: content.title || "", subtitle: content.subtitle || "", ctaText: content.ctaText || "", ctaLink: content.ctaLink || "", bgColor: "#1e40af" });
      }
      if (content.body && !content.showContactForm) {
        blocks.push({ type: "text", title: content.title || "", body: content.body || "", lastUpdated: content.lastUpdated || "" });
      }
      if (content.sections) {
        for (const section of content.sections) {
          if (section.type === "features") blocks.push({ type: "features", title: section.title || "", items: section.items || [] });
          if (section.type === "stats") blocks.push({ type: "stats", items: section.items || [] });
        }
      }
      if (content.showPlansGrid) blocks.push({ type: "plans", title: content.title || "", subtitle: content.subtitle || "", showPlansGrid: true, footnote: content.footnote || "" });
      if (content.showContactForm || content.email) blocks.push({ type: "contact", title: content.title || "", email: content.email || "", phone: content.phone || "", address: content.address || "", showContactForm: content.showContactForm || false });
      if (content.items && content.items[0]?.q) blocks.push({ type: "faq", title: content.title || "", items: content.items });
    }
    const envLabel = env === "production" ? "Production" : env === "test" ? "Test" : "Draft";

    function renderBlock(block: any): string {
      switch (block.type) {
        case "hero":
          return `<div style="background:${block.bgColor || '#1e40af'};color:#fff;padding:60px 40px;text-align:center">
            <h1 style="font-size:2.5rem;font-weight:700;margin:0 0 12px">${esc(block.title)}</h1>
            <p style="font-size:1.1rem;opacity:.9;margin:0 0 24px">${esc(block.subtitle || '')}</p>
            ${block.ctaText ? `<a href="${esc(block.ctaLink || '#')}" style="display:inline-block;background:#fff;color:#000;padding:10px 28px;border-radius:6px;text-decoration:none;font-weight:600">${esc(block.ctaText)}</a>` : ''}
          </div>`;
        case "features":
          return `<div style="padding:40px;max-width:900px;margin:0 auto">
            ${block.title ? `<h2 style="font-size:1.5rem;font-weight:600;text-align:center;margin:0 0 24px">${esc(block.title)}</h2>` : ''}
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px">
              ${(block.items || []).map((item: string) => `<div style="padding:16px;background:#f8fafc;border-radius:8px;display:flex;align-items:center;gap:10px"><span style="color:#2563eb;font-size:1.2rem">&#10003;</span><span>${esc(item)}</span></div>`).join('')}
            </div>
          </div>`;
        case "stats":
          return `<div style="padding:40px;background:#f8fafc;text-align:center">
            <div style="display:flex;justify-content:center;gap:48px;flex-wrap:wrap">
              ${(block.items || []).map((item: any) => `<div><div style="font-size:2rem;font-weight:700;color:#1e40af">${esc(item.value)}</div><div style="color:#64748b;font-size:.9rem">${esc(item.label)}</div></div>`).join('')}
            </div>
          </div>`;
        case "text":
          return `<div style="padding:40px;max-width:800px;margin:0 auto">
            ${block.title ? `<h2 style="font-size:1.5rem;font-weight:600;margin:0 0 16px">${esc(block.title)}</h2>` : ''}
            ${block.body ? `<p style="color:#475569;line-height:1.7">${esc(block.body)}</p>` : ''}
            ${block.lastUpdated ? `<p style="color:#94a3b8;font-size:.8rem;margin-top:12px">Last updated: ${esc(block.lastUpdated)}</p>` : ''}
          </div>`;
        case "faq":
          return `<div style="padding:40px;max-width:800px;margin:0 auto">
            ${block.title ? `<h2 style="font-size:1.5rem;font-weight:600;margin:0 0 24px">${esc(block.title)}</h2>` : ''}
            ${(block.items || []).map((item: any) => `<div style="border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin-bottom:12px"><div style="font-weight:600;margin-bottom:6px">${esc(item.q)}</div><div style="color:#64748b">${esc(item.a)}</div></div>`).join('')}
          </div>`;
        case "contact":
          return `<div style="padding:40px;max-width:600px;margin:0 auto">
            ${block.title ? `<h2 style="font-size:1.5rem;font-weight:600;margin:0 0 16px">${esc(block.title)}</h2>` : ''}
            <div style="margin-bottom:16px;color:#475569">
              ${block.email ? `<p style="margin:4px 0">${esc(block.email)}</p>` : ''}
              ${block.phone ? `<p style="margin:4px 0">${esc(block.phone)}</p>` : ''}
              ${block.address ? `<p style="margin:4px 0;color:#94a3b8">${esc(block.address)}</p>` : ''}
            </div>
            ${block.showContactForm ? `<div style="margin-top:24px"><input type="text" placeholder="Your Name" style="width:100%;padding:10px;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:10px;box-sizing:border-box"><input type="email" placeholder="Your Email" style="width:100%;padding:10px;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:10px;box-sizing:border-box"><textarea placeholder="Your Message" rows="4" style="width:100%;padding:10px;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:10px;box-sizing:border-box;resize:vertical"></textarea><button style="background:#1e40af;color:#fff;border:none;padding:10px 24px;border-radius:6px;cursor:pointer;font-weight:600">Send Message</button></div>` : ''}
          </div>`;
        case "plans":
          return `<div style="padding:40px;text-align:center">
            ${block.title ? `<h2 style="font-size:1.5rem;font-weight:600;margin:0 0 8px">${esc(block.title)}</h2>` : ''}
            ${block.subtitle ? `<p style="color:#64748b;margin:0 0 24px">${esc(block.subtitle)}</p>` : ''}
            ${block.showPlansGrid ? `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;max-width:700px;margin:0 auto">${["Basic","Standard","Premium"].map(n => `<div style="border:1px solid #e2e8f0;border-radius:8px;padding:24px"><h3 style="margin:0 0 8px">${n}</h3><p style="color:#64748b;font-size:.9rem">Dynamic pricing</p></div>`).join('')}</div>` : ''}
            ${block.footnote ? `<p style="color:#94a3b8;font-size:.8rem;margin-top:20px">${esc(block.footnote)}</p>` : ''}
          </div>`;
        case "cta":
          return `<div style="padding:48px 40px;background:linear-gradient(135deg,#1e40af,#7c3aed);text-align:center;color:#fff">
            <h2 style="font-size:1.8rem;font-weight:700;margin:0 0 8px">${esc(block.title || '')}</h2>
            <p style="opacity:.9;margin:0 0 20px">${esc(block.subtitle || '')}</p>
            ${block.ctaText ? `<a href="${esc(block.ctaLink || '#')}" style="display:inline-block;background:#fff;color:#1e40af;padding:12px 32px;border-radius:6px;text-decoration:none;font-weight:600">${esc(block.ctaText)}</a>` : ''}
          </div>`;
        default:
          return `<div style="padding:20px;color:#94a3b8">Block: ${esc(block.type)}</div>`;
      }
    }

    function esc(s: string): string {
      return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    const blocksHtml = blocks.map(renderBlock).join('');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(page.name)} — ${envLabel} Preview</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; }
    .env-bar { background: ${env === 'production' ? '#16a34a' : env === 'test' ? '#d97706' : '#6366f1'}; color: #fff; padding: 8px 20px; font-size: .85rem; display: flex; align-items: center; gap: 8px; }
    .env-bar span { font-weight: 600; }
    nav { background: #fff; border-bottom: 1px solid #e2e8f0; padding: 16px 40px; display: flex; align-items: center; justify-content: space-between; }
    nav .logo { font-weight: 700; font-size: 1.2rem; color: #1e40af; }
    nav .links { display: flex; gap: 24px; }
    nav .links a { text-decoration: none; color: #475569; font-size: .9rem; }
    footer { background: #1e293b; color: #94a3b8; padding: 32px 40px; text-align: center; font-size: .85rem; }
  </style>
</head>
<body>
  <div class="env-bar"><span>${envLabel} Preview</span> — ${esc(page.name)} (/${esc(page.slug)})</div>
  <nav><div class="logo">MVNO Network</div><div class="links"><a href="#">Home</a><a href="#">Plans</a><a href="#">About</a><a href="#">Contact</a></div></nav>
  <main>${blocksHtml || '<div style="padding:80px 40px;text-align:center;color:#94a3b8"><h2>No content blocks</h2><p>Add blocks in the visual editor to see them here.</p></div>'}</main>
  <footer>&copy; ${new Date().getFullYear()} MVNO Network. All rights reserved.</footer>
</body>
</html>`;
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  });

  app.post("/api/cms/seed", requireAdmin, async (req, res) => {
    const existing = await storage.getCmsPages();
    if (existing.length > 0) return res.json({ message: "CMS pages already seeded", count: existing.length });

    const defaultPages = [
      { name: "Home Page", slug: "home", channel: "website" as const, category: "landing", draftContent: { title: "Welcome to Our Network", subtitle: "Fast, reliable mobile service for everyone", heroImage: "", ctaText: "Get Started", ctaLink: "/plans", sections: [{ type: "features", title: "Why Choose Us", items: ["Nationwide 5G Coverage", "No Hidden Fees", "24/7 Customer Support", "Flexible Plans"] }, { type: "stats", items: [{ label: "Customers", value: "50K+" }, { label: "Countries", value: "5" }, { label: "Uptime", value: "99.9%" }] }] } },
      { name: "About Us", slug: "about", channel: "website" as const, category: "landing", draftContent: { title: "About Our Company", subtitle: "Building the future of mobile connectivity", body: "We are a next-generation mobile virtual network operator committed to delivering exceptional value and service.", heroImage: "", team: [] } },
      { name: "Plans & Pricing", slug: "plans", channel: "website" as const, category: "commercial", draftContent: { title: "Choose Your Plan", subtitle: "Simple, transparent pricing with no surprises", showPlansGrid: true, footnote: "All plans include free EU roaming. Fair usage policy applies." } },
      { name: "Contact Us", slug: "contact", channel: "website" as const, category: "support", draftContent: { title: "Get In Touch", subtitle: "We're here to help", email: "support@mvno.com", phone: "+44 800 123 4567", address: "London, United Kingdom", showContactForm: true } },
      { name: "FAQ", slug: "faq", channel: "website" as const, category: "support", draftContent: { title: "Frequently Asked Questions", items: [{ q: "How do I activate my SIM?", a: "Simply insert your SIM card and follow the on-screen instructions." }, { q: "Can I keep my number?", a: "Yes, we support number porting from all major carriers." }, { q: "What coverage do you offer?", a: "We offer nationwide 4G/5G coverage across the UK." }] } },
      { name: "Terms & Conditions", slug: "terms", channel: "website" as const, category: "legal", draftContent: { title: "Terms & Conditions", lastUpdated: "2026-01-01", body: "These terms govern your use of our mobile services..." } },
      { name: "Privacy Policy", slug: "privacy", channel: "website" as const, category: "legal", draftContent: { title: "Privacy Policy", lastUpdated: "2026-01-01", body: "We are committed to protecting your personal data..." } },
      { name: "App Onboarding", slug: "app-onboarding", channel: "app" as const, category: "onboarding", draftContent: { screens: [{ title: "Welcome", subtitle: "Get started with your mobile service", image: "" }, { title: "Choose a Plan", subtitle: "Pick the perfect plan for your needs", image: "" }, { title: "Activate", subtitle: "Your SIM is ready to go", image: "" }] } },
      { name: "App Dashboard", slug: "app-dashboard", channel: "app" as const, category: "navigation", draftContent: { heroTitle: "Hi, {{firstName}}", showUsageWidget: true, showQuickActions: true, quickActions: ["Top Up", "View Plans", "Support", "Refer a Friend"], promotionBanner: { title: "Upgrade to Premium", subtitle: "Get unlimited data for just $34.99/mo", ctaText: "Upgrade Now" } } },
      { name: "App Profile", slug: "app-profile", channel: "app" as const, category: "account", draftContent: { sections: ["Personal Details", "Billing Info", "Notification Preferences", "Security Settings"], showAvatarUpload: true } },
      { name: "Push Notifications", slug: "push-notifications", channel: "app" as const, category: "notifications", draftContent: { templates: [{ trigger: "payment_success", title: "Payment Received", body: "Your payment of {{amount}} has been processed successfully." }, { trigger: "data_80pct", title: "Data Usage Alert", body: "You've used 80% of your data allowance." }, { trigger: "plan_renewal", title: "Plan Renewed", body: "Your {{planName}} plan has been renewed for another month." }] } },
    ];

    for (const p of defaultPages) {
      await storage.createCmsPage(p);
    }
    res.json({ message: "CMS pages seeded", count: defaultPages.length });
  });

  return httpServer;
}
