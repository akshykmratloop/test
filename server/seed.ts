import { storage } from "./storage";
import { scrypt, randomBytes } from "crypto";
import { promisify } from "util";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function seedDatabase() {
  const existingAdmin = await storage.getUserByUsername("admin");
  if (existingAdmin) return;

  console.log("Seeding database...");

  // Countries
  const countriesData = [
    { code: "GB", name: "United Kingdom", currency: "GBP", currencySymbol: "\u00a3", taxRate: "20", taxEngine: "xero", isActive: true, dataRegion: "eu-west-2", dataCenter: "London, UK", complianceFramework: "UK GDPR / Data Protection Act 2018", domain: "mvno.co.uk", brandColor: "#1e40af", qrInitials: "UK", qrInitialsColor: "#ffffff" },
    { code: "AU", name: "Australia", currency: "AUD", currencySymbol: "A$", taxRate: "10", taxEngine: "xero", isActive: true, dataRegion: "ap-southeast-2", dataCenter: "Sydney, Australia", complianceFramework: "Privacy Act 1988 / Telecommunications Act", domain: "mvno.com.au", brandColor: "#047857", qrInitials: "AU", qrInitialsColor: "#ffffff" },
    { code: "US", name: "United States", currency: "USD", currencySymbol: "$", taxRate: "0", taxEngine: "ceratax", isActive: true, dataRegion: "us-east-1", dataCenter: "Virginia, USA", complianceFramework: "FCC / CCPA / State Privacy Laws", domain: "mvno.us", brandColor: "#7c3aed", qrInitials: "USA", qrInitialsColor: "#ffffff" },
    { code: "IN", name: "India", currency: "INR", currencySymbol: "\u20b9", taxRate: "18", taxEngine: null, isActive: true, dataRegion: "ap-south-1", dataCenter: "Mumbai, India", complianceFramework: "IT Act 2000 / DPDP Act 2023", domain: "mvno.in", brandColor: "#ea580c", qrInitials: "IN", qrInitialsColor: "#ffffff" },
    { code: "GL", name: "Global Travel SIM", currency: "USD", currencySymbol: "$", taxRate: "0", taxEngine: "ceratax", isActive: true, dataRegion: "multi-region", dataCenter: "Distributed (Global CDN)", complianceFramework: "GSMA / ITU Roaming Standards", domain: "travel.mvno.com", brandColor: "#0891b2", qrInitials: "Travel", qrInitialsColor: "#ffffff" },
  ];
  for (const c of countriesData) await storage.createCountry(c);

  // Plans
  const plansData = [
    { name: "Starter", description: "Perfect for light users", planType: "base" as const, monthlyPrice: "9.99", dataLimitMb: 2048, voiceMinutes: 100, smsLimit: 100, intlMinutes: 10, dataRatePerMb: "0.01", voiceRatePerMin: "0.03", smsRate: "0.02", intlRatePerMin: "0.20", costPerUser: "4.00", validityDays: 30, autoRenew: true, setupFee: "0.00", hotspotAllowed: true, carrierNetwork: "4G/5G", features: ["Voicemail", "WiFi Calling", "Call Waiting"], countryCode: "GB", currency: "GBP", isActive: true },
    { name: "Essential", description: "Great value for everyday use", planType: "base" as const, monthlyPrice: "19.99", dataLimitMb: 10240, voiceMinutes: 500, smsLimit: 500, intlMinutes: 50, dataRatePerMb: "0.008", voiceRatePerMin: "0.02", smsRate: "0.015", intlRatePerMin: "0.15", costPerUser: "8.00", validityDays: 30, autoRenew: true, setupFee: "0.00", hotspotAllowed: true, carrierNetwork: "4G/5G", features: ["Voicemail", "WiFi Calling", "Call Waiting", "HD Voice", "Visual Voicemail"], countryCode: "GB", currency: "GBP", isActive: true },
    { name: "Premium", description: "Unlimited power for heavy users", planType: "base" as const, monthlyPrice: "34.99", dataLimitMb: 51200, voiceMinutes: 2000, smsLimit: 2000, intlMinutes: 200, dataRatePerMb: "0.005", voiceRatePerMin: "0.015", smsRate: "0.01", intlRatePerMin: "0.10", costPerUser: "15.00", validityDays: 30, autoRenew: true, setupFee: "0.00", throttleSpeedMbps: "2.00", hotspotAllowed: true, carrierNetwork: "5G Priority", fupPolicy: "Speeds reduced to 2Mbps after 50GB", features: ["Voicemail", "WiFi Calling", "Call Waiting", "HD Voice", "Visual Voicemail", "Priority Support", "5G Access"], countryCode: "GB", currency: "GBP", isActive: true },
    { name: "Data Boost 5GB", description: "One-time 5GB data top-up", planType: "topup" as const, monthlyPrice: "7.99", dataLimitMb: 5120, voiceMinutes: 0, smsLimit: 0, intlMinutes: 0, dataRatePerMb: "0.008", voiceRatePerMin: "0.00", smsRate: "0.00", intlRatePerMin: "0.00", costPerUser: "2.00", validityDays: 30, autoRenew: false, setupFee: "0.00", hotspotAllowed: true, features: ["Stackable", "No Expiry Override"], countryCode: "GB", currency: "GBP", isActive: true },
    { name: "Intl. Minutes 100", description: "100 international minutes add-on", planType: "topup" as const, monthlyPrice: "12.99", dataLimitMb: 0, voiceMinutes: 0, smsLimit: 0, intlMinutes: 100, dataRatePerMb: "0.00", voiceRatePerMin: "0.00", smsRate: "0.00", intlRatePerMin: "0.08", costPerUser: "4.00", validityDays: 30, autoRenew: false, setupFee: "0.00", hotspotAllowed: false, features: ["Covers 50+ countries", "No connection fee"], countryCode: "GB", currency: "GBP", isActive: true },
    { name: "Travel Lite", description: "7-day travel data pass for light travelers", planType: "roaming" as const, monthlyPrice: "14.99", dataLimitMb: 3072, voiceMinutes: 60, smsLimit: 50, intlMinutes: 30, dataRatePerMb: "0.015", voiceRatePerMin: "0.05", smsRate: "0.03", intlRatePerMin: "0.08", costPerUser: "6.00", validityDays: 7, autoRenew: false, setupFee: "0.00", hotspotAllowed: true, roamingZones: ["Europe", "North America"], features: ["Travel eSIM", "Local rates in 40+ countries"], countryCode: "GL", currency: "USD", isActive: true },
    { name: "Travel Plus", description: "30-day roaming bundle covering 120+ countries", planType: "roaming" as const, monthlyPrice: "39.99", dataLimitMb: 10240, voiceMinutes: 300, smsLimit: 200, intlMinutes: 150, dataRatePerMb: "0.01", voiceRatePerMin: "0.04", smsRate: "0.02", intlRatePerMin: "0.06", costPerUser: "18.00", validityDays: 30, autoRenew: true, setupFee: "0.00", hotspotAllowed: true, roamingZones: ["Europe", "North America", "Asia Pacific", "Middle East"], features: ["Travel eSIM", "Local rates in 120+ countries", "24/7 travel support"], countryCode: "GL", currency: "USD", isActive: true },
    { name: "Travel Unlimited", description: "Premium global roaming with unlimited data in 180+ countries", planType: "roaming" as const, monthlyPrice: "69.99", dataLimitMb: 102400, voiceMinutes: 1000, smsLimit: 500, intlMinutes: 500, dataRatePerMb: "0.005", voiceRatePerMin: "0.03", smsRate: "0.015", intlRatePerMin: "0.04", costPerUser: "30.00", validityDays: 30, autoRenew: true, setupFee: "0.00", throttleSpeedMbps: "5.00", hotspotAllowed: true, roamingZones: ["Global"], fupPolicy: "Speeds reduced to 5Mbps after 100GB", features: ["Travel eSIM", "Local rates in 180+ countries", "24/7 travel support", "Priority roaming", "Airport lounge access"], countryCode: "GL", currency: "USD", isActive: true },
  ];
  const createdPlans = [];
  for (const p of plansData) createdPlans.push(await storage.createPlan(p));

  // Admin
  const admin = await storage.createUser({
    username: "admin", email: "admin@mvno.com", password: await hashPassword("admin123"),
    firstName: "System", lastName: "Admin", role: "admin", isActive: true, countryCode: "GB", currency: "GBP",
  });

  // Partners
  const partner1User = await storage.createUser({
    username: "techconnect", email: "contact@techconnect.co.uk", password: await hashPassword("partner123"),
    firstName: "TechConnect", lastName: "Ltd", role: "partner", isActive: true, countryCode: "GB", currency: "GBP",
  });
  const partner1 = await storage.createPartner({
    userId: partner1User.id, companyName: "TechConnect Ltd", contactEmail: "contact@techconnect.co.uk",
    contactPhone: "+44 20 7946 0958", commissionRate: "12", commissionType: "percentage", tier: "gold",
    isActive: true, countryCode: "GB", affiliateCode: "TECHCON1",
    addressLine1: "42 Silicon Way", addressLine2: "Tech Quarter", city: "London", state: "Greater London", postalCode: "EC2A 4NE", addressCountry: "GB",
    taxId: "GB123456789", taxRegNo: "VAT-2024-TC001",
    bankName: "Barclays Bank", bankAccountName: "TechConnect Ltd", bankAccountNumber: "12345678", bankSortCode: "20-30-40", bankSwift: "BARCGB22", bankIban: "GB29BARC20304012345678",
    contractStart: new Date("2024-01-01"), contractEnd: new Date("2026-12-31"),
  });

  const partner2User = await storage.createUser({
    username: "mobilehub", email: "info@mobilehub.com.au", password: await hashPassword("partner123"),
    firstName: "MobileHub", lastName: "AU", role: "partner", isActive: true, countryCode: "AU", currency: "AUD",
  });
  const partner2 = await storage.createPartner({
    userId: partner2User.id, companyName: "MobileHub Australia", contactEmail: "info@mobilehub.com.au",
    contactPhone: "+61 2 8765 4321", commissionRate: "15", commissionType: "percentage", tier: "platinum",
    isActive: true, countryCode: "AU", affiliateCode: "MOBHUB02",
    addressLine1: "Level 12, 200 George Street", city: "Sydney", state: "NSW", postalCode: "2000", addressCountry: "AU",
    taxId: "AU98765432100", taxRegNo: "ABN-98765432100",
    bankName: "Commonwealth Bank", bankAccountName: "MobileHub Pty Ltd", bankAccountNumber: "87654321", bankSortCode: "062-000", bankSwift: "CTBAAU2S",
    contractStart: new Date("2024-06-01"), contractEnd: new Date("2027-05-31"),
  });

  // Customers
  const customersData = [
    { username: "james_smith", email: "james.smith@email.com", firstName: "James", lastName: "Smith", phone: "+44 7700 900123", countryCode: "GB", currency: "GBP", partnerId: partner1.id },
    { username: "emma_wilson", email: "emma.wilson@email.com", firstName: "Emma", lastName: "Wilson", phone: "+44 7700 900456", countryCode: "GB", currency: "GBP", partnerId: partner1.id },
    { username: "sarah_jones", email: "sarah.jones@email.com", firstName: "Sarah", lastName: "Jones", phone: "+44 7700 900789", countryCode: "GB", currency: "GBP", partnerId: null },
    { username: "liam_brown", email: "liam.brown@email.com.au", firstName: "Liam", lastName: "Brown", phone: "+61 4 1234 5678", countryCode: "AU", currency: "AUD", partnerId: partner2.id },
    { username: "olivia_taylor", email: "olivia.taylor@email.com", firstName: "Olivia", lastName: "Taylor", phone: "+44 7700 900234", countryCode: "GB", currency: "GBP", partnerId: partner1.id },
  ];

  const createdCustomers = [];
  for (const c of customersData) {
    const customer = await storage.createUser({
      ...c, password: await hashPassword("customer123"), role: "customer", isActive: true,
    });
    createdCustomers.push(customer);
  }

  // KYC
  const kycData = [
    { userId: createdCustomers[0].id, status: "verified" as const, documentType: "passport", documentNumber: "GB12345678", addressLine1: "10 Downing Street", city: "London", postalCode: "SW1A 2AA", country: "GB", dateOfBirth: "1985-06-15" },
    { userId: createdCustomers[1].id, status: "verified" as const, documentType: "driving_license", documentNumber: "WILSO806156EM9QP", addressLine1: "42 Baker Street", city: "London", postalCode: "NW1 6XE", country: "GB", dateOfBirth: "1990-03-22" },
    { userId: createdCustomers[2].id, status: "submitted" as const, documentType: "passport", documentNumber: "GB98765432", addressLine1: "15 Oxford Street", city: "Manchester", postalCode: "M1 5AN", country: "GB", dateOfBirth: "1988-11-08" },
    { userId: createdCustomers[3].id, status: "verified" as const, documentType: "passport", documentNumber: "AU56789012", addressLine1: "123 Collins Street", city: "Melbourne", postalCode: "3000", country: "AU", dateOfBirth: "1992-01-30" },
    { userId: createdCustomers[4].id, status: "pending" as const, documentType: null, documentNumber: null, addressLine1: null, city: null, postalCode: null, country: "GB", dateOfBirth: null },
  ];
  for (const k of kycData) await storage.createKyc(k);

  // Subscriptions (sources/stages assigned after creation below)
  const subsData = [
    { userId: createdCustomers[0].id, planId: createdPlans[2].id, simNumber: "8944200000001234", simStatus: "active" as const, orderStatus: "completed" as const, portType: "port_in" as const, isActive: true },
    { userId: createdCustomers[1].id, planId: createdPlans[1].id, simNumber: "8944200000005678", simStatus: "active" as const, orderStatus: "completed" as const, portType: "new" as const, isActive: true },
    { userId: createdCustomers[2].id, planId: createdPlans[0].id, simNumber: "8944200000009012", simStatus: "active" as const, orderStatus: "completed" as const, portType: "port_in" as const, isActive: true },
    { userId: createdCustomers[3].id, planId: createdPlans[2].id, simNumber: "8944200000003456", simStatus: "active" as const, orderStatus: "completed" as const, portType: "new" as const, isActive: true },
    { userId: createdCustomers[4].id, planId: createdPlans[1].id, simNumber: null, simStatus: "inactive" as const, orderStatus: "pending" as const, portType: "port_in" as const, isActive: true },
    { userId: createdCustomers[0].id, planId: createdPlans[3].id, simNumber: "8944200000007890", simStatus: "active" as const, orderStatus: "completed" as const, portType: "new" as const, isActive: false },
    { userId: createdCustomers[1].id, planId: createdPlans[4].id, simNumber: null, simStatus: "inactive" as const, orderStatus: "failed" as const, portType: "port_out" as const, isActive: false },
    { userId: createdCustomers[2].id, planId: createdPlans[5].id, simNumber: "8944200000004321", simStatus: "active" as const, orderStatus: "completed" as const, portType: "new" as const, isActive: true },
    { userId: createdCustomers[3].id, planId: createdPlans[0].id, simNumber: null, simStatus: "inactive" as const, orderStatus: "cancelled" as const, portType: "port_out" as const, isActive: false },
    { userId: createdCustomers[4].id, planId: createdPlans[6].id, simNumber: "8944200000008765", simStatus: "active" as const, orderStatus: "processing" as const, portType: "port_in" as const, isActive: true },
  ];
  const createdSubs = [];
  for (const s of subsData) createdSubs.push(await storage.createSubscription(s));

  // Usage records (past 7 days)
  for (const customer of createdCustomers) {
    for (let d = 0; d < 7; d++) {
      const date = new Date();
      date.setDate(date.getDate() - d);
      const dataMb = (Math.random() * 200 + 50).toFixed(2);
      const voiceMin = (Math.random() * 30 + 5).toFixed(2);
      const smsCount = Math.floor(Math.random() * 15 + 2);
      const intlMin = (Math.random() * 5).toFixed(2);
      const sub = subsData.find((s) => s.userId === customer.id);
      const plan = sub ? createdPlans.find((p) => p.id === sub.planId) : createdPlans[0];
      const dataCost = (Number(dataMb) * Number(plan!.dataRatePerMb)).toFixed(4);
      const voiceCost = (Number(voiceMin) * Number(plan!.voiceRatePerMin)).toFixed(4);
      const smsCost = (smsCount * Number(plan!.smsRate)).toFixed(4);
      const intlCost = (Number(intlMin) * Number(plan!.intlRatePerMin)).toFixed(4);
      const totalCost = (Number(dataCost) + Number(voiceCost) + Number(smsCost) + Number(intlCost)).toFixed(4);
      await storage.createUsageRecord({
        userId: customer.id,
        subscriptionId: sub ? subsData.indexOf(sub).toString() : "0",
        date,
        dataMb, voiceMinutes: voiceMin, smsCount, intlMinutes: intlMin,
        dataCost, voiceCost, smsCost, intlCost, totalCost,
      });
    }
  }

  // Payments
  const paymentData = [
    { userId: createdCustomers[0].id, amount: "34.99", currency: "GBP", status: "completed" as const, paymentMethod: "card", transactionRef: "TXN-001-2026", description: "Premium Plan - Monthly", dueDate: new Date("2026-01-15"), paidAt: new Date("2026-01-14"), reconciled: true },
    { userId: createdCustomers[0].id, amount: "34.99", currency: "GBP", status: "completed" as const, paymentMethod: "card", transactionRef: "TXN-002-2026", description: "Premium Plan - Monthly", dueDate: new Date("2026-02-15"), paidAt: new Date("2026-02-13"), reconciled: false },
    { userId: createdCustomers[1].id, amount: "19.99", currency: "GBP", status: "completed" as const, paymentMethod: "card", transactionRef: "TXN-003-2026", description: "Essential Plan - Monthly", dueDate: new Date("2026-01-20"), paidAt: new Date("2026-01-20"), reconciled: true },
    { userId: createdCustomers[1].id, amount: "19.99", currency: "GBP", status: "pending" as const, paymentMethod: "card", transactionRef: "TXN-004-2026", description: "Essential Plan - Monthly", dueDate: new Date("2026-02-20"), paidAt: null, reconciled: false },
    { userId: createdCustomers[2].id, amount: "9.99", currency: "GBP", status: "completed" as const, paymentMethod: "bank_transfer", transactionRef: "TXN-005-2026", description: "Starter Plan - Monthly", dueDate: new Date("2026-01-10"), paidAt: new Date("2026-01-12"), reconciled: true },
    { userId: createdCustomers[2].id, amount: "9.99", currency: "GBP", status: "failed" as const, paymentMethod: "card", transactionRef: "TXN-006-2026", description: "Starter Plan - Monthly", dueDate: new Date("2026-02-10"), paidAt: null, reconciled: false },
    { userId: createdCustomers[3].id, amount: "34.99", currency: "AUD", status: "completed" as const, paymentMethod: "card", transactionRef: "TXN-007-2026", description: "Premium Plan - Monthly", dueDate: new Date("2026-01-25"), paidAt: new Date("2026-01-24"), reconciled: false },
    { userId: createdCustomers[4].id, amount: "19.99", currency: "GBP", status: "pending" as const, paymentMethod: null, transactionRef: null, description: "Essential Plan - Activation", dueDate: new Date("2026-02-28"), paidAt: null, reconciled: false },
  ];
  for (const p of paymentData) await storage.createPayment(p);

  // Payment reminders
  const reminderData = [
    { paymentId: "", userId: createdCustomers[1].id, reminderType: "email", scheduledDate: new Date("2026-02-17"), status: "scheduled" as const, message: "Your payment of \u00a319.99 is due on 20 Feb. Please ensure payment.", escalationLevel: 1 },
    { paymentId: "", userId: createdCustomers[1].id, reminderType: "email", scheduledDate: new Date("2026-02-24"), status: "scheduled" as const, message: "Friendly reminder: Your payment is now 4 days overdue.", escalationLevel: 2 },
    { paymentId: "", userId: createdCustomers[2].id, reminderType: "email", scheduledDate: new Date("2026-02-07"), status: "sent" as const, message: "Payment reminder: \u00a39.99 due on 10 Feb.", escalationLevel: 1, sentAt: new Date("2026-02-07") },
    { paymentId: "", userId: createdCustomers[2].id, reminderType: "email", scheduledDate: new Date("2026-02-14"), status: "sent" as const, message: "URGENT: Your payment is 4 days overdue.", escalationLevel: 2, sentAt: new Date("2026-02-14") },
    { paymentId: "", userId: createdCustomers[4].id, reminderType: "email", scheduledDate: new Date("2026-02-25"), status: "scheduled" as const, message: "Welcome! Your activation payment of \u00a319.99 is due.", escalationLevel: 1 },
  ];

  const allPayments = await storage.getPayments();
  for (const r of reminderData) {
    const matchingPayment = allPayments.find((p) => p.userId === r.userId && p.status !== "completed");
    if (matchingPayment) r.paymentId = matchingPayment.id;
    else r.paymentId = allPayments[0]?.id || "";
    await storage.createReminder(r);
  }

  await seedSimInventory();
  await seedOrderConfig();

  // Assign order sources and pipeline stages to subscriptions
  const allSources = await storage.getOrderSources();
  const allStages = await storage.getOrderPipelineStages();
  if (allSources.length >= 4 && allStages.length >= 4 && createdSubs.length > 0) {
    const sourceAssignments = [0, 3, 1, 2, 0, 1, 2, 3, 0, 2];
    const stageAssignments = [3, 2, 1, 3, 0, 3, 0, 2, 0, 1];
    for (let i = 0; i < createdSubs.length; i++) {
      const sourceIdx = sourceAssignments[i % sourceAssignments.length];
      const stageIdx = stageAssignments[i % stageAssignments.length];
      await storage.updateSubscription(createdSubs[i].id, {
        orderSourceId: allSources[sourceIdx].id,
        pipelineStageId: allStages[stageIdx].id,
      });
    }
  }

  console.log("Database seeded successfully!");
}

