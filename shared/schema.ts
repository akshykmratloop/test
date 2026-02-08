import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, decimal, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const userRoleEnum = pgEnum("user_role", ["admin", "partner", "customer"]);
export const kycStatusEnum = pgEnum("kyc_status", ["pending", "submitted", "verified", "rejected"]);
export const simStatusEnum = pgEnum("sim_status", ["inactive", "active", "suspended", "deactivated"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "completed", "failed", "refunded"]);
export const reminderStatusEnum = pgEnum("reminder_status", ["scheduled", "sent", "failed", "cancelled"]);
export const planTypeEnum = pgEnum("plan_type", ["base", "topup", "roaming"]);
export const partnerSubRoleEnum = pgEnum("partner_sub_role", ["admin", "billing", "viewer"]);
export const paymentLinkStatusEnum = pgEnum("payment_link_status", ["active", "paid", "expired", "cancelled"]);
export const referralStatusEnum = pgEnum("referral_status", ["clicked", "signed_up", "subscribed", "converted"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "processing", "completed", "failed", "cancelled"]);
export const portTypeEnum = pgEnum("port_type", ["new", "port_in", "port_out"]);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: userRoleEnum("role").notNull().default("customer"),
  firstName: text("first_name").notNull().default(""),
  lastName: text("last_name").notNull().default(""),
  phone: text("phone"),
  avatarUrl: text("avatar_url"),
  isActive: boolean("is_active").notNull().default(true),
  countryCode: text("country_code").default("GB"),
  currency: text("currency").default("GBP"),
  partnerId: varchar("partner_id"),
  parentPartnerId: varchar("parent_partner_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usersRelations = relations(users, ({ one, many }) => ({
  partner: one(partners, { fields: [users.partnerId], references: [partners.id] }),
  kyc: one(kycRecords, { fields: [users.id], references: [kycRecords.userId] }),
  subscription: one(subscriptions, { fields: [users.id], references: [subscriptions.userId] }),
  usageRecords: many(usageRecords),
  payments: many(payments),
}));

