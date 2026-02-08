import {
  type User, type InsertUser, type Partner, type InsertPartner,
  type KycRecord, type InsertKyc, type Plan, type InsertPlan,
  type Subscription, type InsertSubscription, type UsageRecord, type InsertUsage,
  type Payment, type InsertPayment, type PaymentReminder, type InsertReminder,
  type Country, type InsertCountry, type SimInventory, type InsertSimInventory,
  type PartnerApiKey, type InsertPartnerApiKey,
  type PartnerSubUser, type InsertPartnerSubUser,
  type PaymentLink, type InsertPaymentLink,
  type PartnerDocument, type InsertPartnerDocument,
  type AffiliateReferral, type InsertAffiliateReferral,
  type OrderSource, type InsertOrderSource,
  type OrderPipelineStage, type InsertOrderPipelineStage,
  type CmsPage, type InsertCmsPage,
  type CmsVersion, type InsertCmsVersion,
  users, partners, kycRecords, plans, subscriptions, usageRecords, payments, paymentReminders, countries, simInventory,
  partnerApiKeys, partnerSubUsers, paymentLinks, partnerDocuments, affiliateReferrals,
  orderSources, orderPipelineStages, cmsPages, cmsVersions
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, sql, ne, isNull, inArray } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getCustomers(countryCode?: string): Promise<User[]>;
  getCustomersByPartner(partnerId: string): Promise<User[]>;

  getPartner(id: string): Promise<Partner | undefined>;
  getPartnerByUserId(userId: string): Promise<Partner | undefined>;
  getPartners(countryCode?: string): Promise<Partner[]>;
  createPartner(partner: InsertPartner): Promise<Partner>;
  updatePartner(id: string, data: Partial<Partner>): Promise<Partner>;

  getKycByUserId(userId: string): Promise<KycRecord | undefined>;
  getKycRecords(countryCode?: string): Promise<KycRecord[]>;
  createKyc(kyc: InsertKyc): Promise<KycRecord>;
  updateKyc(id: string, data: Partial<KycRecord>): Promise<KycRecord>;

  getPlans(countryCode?: string): Promise<Plan[]>;
  getAllPlans(countryCode?: string): Promise<Plan[]>;
  getPlan(id: string): Promise<Plan | undefined>;
  createPlan(plan: InsertPlan): Promise<Plan>;
  updatePlan(id: string, data: Partial<Plan>): Promise<Plan>;
  deletePlan(id: string): Promise<void>;

  getSubscription(id: string): Promise<Subscription | undefined>;
  getSubscriptionByUser(userId: string): Promise<Subscription | undefined>;
  getSubscriptions(): Promise<Subscription[]>;
  createSubscription(sub: InsertSubscription): Promise<Subscription>;

  getUsageRecords(filters?: { userId?: string; from?: Date; to?: Date }): Promise<UsageRecord[]>;
  getUsageRecordsByCountry(countryCode: string): Promise<UsageRecord[]>;
  createUsageRecord(usage: InsertUsage): Promise<UsageRecord>;

  getPayments(filters?: { userId?: string; reconciled?: boolean }): Promise<Payment[]>;
  getPaymentsByCountry(countryCode: string): Promise<Payment[]>;
  getPayment(id: string): Promise<Payment | undefined>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  updatePayment(id: string, data: Partial<Payment>): Promise<Payment>;

  getReminders(): Promise<PaymentReminder[]>;
  createReminder(reminder: InsertReminder): Promise<PaymentReminder>;
  updateReminder(id: string, data: Partial<PaymentReminder>): Promise<PaymentReminder>;

  getCountries(): Promise<Country[]>;
  getCountryByCode(code: string): Promise<Country | undefined>;
  createCountry(country: InsertCountry): Promise<Country>;
  updateCountry(id: string, data: Partial<Country>): Promise<Country>;

  getSimInventory(countryCode?: string): Promise<SimInventory[]>;
  createSimInventory(inv: InsertSimInventory): Promise<SimInventory>;
  updateSimInventory(id: string, data: Partial<SimInventory>): Promise<SimInventory>;

  getAllUsers(): Promise<User[]>;
  updateUser(id: string, data: Partial<User>): Promise<User>;

  getPartnerApiKeys(partnerId: string): Promise<PartnerApiKey[]>;
  getPartnerApiKeyByHash(keyHash: string): Promise<PartnerApiKey | undefined>;
  createPartnerApiKey(key: InsertPartnerApiKey): Promise<PartnerApiKey>;
  updatePartnerApiKey(id: string, data: Partial<PartnerApiKey>): Promise<PartnerApiKey>;
  deletePartnerApiKey(id: string): Promise<void>;

  getPartnerSubUsers(partnerId: string): Promise<PartnerSubUser[]>;
  getPartnerSubUser(id: string): Promise<PartnerSubUser | undefined>;
  createPartnerSubUser(sub: InsertPartnerSubUser): Promise<PartnerSubUser>;
  updatePartnerSubUser(id: string, data: Partial<PartnerSubUser>): Promise<PartnerSubUser>;
  deletePartnerSubUser(id: string): Promise<void>;

  getPaymentLinks(partnerId: string): Promise<PaymentLink[]>;
  getPaymentLinkByToken(token: string): Promise<PaymentLink | undefined>;
  createPaymentLink(link: InsertPaymentLink): Promise<PaymentLink>;
  updatePaymentLink(id: string, data: Partial<PaymentLink>): Promise<PaymentLink>;

  getPartnerDocuments(partnerId: string, category?: string): Promise<PartnerDocument[]>;
  createPartnerDocument(doc: InsertPartnerDocument): Promise<PartnerDocument>;

  getAffiliateReferrals(partnerId?: string): Promise<AffiliateReferral[]>;
  getAffiliateReferralByCode(code: string): Promise<AffiliateReferral[]>;
  createAffiliateReferral(referral: InsertAffiliateReferral): Promise<AffiliateReferral>;
  updateAffiliateReferral(id: string, data: Partial<AffiliateReferral>): Promise<AffiliateReferral>;
  getPartnerByAffiliateCode(code: string): Promise<Partner | undefined>;

  getOrderSources(): Promise<OrderSource[]>;
  getOrderSource(id: string): Promise<OrderSource | undefined>;
  createOrderSource(source: InsertOrderSource): Promise<OrderSource>;
  updateOrderSource(id: string, data: Partial<OrderSource>): Promise<OrderSource>;
  deleteOrderSource(id: string): Promise<void>;

  getOrderPipelineStages(): Promise<OrderPipelineStage[]>;
  getOrderPipelineStage(id: string): Promise<OrderPipelineStage | undefined>;
  createOrderPipelineStage(stage: InsertOrderPipelineStage): Promise<OrderPipelineStage>;
  updateOrderPipelineStage(id: string, data: Partial<OrderPipelineStage>): Promise<OrderPipelineStage>;
  deleteOrderPipelineStage(id: string): Promise<void>;

  updateSubscription(id: string, data: Partial<Subscription>): Promise<Subscription>;

  getCmsPages(channel?: string): Promise<CmsPage[]>;
  getCmsPage(id: string): Promise<CmsPage | undefined>;
  getCmsPageBySlug(slug: string): Promise<CmsPage | undefined>;
  createCmsPage(page: InsertCmsPage): Promise<CmsPage>;
  updateCmsPage(id: string, data: Partial<CmsPage>): Promise<CmsPage>;
  deleteCmsPage(id: string): Promise<void>;

  getCmsVersions(pageId: string): Promise<CmsVersion[]>;
  createCmsVersion(version: InsertCmsVersion): Promise<CmsVersion>;
  deleteCmsVersion(id: string): Promise<void>;
  deleteOldCmsVersions(pageId: string, environment: string, keepCount: number): Promise<void>;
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

  async getCustomers(countryCode?: string): Promise<User[]> {
    const conditions = [eq(users.role, "customer")];
    if (countryCode) conditions.push(eq(users.countryCode, countryCode));
    return db.select().from(users).where(and(...conditions)).orderBy(desc(users.createdAt));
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

  async getPartners(countryCode?: string): Promise<Partner[]> {
    if (countryCode) {
      return db.select().from(partners).where(eq(partners.countryCode, countryCode)).orderBy(desc(partners.createdAt));
    }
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

  async getKycRecords(countryCode?: string): Promise<KycRecord[]> {
    if (countryCode) {
      const countryUsers = await db.select({ id: users.id }).from(users).where(eq(users.countryCode, countryCode));
      const userIds = countryUsers.map(u => u.id);
      if (userIds.length === 0) return [];
      return db.select().from(kycRecords).where(inArray(kycRecords.userId, userIds)).orderBy(desc(kycRecords.createdAt));
    }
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

  async getPlans(countryCode?: string): Promise<Plan[]> {
    const conditions = [eq(plans.isActive, true)];
    if (countryCode) conditions.push(eq(plans.countryCode, countryCode));
    return db.select().from(plans).where(and(...conditions)).orderBy(plans.monthlyPrice);
  }

  async getAllPlans(countryCode?: string): Promise<Plan[]> {
    const conditions: any[] = [];
    if (countryCode) conditions.push(eq(plans.countryCode, countryCode));
    if (conditions.length === 0) return db.select().from(plans).orderBy(plans.monthlyPrice);
    return db.select().from(plans).where(and(...conditions)).orderBy(plans.monthlyPrice);
  }

  async getPlan(id: string): Promise<Plan | undefined> {
    const [plan] = await db.select().from(plans).where(eq(plans.id, id));
    return plan || undefined;
  }

  async createPlan(plan: InsertPlan): Promise<Plan> {
    const [p] = await db.insert(plans).values(plan).returning();
    return p;
  }

  async updatePlan(id: string, data: Partial<Plan>): Promise<Plan> {
    const [p] = await db.update(plans).set(data).where(eq(plans.id, id)).returning();
    return p;
  }

  async deletePlan(id: string): Promise<void> {
    await db.update(plans).set({ isActive: false }).where(eq(plans.id, id));
  }

  async getSubscription(id: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(eq(subscriptions.id, id));
    return sub || undefined;
  }

  async getSubscriptionByUser(userId: string): Promise<Subscription | undefined> {
    const [sub] = await db.select().from(subscriptions).where(and(eq(subscriptions.userId, userId), eq(subscriptions.isActive, true)));
    return sub || undefined;
  }

  async getSubscriptions(): Promise<Subscription[]> {
    return db.select().from(subscriptions);
  }

  async createSubscription(sub: InsertSubscription): Promise<Subscription> {
    const [s] = await db.insert(subscriptions).values(sub).returning();
    return s;
  }

  async getUsageRecords(filters?: { userId?: string; from?: Date; to?: Date }): Promise<UsageRecord[]> {
    const conditions = [];
    if (filters?.userId) conditions.push(eq(usageRecords.userId, filters.userId));
    if (filters?.from) conditions.push(gte(usageRecords.date, filters.from));
    if (filters?.to) conditions.push(lte(usageRecords.date, filters.to));
    if (conditions.length > 0) {
      return db.select().from(usageRecords).where(and(...conditions)).orderBy(desc(usageRecords.date));
    }
    return db.select().from(usageRecords).orderBy(desc(usageRecords.date));
  }

  async getUsageRecordsByCountry(countryCode: string): Promise<UsageRecord[]> {
    const countryUsers = await db.select({ id: users.id }).from(users).where(eq(users.countryCode, countryCode));
    const userIds = countryUsers.map(u => u.id);
    if (userIds.length === 0) return [];
    return db.select().from(usageRecords).where(inArray(usageRecords.userId, userIds)).orderBy(desc(usageRecords.date));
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

  async getPaymentsByCountry(countryCode: string): Promise<Payment[]> {
    const countryUsers = await db.select({ id: users.id }).from(users).where(eq(users.countryCode, countryCode));
    const userIds = countryUsers.map(u => u.id);
    if (userIds.length === 0) return [];
    return db.select().from(payments).where(inArray(payments.userId, userIds)).orderBy(desc(payments.createdAt));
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

  async getCountryByCode(code: string): Promise<Country | undefined> {
    const [c] = await db.select().from(countries).where(eq(countries.code, code));
    return c || undefined;
  }

  async createCountry(country: InsertCountry): Promise<Country> {
    const [c] = await db.insert(countries).values(country).returning();
    return c;
  }

  async updateCountry(id: string, data: Partial<Country>): Promise<Country> {
    const [c] = await db.update(countries).set(data).where(eq(countries.id, id)).returning();
    return c;
  }

  async getSimInventory(countryCode?: string): Promise<SimInventory[]> {
    if (countryCode) {
      return db.select().from(simInventory).where(eq(simInventory.countryCode, countryCode));
    }
    return db.select().from(simInventory);
  }

  async createSimInventory(inv: InsertSimInventory): Promise<SimInventory> {
    const [r] = await db.insert(simInventory).values(inv).returning();
    return r;
  }

  async updateSimInventory(id: string, data: Partial<SimInventory>): Promise<SimInventory> {
    const [r] = await db.update(simInventory).set(data).where(eq(simInventory.id, id)).returning();
    return r;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUser(id: string, data: Partial<User>): Promise<User> {
    const [u] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return u;
  }

  async getPartnerApiKeys(partnerId: string): Promise<PartnerApiKey[]> {
    return db.select().from(partnerApiKeys).where(eq(partnerApiKeys.partnerId, partnerId)).orderBy(desc(partnerApiKeys.createdAt));
  }

  async getPartnerApiKeyByHash(keyHash: string): Promise<PartnerApiKey | undefined> {
    const [key] = await db.select().from(partnerApiKeys).where(eq(partnerApiKeys.keyHash, keyHash));
    return key || undefined;
  }

  async createPartnerApiKey(key: InsertPartnerApiKey): Promise<PartnerApiKey> {
    const [k] = await db.insert(partnerApiKeys).values(key).returning();
    return k;
  }

  async updatePartnerApiKey(id: string, data: Partial<PartnerApiKey>): Promise<PartnerApiKey> {
    const [k] = await db.update(partnerApiKeys).set(data).where(eq(partnerApiKeys.id, id)).returning();
    return k;
  }

  async deletePartnerApiKey(id: string): Promise<void> {
    await db.delete(partnerApiKeys).where(eq(partnerApiKeys.id, id));
  }

  async getPartnerSubUsers(partnerId: string): Promise<PartnerSubUser[]> {
    return db.select().from(partnerSubUsers).where(eq(partnerSubUsers.partnerId, partnerId)).orderBy(desc(partnerSubUsers.createdAt));
  }

  async getPartnerSubUser(id: string): Promise<PartnerSubUser | undefined> {
    const [sub] = await db.select().from(partnerSubUsers).where(eq(partnerSubUsers.id, id));
    return sub || undefined;
  }

  async createPartnerSubUser(sub: InsertPartnerSubUser): Promise<PartnerSubUser> {
    const [s] = await db.insert(partnerSubUsers).values(sub).returning();
    return s;
  }

  async updatePartnerSubUser(id: string, data: Partial<PartnerSubUser>): Promise<PartnerSubUser> {
    const [s] = await db.update(partnerSubUsers).set(data).where(eq(partnerSubUsers.id, id)).returning();
    return s;
  }

  async deletePartnerSubUser(id: string): Promise<void> {
    await db.delete(partnerSubUsers).where(eq(partnerSubUsers.id, id));
  }

  async getPaymentLinks(partnerId: string): Promise<PaymentLink[]> {
    return db.select().from(paymentLinks).where(eq(paymentLinks.partnerId, partnerId)).orderBy(desc(paymentLinks.createdAt));
  }

  async getPaymentLinkByToken(token: string): Promise<PaymentLink | undefined> {
    const [link] = await db.select().from(paymentLinks).where(eq(paymentLinks.token, token));
    return link || undefined;
  }

  async createPaymentLink(link: InsertPaymentLink): Promise<PaymentLink> {
    const [l] = await db.insert(paymentLinks).values(link).returning();
    return l;
  }

  async updatePaymentLink(id: string, data: Partial<PaymentLink>): Promise<PaymentLink> {
    const [l] = await db.update(paymentLinks).set(data).where(eq(paymentLinks.id, id)).returning();
    return l;
  }

  async getPartnerDocuments(partnerId: string, category?: string): Promise<PartnerDocument[]> {
    const conditions = [eq(partnerDocuments.partnerId, partnerId)];
    if (category) conditions.push(eq(partnerDocuments.category, category as any));
    return db.select().from(partnerDocuments).where(and(...conditions)).orderBy(desc(partnerDocuments.uploadedAt));
  }

  async createPartnerDocument(doc: InsertPartnerDocument): Promise<PartnerDocument> {
    const [d] = await db.insert(partnerDocuments).values(doc).returning();
    return d;
  }

  async getAffiliateReferrals(partnerId?: string): Promise<AffiliateReferral[]> {
    if (partnerId) {
      return db.select().from(affiliateReferrals).where(eq(affiliateReferrals.partnerId, partnerId)).orderBy(desc(affiliateReferrals.createdAt));
    }
    return db.select().from(affiliateReferrals).orderBy(desc(affiliateReferrals.createdAt));
  }

  async getAffiliateReferralByCode(code: string): Promise<AffiliateReferral[]> {
    return db.select().from(affiliateReferrals).where(eq(affiliateReferrals.affiliateCode, code)).orderBy(desc(affiliateReferrals.createdAt));
  }

  async createAffiliateReferral(referral: InsertAffiliateReferral): Promise<AffiliateReferral> {
    const [r] = await db.insert(affiliateReferrals).values(referral).returning();
    return r;
  }

  async updateAffiliateReferral(id: string, data: Partial<AffiliateReferral>): Promise<AffiliateReferral> {
    const [r] = await db.update(affiliateReferrals).set(data).where(eq(affiliateReferrals.id, id)).returning();
    return r;
  }

  async getPartnerByAffiliateCode(code: string): Promise<Partner | undefined> {
    const [p] = await db.select().from(partners).where(eq(partners.affiliateCode, code));
    return p || undefined;
  }

  async getOrderSources(): Promise<OrderSource[]> {
    return db.select().from(orderSources).orderBy(orderSources.sortOrder);
  }

  async getOrderSource(id: string): Promise<OrderSource | undefined> {
    const [s] = await db.select().from(orderSources).where(eq(orderSources.id, id));
    return s || undefined;
  }

  async createOrderSource(source: InsertOrderSource): Promise<OrderSource> {
    const [s] = await db.insert(orderSources).values(source).returning();
    return s;
  }

  async updateOrderSource(id: string, data: Partial<OrderSource>): Promise<OrderSource> {
    const [s] = await db.update(orderSources).set(data).where(eq(orderSources.id, id)).returning();
    return s;
  }

  async deleteOrderSource(id: string): Promise<void> {
    await db.delete(orderSources).where(eq(orderSources.id, id));
  }

  async getOrderPipelineStages(): Promise<OrderPipelineStage[]> {
    return db.select().from(orderPipelineStages).orderBy(orderPipelineStages.sortOrder);
  }

  async getOrderPipelineStage(id: string): Promise<OrderPipelineStage | undefined> {
    const [s] = await db.select().from(orderPipelineStages).where(eq(orderPipelineStages.id, id));
    return s || undefined;
  }

  async createOrderPipelineStage(stage: InsertOrderPipelineStage): Promise<OrderPipelineStage> {
    const [s] = await db.insert(orderPipelineStages).values(stage).returning();
    return s;
  }

  async updateOrderPipelineStage(id: string, data: Partial<OrderPipelineStage>): Promise<OrderPipelineStage> {
    const [s] = await db.update(orderPipelineStages).set(data).where(eq(orderPipelineStages.id, id)).returning();
    return s;
  }

  async deleteOrderPipelineStage(id: string): Promise<void> {
    await db.delete(orderPipelineStages).where(eq(orderPipelineStages.id, id));
  }

  async updateSubscription(id: string, data: Partial<Subscription>): Promise<Subscription> {
    const [s] = await db.update(subscriptions).set(data).where(eq(subscriptions.id, id)).returning();
    return s;
  }

  async getCmsPages(channel?: string): Promise<CmsPage[]> {
    if (channel) {
      return db.select().from(cmsPages).where(eq(cmsPages.channel, channel as any)).orderBy(cmsPages.name);
    }
    return db.select().from(cmsPages).orderBy(cmsPages.name);
  }

  async getCmsPage(id: string): Promise<CmsPage | undefined> {
    const [p] = await db.select().from(cmsPages).where(eq(cmsPages.id, id));
    return p || undefined;
  }

  async getCmsPageBySlug(slug: string): Promise<CmsPage | undefined> {
    const [p] = await db.select().from(cmsPages).where(eq(cmsPages.slug, slug));
    return p || undefined;
  }

  async createCmsPage(page: InsertCmsPage): Promise<CmsPage> {
    const [p] = await db.insert(cmsPages).values(page).returning();
    return p;
  }

  async updateCmsPage(id: string, data: Partial<CmsPage>): Promise<CmsPage> {
    const [p] = await db.update(cmsPages).set({ ...data, updatedAt: new Date() }).where(eq(cmsPages.id, id)).returning();
    return p;
  }

  async deleteCmsPage(id: string): Promise<void> {
    await db.delete(cmsVersions).where(eq(cmsVersions.pageId, id));
    await db.delete(cmsPages).where(eq(cmsPages.id, id));
  }

  async getCmsVersions(pageId: string): Promise<CmsVersion[]> {
    return db.select().from(cmsVersions).where(eq(cmsVersions.pageId, pageId)).orderBy(desc(cmsVersions.createdAt));
  }

  async createCmsVersion(version: InsertCmsVersion): Promise<CmsVersion> {
    const [v] = await db.insert(cmsVersions).values(version).returning();
    return v;
  }

  async deleteCmsVersion(id: string): Promise<void> {
    await db.delete(cmsVersions).where(eq(cmsVersions.id, id));
  }

  async deleteOldCmsVersions(pageId: string, environment: string, keepCount: number): Promise<void> {
    const versions = await db.select().from(cmsVersions)
      .where(and(eq(cmsVersions.pageId, pageId), eq(cmsVersions.environment, environment as any)))
      .orderBy(desc(cmsVersions.createdAt));
    if (versions.length > keepCount) {
      const toDelete = versions.slice(keepCount);
      for (const v of toDelete) {
        await db.delete(cmsVersions).where(eq(cmsVersions.id, v.id));
      }
    }
  }
}

export const storage = new DatabaseStorage();