export async function seedOrderConfig() {
  const existing = await storage.getOrderSources();
  if (existing.length > 0) return;

  const sources = [
    { name: "Web", code: "web", description: "Orders placed through the website", isActive: true, sortOrder: 1 },
    { name: "In-Store", code: "instore", description: "Orders placed at physical retail locations", isActive: true, sortOrder: 2 },
    { name: "Online", code: "online", description: "Orders from online marketplace or app", isActive: true, sortOrder: 3 },
    { name: "Affiliate", code: "affiliate", description: "Orders from affiliate/influencer referral links", isActive: true, sortOrder: 4 },
  ];
  for (const s of sources) await storage.createOrderSource(s);

  const stages = [
    { name: "Lead", code: "lead", description: "Initial enquiry or interest", color: "#94a3b8", isActive: true, sortOrder: 1 },
    { name: "Booked", code: "booked", description: "Order placed and confirmed", color: "#3b82f6", isActive: true, sortOrder: 2 },
    { name: "Conversion", code: "conversion", description: "Customer activated and using service", color: "#f59e0b", isActive: true, sortOrder: 3 },
    { name: "Payment", code: "payment", description: "Payment received and reconciled", color: "#22c55e", isActive: true, sortOrder: 4 },
  ];
  for (const st of stages) await storage.createOrderPipelineStage(st);

  console.log("Order sources & pipeline stages seeded.");
}

