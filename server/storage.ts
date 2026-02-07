import {
  type User, type InsertUser, type Partner, type InsertPartner,
  type KycRecord, type InsertKyc, type Plan, type InsertPlan,
  type Subscription, type InsertSubscription, type UsageRecord, type InsertUsage,
  type Payment, type InsertPayment, type PaymentReminder, type InsertReminder,
  type Country, type InsertCountry,
  users, partners, kycRecords, plans, subscriptions, usageRecords, payments, paymentReminders, countries
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, sql, ne, isNull } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getCustomers(): Promise<User[]>;
  getCustomersByPartner(partnerId: string): Promise<User[]>;

  getPartner(id: string): Promise<Partner | undefined>;
  getPartnerByUserId(userId: string): Promise<Partner | undefined>;
  getPartners(): Promise<Partner[]>;
  createPartner(partner: InsertPartner): Promise<Partner>;
  updatePartner(id: string, data: Partial<Partner>): Promise<Partner>;

  getKycByUserId(userId: string): Promise<KycRecord | undefined>;
  getKycRecords(): Promise<KycRecord[]>;
  createKyc(kyc: InsertKyc): Promise<KycRecord>;
  updateKyc(id: string, data: Partial<KycRecord>): Promise<KycRecord>;

  getPlans(): Promise<Plan[]>;
  getPlan(id: string): Promise<Plan | undefined>;
  createPlan(plan: InsertPlan): Promise<Plan>;

  getSubscription(id: string): Promise<Subscription | undefined>;
  getSubscriptionByUser(userId: string): Promise<Subscription | undefined>;
  createSubscription(sub: InsertSubscription): Promise<Subscription>;

  getUsageRecords(filters?: { userId?: string; from?: Date; to?: Date }): Promise<UsageRecord[]>;
  createUsageRecord(usage: InsertUsage): Promise<UsageRecord>;

  getPayments(filters?: { userId?: string; reconciled?: boolean }): Promise<Payment[]>;
  getPayment(id: string): Promise<Payment | undefined>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: string, data: Partial<Payment>): Promise<Payment>;

  getReminders(): Promise<PaymentReminder[]>;
  createReminder(reminder: InsertReminder): Promise<PaymentReminder>;
  updateReminder(id: string, data: Partial<PaymentReminder>): Promise<PaymentReminder>;

  getCountries(): Promise<Country[]>;
  createCountry(country: InsertCountry): Promise<Country>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getCustomers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, "customer")).orderBy(desc(users.createdAt));
  }

  async getCustomersByPartner(partnerId: string): Promise<User[]> {
    return db.select().from(users).where(and(eq(users.role, "customer"), eq(users.partnerId, partnerId))).orderBy(desc(users.createdAt));
  }

  async getPartner(id: string): Promise<Partner | undefined> {
    const [partner] = await db.select().from(partners).where(eq(partners.id, id));
    return partner || undefined;
  }

  async getPartnerByUserId(userId: string): Promise<Partner | undefined> {
    const [partner] = await db.select().from(partners).where(eq(partners.userId, userId));
    return partner || undefined;
  }

  async getPartners(): Promise<Partner[]> {
    return db.select().from(partners).orderBy(desc(partners.createdAt));
  }

  async createPartner(partner: InsertPartner): Promise<Partner> {
    const [p] = await db.insert(partners).values(partner).returning();
    return p;
  }

  async updatePartner(id: string, data: Partial<Partner>): Promise<Partner> {
    const [p] = await db.update(partners).set(data).where(eq(partners.id, id)).returning();
    return p;
  }

  async getKycByUserId(userId: string): Promise<KycRecord | undefined> {
    const [kyc] = await db.select().from(kycRecords).where(eq(kycRecords.userId, userId));
    return kyc || undefined;
  }

  async getKycRecords(): Promise<KycRecord[]> {
    return db.select().from(kycRecords).orderBy(desc(kycRecords.createdAt));
  }

  async createKyc(kyc: InsertKyc): Promise<KycRecord> {
    const [k] = await db.insert(kycRecords).values(kyc).returning();
    return k;
  }

  async updateKyc(id: string, data: Partial<KycRecord>): Promise<KycRecord> {
    const [k] = await db.update(kycRecords).set(data).where(eq(kycRecords.id, id)).returning();
    return k;
  }

  async getPlans(): Promise<Plan[]> {
    return db.select().from(plans).where(eq(plans.isActive, true)).orderBy(plans.monthlyPrice);
  }

  async getPlan(id: string): Promise<Plan | undefined> {
    const [plan] = await db.select().from(plans).where(eq(plans.id, id));
    return plan || undefined;
  }

  async createPlan(plan: InsertPlan): Promise<Plan> {
    const [p] = await db.insert(plans).values(plan).returning();
    return p;
  }

  async getSubscription(id: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.id, id));
    return sub || undefined;
  }

  async getSubscriptionByUser(userId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(and(eq(subscriptions.userId, userId), eq(subscriptions.isActive, true)));
    return sub || undefined;
  }

  async createSubscription(sub: InsertSubscription): Promise<Subscription> {
    const [s] = await db.insert(subscriptions).values(sub).returning();
    return s;
  }

  async getUsageRecords(filters?: { userId?: string; from?: Date; to?: Date }): Promise<UsageRecord[]> {
    let query = db.select().from(usageRecords);
    const conditions = [];
    if (filters?.userId) conditions.push(eq(usageRecords.userId, filters.userId));
    if (filters?.from) conditions.push(gte(usageRecords.date, filters.from));
    if (filters?.to) conditions.push(lte(usageRecords.date, filters.to));
    if (conditions.length > 0) {
      return db.select().from(usageRecords).where(and(...conditions)).orderBy(desc(usageRecords.date));
    }
    return db.select().from(usageRecords).orderBy(desc(usageRecords.date));
  }

  async createUsageRecord(usage: InsertUsage): Promise<UsageRecord> {
    const [u] = await db.insert(usageRecords).values(usage).returning();
    return u;
  }

  async getPayments(filters?: { userId?: string; reconciled?: boolean }): Promise<Payment[]> {
    const conditions = [];
    if (filters?.userId) conditions.push(eq(payments.userId, filters.userId));
    if (filters?.reconciled !== undefined) conditions.push(eq(payments.reconciled, filters.reconciled));
    if (conditions.length > 0) {
      return db.select().from(payments).where(and(...conditions)).orderBy(desc(payments.createdAt));
    }
    return db.select().from(payments).orderBy(desc(payments.createdAt));
  }

  async getPayment(id: string): Promise<Payment | undefined> {
    const [p] = await db.select().from(payments).where(eq(payments.id, id));
    return p || undefined;
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [p] = await db.insert(payments).values(payment).returning();
    return p;
  }

  async updatePayment(id: string, data: Partial<Payment>): Promise<Payment> {
    const [p] = await db.update(payments).set(data).where(eq(payments.id, id)).returning();
    return p;
  }

  async getReminders(): Promise<PaymentReminder[]> {
    return db.select().from(paymentReminders).orderBy(desc(paymentReminders.scheduledDate));
  }

  async createReminder(reminder: InsertReminder): Promise<PaymentReminder> {
    const [r] = await db.insert(paymentReminders).values(reminder).returning();
    return r;
  }

  async updateReminder(id: string, data: Partial<PaymentReminder>): Promise<PaymentReminder> {
    const [r] = await db.update(paymentReminders).set(data).where(eq(paymentReminders.id, id)).returning();
    return r;
  }

  async getCountries(): Promise<Country[]> {
    return db.select().from(countries).orderBy(countries.name);
  }

  async createCountry(country: InsertCountry): Promise<Country> {
    const [c] = await db.insert(countries).values(country).returning();
    return c;
  }
}

export const storage = new DatabaseStorage();