export const partners = pgTable("partners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  companyName: text("company_name").notNull(),
  contactEmail: text("contact_email").notNull(),
  contactPhone: text("contact_phone"),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).notNull().default("10.00"),
  commissionType: text("commission_type").notNull().default("percentage"),
  tier: text("tier").notNull().default("silver"),
  isActive: boolean("is_active").notNull().default(true),
  totalEarnings: decimal("total_earnings", { precision: 12, scale: 2 }).notNull().default("0.00"),
  countryCode: text("country_code").default("GB"),
  apiEnabled: boolean("api_enabled").notNull().default(false),
  webhookUrl: text("webhook_url"),
  logoUrl: text("logo_url"),
  colorTheme: text("color_theme").default("#3b82f6"),
  affiliateCode: text("affiliate_code").unique(),
  addressLine1: text("address_line1"),
  addressLine2: text("address_line2"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  addressCountry: text("address_country"),
  taxId: text("tax_id"),
  taxRegNo: text("tax_reg_no"),
  bankName: text("bank_name"),
  bankAccountName: text("bank_account_name"),
  bankAccountNumber: text("bank_account_number"),
  bankSortCode: text("bank_sort_code"),
  bankSwift: text("bank_swift"),
  bankIban: text("bank_iban"),
  contractStart: timestamp("contract_start"),
  contractEnd: timestamp("contract_end"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const partnersRelations = relations(partners, ({ one, many }) => ({
  user: one(users, { fields: [partners.userId], references: [users.id] }),
  customers: many(users),
}));

export const partnerApiKeys = pgTable("partner_api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  keyHash: text("key_hash").notNull(),
  keyPrefix: text("key_prefix").notNull(),
  label: text("label").notNull().default("Default"),
  isActive: boolean("is_active").notNull().default(true),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const partnerApiKeysRelations = relations(partnerApiKeys, ({ one }) => ({
  partner: one(partners, { fields: [partnerApiKeys.partnerId], references: [partners.id] }),
}));

export const partnerSubUsers = pgTable("partner_sub_users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  userId: varchar("user_id").notNull(),
  subRole: partnerSubRoleEnum("sub_role").notNull().default("viewer"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const partnerSubUsersRelations = relations(partnerSubUsers, ({ one }) => ({
  partner: one(partners, { fields: [partnerSubUsers.partnerId], references: [partners.id] }),
  user: one(users, { fields: [partnerSubUsers.userId], references: [users.id] }),
}));

export const paymentLinks = pgTable("payment_links", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  customerId: varchar("customer_id"),
  customerEmail: text("customer_email"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("GBP"),
  description: text("description"),
  token: text("token").notNull().unique(),
  status: paymentLinkStatusEnum("status").notNull().default("active"),
  expiresAt: timestamp("expires_at"),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentLinksRelations = relations(paymentLinks, ({ one }) => ({
  partner: one(partners, { fields: [paymentLinks.partnerId], references: [partners.id] }),
}));

export const kycRecords = pgTable("kyc_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  status: kycStatusEnum("status").notNull().default("pending"),
  documentType: text("document_type"),
  documentNumber: text("document_number"),
  documentUrl: text("document_url"),
  selfieUrl: text("selfie_url"),
  addressLine1: text("address_line1"),
  addressLine2: text("address_line2"),
  city: text("city"),
  state: text("state"),
  postalCode: text("postal_code"),
  country: text("country"),
  dateOfBirth: text("date_of_birth"),
  rejectionReason: text("rejection_reason"),
  verifiedAt: timestamp("verified_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const kycRelations = relations(kycRecords, ({ one }) => ({
  user: one(users, { fields: [kycRecords.userId], references: [users.id] }),
}));

export const plans = pgTable("plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  planType: planTypeEnum("plan_type").notNull().default("base"),
  monthlyPrice: decimal("monthly_price", { precision: 10, scale: 2 }).notNull(),
  dataLimitMb: integer("data_limit_mb").notNull(),
  voiceMinutes: integer("voice_minutes").notNull(),
  smsLimit: integer("sms_limit").notNull(),
  intlMinutes: integer("intl_minutes").notNull().default(0),
  dataRatePerMb: decimal("data_rate_per_mb", { precision: 8, scale: 4 }).notNull().default("0.01"),
  voiceRatePerMin: decimal("voice_rate_per_min", { precision: 8, scale: 4 }).notNull().default("0.02"),
  smsRate: decimal("sms_rate", { precision: 8, scale: 4 }).notNull().default("0.01"),
  intlRatePerMin: decimal("intl_rate_per_min", { precision: 8, scale: 4 }).notNull().default("0.15"),
  costPerUser: decimal("cost_per_user", { precision: 10, scale: 2 }).notNull().default("5.00"),
  validityDays: integer("validity_days").notNull().default(30),
  autoRenew: boolean("auto_renew").notNull().default(true),
  setupFee: decimal("setup_fee", { precision: 10, scale: 2 }).notNull().default("0.00"),
  throttleSpeedMbps: decimal("throttle_speed_mbps", { precision: 6, scale: 2 }),
  hotspotAllowed: boolean("hotspot_allowed").notNull().default(true),
  carrierNetwork: text("carrier_network"),
  roamingZones: text("roaming_zones").array(),
  fupPolicy: text("fup_policy"),
  features: text("features").array(),
  countryCode: text("country_code").default("GB"),
  currency: text("currency").default("GBP"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  planId: varchar("plan_id").notNull(),
  simNumber: text("sim_number"),
  simStatus: simStatusEnum("sim_status").notNull().default("inactive"),
  orderStatus: orderStatusEnum("order_status").notNull().default("completed"),
  portType: portTypeEnum("port_type").notNull().default("new"),
  orderSourceId: varchar("order_source_id"),
  pipelineStageId: varchar("pipeline_stage_id"),
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subscriptionsRelations = relations(subscriptions, ({ one }) => ({
  user: one(users, { fields: [subscriptions.userId], references: [users.id] }),
  plan: one(plans, { fields: [subscriptions.planId], references: [plans.id] }),
}));

export const usageRecords = pgTable("usage_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  subscriptionId: varchar("subscription_id").notNull(),
  date: timestamp("date").notNull().defaultNow(),
  dataMb: decimal("data_mb", { precision: 10, scale: 2 }).notNull().default("0"),
  voiceMinutes: decimal("voice_minutes", { precision: 10, scale: 2 }).notNull().default("0"),
  smsCount: integer("sms_count").notNull().default(0),
  intlMinutes: decimal("intl_minutes", { precision: 10, scale: 2 }).notNull().default("0"),
  dataCost: decimal("data_cost", { precision: 10, scale: 4 }).notNull().default("0"),
  voiceCost: decimal("voice_cost", { precision: 10, scale: 4 }).notNull().default("0"),
  smsCost: decimal("sms_cost", { precision: 10, scale: 4 }).notNull().default("0"),
  intlCost: decimal("intl_cost", { precision: 10, scale: 4 }).notNull().default("0"),
  totalCost: decimal("total_cost", { precision: 10, scale: 4 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const usageRelations = relations(usageRecords, ({ one }) => ({
  user: one(users, { fields: [usageRecords.userId], references: [users.id] }),
  subscription: one(subscriptions, { fields: [usageRecords.subscriptionId], references: [subscriptions.id] }),
}));

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("GBP"),
  status: paymentStatusEnum("status").notNull().default("pending"),
  paymentMethod: text("payment_method"),
  transactionRef: text("transaction_ref"),
  description: text("description"),
  dueDate: timestamp("due_date"),
  paidAt: timestamp("paid_at"),
  reconciled: boolean("reconciled").notNull().default(false),
  reconciledAt: timestamp("reconciled_at"),
  discrepancyNote: text("discrepancy_note"),
  paidByPartnerId: varchar("paid_by_partner_id"),
  paymentLinkId: varchar("payment_link_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const paymentsRelations = relations(payments, ({ one }) => ({
  user: one(users, { fields: [payments.userId], references: [users.id] }),
}));

export const paymentReminders = pgTable("payment_reminders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  paymentId: varchar("payment_id").notNull(),
  userId: varchar("user_id").notNull(),
  reminderType: text("reminder_type").notNull().default("email"),
  scheduledDate: timestamp("scheduled_date").notNull(),
  sentAt: timestamp("sent_at"),
  status: reminderStatusEnum("status").notNull().default("scheduled"),
  message: text("message"),
  escalationLevel: integer("escalation_level").notNull().default(1),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const remindersRelations = relations(paymentReminders, ({ one }) => ({
  payment: one(payments, { fields: [paymentReminders.paymentId], references: [payments.id] }),
  user: one(users, { fields: [paymentReminders.userId], references: [users.id] }),
}));

export const countries = pgTable("countries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  currency: text("currency").notNull(),
  currencySymbol: text("currency_symbol").notNull(),
  taxEngine: text("tax_engine"),
  taxRate: decimal("tax_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  dataRegion: text("data_region"),
  dataCenter: text("data_center"),
  complianceFramework: text("compliance_framework"),
  domain: text("domain"),
  brandColor: text("brand_color"),
  qrInitials: text("qr_initials"),
  qrInitialsColor: text("qr_initials_color"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderSources = pgTable("order_sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderPipelineStages = pgTable("order_pipeline_stages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  description: text("description"),
  color: text("color").notNull().default("#3b82f6"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const simInventory = pgTable("sim_inventory", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  countryCode: text("country_code").notNull(),
  simType: text("sim_type").notNull(),
  totalStock: integer("total_stock").notNull().default(0),
  allocated: integer("allocated").notNull().default(0),
  damaged: integer("damaged").notNull().default(0),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const partnerDocCategoryEnum = pgEnum("partner_doc_category", ["tax", "bank", "contract", "other"]);

export const partnerDocuments = pgTable("partner_documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  category: partnerDocCategoryEnum("category").notNull(),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  notes: text("notes"),
  uploadedBy: varchar("uploaded_by"),
  uploadedAt: timestamp("uploaded_at").notNull().defaultNow(),
});

export const partnerDocumentsRelations = relations(partnerDocuments, ({ one }) => ({
  partner: one(partners, { fields: [partnerDocuments.partnerId], references: [partners.id] }),
}));

export const affiliateReferrals = pgTable("affiliate_referrals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  affiliateCode: text("affiliate_code").notNull(),
  referredUserId: varchar("referred_user_id"),
  referredEmail: text("referred_email"),
  status: referralStatusEnum("status").notNull().default("clicked"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  attributedRevenue: decimal("attributed_revenue", { precision: 12, scale: 2 }).notNull().default("0.00"),
  commissionEarned: decimal("commission_earned", { precision: 10, scale: 2 }).notNull().default("0.00"),
  convertedAt: timestamp("converted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const affiliateReferralsRelations = relations(affiliateReferrals, ({ one }) => ({
  partner: one(partners, { fields: [affiliateReferrals.partnerId], references: [partners.id] }),
  referredUser: one(users, { fields: [affiliateReferrals.referredUserId], references: [users.id] }),
}));

export const insertOrderSourceSchema = createInsertSchema(orderSources).omit({ id: true, createdAt: true });
export const insertOrderPipelineStageSchema = createInsertSchema(orderPipelineStages).omit({ id: true, createdAt: true });
export const insertAffiliateReferralSchema = createInsertSchema(affiliateReferrals).omit({ id: true, createdAt: true, convertedAt: true });

export const insertPartnerDocumentSchema = createInsertSchema(partnerDocuments).omit({ id: true, uploadedAt: true });
export const insertSimInventorySchema = createInsertSchema(simInventory).omit({ id: true, createdAt: true, updatedAt: true });

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertPartnerSchema = createInsertSchema(partners).omit({ id: true, createdAt: true, totalEarnings: true });
export const insertKycSchema = createInsertSchema(kycRecords).omit({ id: true, createdAt: true, verifiedAt: true });
export const insertPlanSchema = createInsertSchema(plans).omit({ id: true, createdAt: true });
export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({ id: true, createdAt: true });
export const insertUsageSchema = createInsertSchema(usageRecords).omit({ id: true, createdAt: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, createdAt: true, reconciledAt: true });
export const insertReminderSchema = createInsertSchema(paymentReminders).omit({ id: true, createdAt: true });
export const insertCountrySchema = createInsertSchema(countries).omit({ id: true, createdAt: true });
export const insertPartnerApiKeySchema = createInsertSchema(partnerApiKeys).omit({ id: true, createdAt: true, lastUsedAt: true });
export const insertPartnerSubUserSchema = createInsertSchema(partnerSubUsers).omit({ id: true, createdAt: true });
export const insertPaymentLinkSchema = createInsertSchema(paymentLinks).omit({ id: true, createdAt: true, paidAt: true });

export const loginSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  username: z.string().min(3),
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  role: z.enum(["admin", "partner", "customer"]).default("customer"),
  countryCode: z.string().default("GB"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertPartner = z.infer<typeof insertPartnerSchema>;
export type Partner = typeof partners.$inferSelect;
export type InsertKyc = z.infer<typeof insertKycSchema>;
export type KycRecord = typeof kycRecords.$inferSelect;
export type InsertPlan = z.infer<typeof insertPlanSchema>;
export type Plan = typeof plans.$inferSelect;
export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertUsage = z.infer<typeof insertUsageSchema>;
export type UsageRecord = typeof usageRecords.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertReminder = z.infer<typeof insertReminderSchema>;
export type PaymentReminder = typeof paymentReminders.$inferSelect;
export type InsertCountry = z.infer<typeof insertCountrySchema>;
export type Country = typeof countries.$inferSelect;
export type InsertSimInventory = z.infer<typeof insertSimInventorySchema>;
export type SimInventory = typeof simInventory.$inferSelect;
export type InsertPartnerApiKey = z.infer<typeof insertPartnerApiKeySchema>;
export type PartnerApiKey = typeof partnerApiKeys.$inferSelect;
export type InsertPartnerSubUser = z.infer<typeof insertPartnerSubUserSchema>;
export type PartnerSubUser = typeof partnerSubUsers.$inferSelect;
export type InsertPaymentLink = z.infer<typeof insertPaymentLinkSchema>;
export type PaymentLink = typeof paymentLinks.$inferSelect;
export type InsertPartnerDocument = z.infer<typeof insertPartnerDocumentSchema>;
export type PartnerDocument = typeof partnerDocuments.$inferSelect;
export type InsertOrderSource = z.infer<typeof insertOrderSourceSchema>;
export type OrderSource = typeof orderSources.$inferSelect;
export type InsertOrderPipelineStage = z.infer<typeof insertOrderPipelineStageSchema>;
export type OrderPipelineStage = typeof orderPipelineStages.$inferSelect;
export type InsertAffiliateReferral = z.infer<typeof insertAffiliateReferralSchema>;
export type AffiliateReferral = typeof affiliateReferrals.$inferSelect;

export const cmsEnvironmentEnum = pgEnum("cms_environment", ["draft", "test", "production"]);
export const cmsChannelEnum = pgEnum("cms_channel", ["website", "app"]);

export const cmsPages = pgTable("cms_pages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  channel: cmsChannelEnum("channel").notNull().default("website"),
  category: text("category").notNull().default("page"),
  draftContent: jsonb("draft_content").default({}),
  testContent: jsonb("test_content"),
  productionContent: jsonb("production_content"),
  testVersion: integer("test_version"),
  productionVersion: integer("production_version"),
  testDeployedAt: timestamp("test_deployed_at"),
  productionDeployedAt: timestamp("production_deployed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const cmsVersions = pgTable("cms_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  pageId: varchar("page_id").notNull(),
  versionNumber: integer("version_number").notNull(),
  content: jsonb("content").notNull(),
  environment: cmsEnvironmentEnum("environment").notNull(),
  deployedBy: varchar("deployed_by"),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCmsPageSchema = createInsertSchema(cmsPages).omit({ id: true, createdAt: true, updatedAt: true, testDeployedAt: true, productionDeployedAt: true });
export const insertCmsVersionSchema = createInsertSchema(cmsVersions).omit({ id: true, createdAt: true });

export type InsertCmsPage = z.infer<typeof insertCmsPageSchema>;
export type CmsPage = typeof cmsPages.$inferSelect;
export type InsertCmsVersion = z.infer<typeof insertCmsVersionSchema>;
export type CmsVersion = typeof cmsVersions.$inferSelect;