export async function seedSimInventory() {
  const existing = await storage.getSimInventory();
  if (existing.length > 0) return;

  const inventoryData = [
    { countryCode: "GB", simType: "eSIM", totalStock: 5000, allocated: 1247, damaged: 23 },
    { countryCode: "GB", simType: "pSIM", totalStock: 3000, allocated: 892, damaged: 45 },
    { countryCode: "AU", simType: "eSIM", totalStock: 3500, allocated: 834, damaged: 12 },
    { countryCode: "AU", simType: "pSIM", totalStock: 2000, allocated: 567, damaged: 31 },
    { countryCode: "US", simType: "eSIM", totalStock: 8000, allocated: 2156, damaged: 38 },
    { countryCode: "US", simType: "pSIM", totalStock: 4500, allocated: 1423, damaged: 67 },
    { countryCode: "IN", simType: "eSIM", totalStock: 10000, allocated: 4521, damaged: 89 },
    { countryCode: "IN", simType: "pSIM", totalStock: 7500, allocated: 3890, damaged: 124 },
    { countryCode: "GL", simType: "eSIM", totalStock: 15000, allocated: 3782, damaged: 45 },
    { countryCode: "GL", simType: "pSIM", totalStock: 2000, allocated: 312, damaged: 18 },
  ];
  for (const inv of inventoryData) await storage.createSimInventory(inv);
  console.log("SIM inventory seeded.");
}
