import { useState, useCallback, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  ChevronUp, ChevronDown, Trash2, Plus, GripVertical,
  Type, BarChart3, HelpCircle, Mail, CreditCard,
  Megaphone, Layout, Sparkles, Star, Smartphone,
  Bell, Users, Shield, Navigation, Zap, X, Copy,
  ChevronRight, Eye, EyeOff, Palette, MousePointerClick
} from "lucide-react";
import type { CmsPage } from "@shared/schema";

export interface ContentBlock {
  id: string;
  type: string;
  [key: string]: any;
}

const BLOCK_COLORS: Record<string, string> = {
  hero: "bg-blue-500",
  features: "bg-emerald-500",
  stats: "bg-violet-500",
  text: "bg-slate-500",
  faq: "bg-amber-500",
  contact: "bg-rose-500",
  plans: "bg-cyan-500",
  cta: "bg-orange-500",
  app_header: "bg-blue-500",
  app_onboarding: "bg-emerald-500",
  app_usage_widget: "bg-violet-500",
  app_quick_actions: "bg-cyan-500",
  app_promotion: "bg-orange-500",
  app_profile_sections: "bg-rose-500",
  app_notifications: "bg-amber-500",
  app_security: "bg-slate-500",
};

const WEBSITE_BLOCK_TYPES = [
  { type: "hero", label: "Hero Section", icon: Layout, description: "Main banner with title, subtitle, and CTA button", color: "bg-blue-500" },
  { type: "features", label: "Features", icon: Star, description: "Showcase key features in a grid layout", color: "bg-emerald-500" },
  { type: "stats", label: "Statistics", icon: BarChart3, description: "Display key metrics and numbers", color: "bg-violet-500" },
  { type: "text", label: "Text Content", icon: Type, description: "Rich text paragraph with title", color: "bg-slate-500" },
  { type: "faq", label: "FAQ", icon: HelpCircle, description: "Frequently asked questions accordion", color: "bg-amber-500" },
  { type: "contact", label: "Contact", icon: Mail, description: "Contact information and form", color: "bg-rose-500" },
  { type: "plans", label: "Pricing Plans", icon: CreditCard, description: "Dynamic pricing plans grid", color: "bg-cyan-500" },
  { type: "cta", label: "Call to Action", icon: Megaphone, description: "Promotional CTA banner section", color: "bg-orange-500" },
];

const APP_BLOCK_TYPES = [
  { type: "app_header", label: "Header", icon: Layout, description: "App screen header with greeting", color: "bg-blue-500" },
  { type: "app_onboarding", label: "Onboarding", icon: Navigation, description: "Welcome and setup screens", color: "bg-emerald-500" },
  { type: "app_usage_widget", label: "Usage Widget", icon: BarChart3, description: "Data usage progress display", color: "bg-violet-500" },
  { type: "app_quick_actions", label: "Quick Actions", icon: Zap, description: "Action buttons grid", color: "bg-cyan-500" },
  { type: "app_promotion", label: "Promotion", icon: Megaphone, description: "Promotional banner", color: "bg-orange-500" },
  { type: "app_profile_sections", label: "Profile", icon: Users, description: "Profile menu sections", color: "bg-rose-500" },
  { type: "app_notifications", label: "Notifications", icon: Bell, description: "Push notification templates", color: "bg-amber-500" },
  { type: "app_security", label: "Security", icon: Shield, description: "Security options list", color: "bg-slate-500" },
];

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

function getDefaultBlockData(type: string): any {
  switch (type) {
    case "hero": return { title: "Welcome to Our Network", subtitle: "Fast, reliable mobile service", ctaText: "Get Started", ctaLink: "/plans", bgColor: "#1e40af" };
    case "features": return { title: "Why Choose Us", items: ["Nationwide 5G Coverage", "No Hidden Fees", "24/7 Support"] };
    case "stats": return { items: [{ label: "Customers", value: "50K+" }, { label: "Countries", value: "5" }, { label: "Uptime", value: "99.9%" }] };
    case "text": return { title: "About Us", body: "We are a next-generation mobile virtual network operator." };
    case "faq": return { title: "Frequently Asked Questions", items: [{ q: "How do I activate my SIM?", a: "Insert your SIM and follow the instructions." }] };
    case "contact": return { title: "Get In Touch", email: "support@mvno.com", phone: "+44 800 123 4567", address: "London, UK", showContactForm: true };
    case "plans": return { title: "Choose Your Plan", subtitle: "Simple, transparent pricing", showPlansGrid: true, footnote: "All plans include free EU roaming." };
    case "cta": return { title: "Ready to Switch?", subtitle: "Join thousands of happy customers", ctaText: "Sign Up Now", ctaLink: "/register" };
    case "app_header": return { title: "Hi, {{firstName}}", showAvatar: true };
    case "app_onboarding": return { screens: [{ title: "Welcome", subtitle: "Get started with your mobile service" }, { title: "Choose a Plan", subtitle: "Pick the perfect plan" }, { title: "Activate", subtitle: "Your SIM is ready" }] };
    case "app_usage_widget": return { showUsageWidget: true, dataLabel: "Data Usage", unit: "GB" };
    case "app_quick_actions": return { actions: ["Top Up", "View Plans", "Support", "Refer a Friend"] };
    case "app_promotion": return { title: "Upgrade to Premium", subtitle: "Get unlimited data for $34.99/mo", ctaText: "Upgrade Now" };
    case "app_profile_sections": return { sections: ["Personal Details", "Billing Info", "Notification Preferences", "Security Settings"], showAvatarUpload: true };
    case "app_notifications": return { templates: [{ trigger: "payment_success", title: "Payment Received", body: "Your payment of {{amount}} has been processed." }] };
    case "app_security": return { options: ["Change Password", "Two-Factor Authentication", "Biometric Login", "Active Sessions"] };
    default: return {};
  }
}

export function contentToBlocks(content: any, channel: string): ContentBlock[] {
  if (!content || typeof content !== "object") return [];
  if (content.blocks && Array.isArray(content.blocks)) return content.blocks;

  const blocks: ContentBlock[] = [];

  if (channel === "website") {
    if (content.title || content.subtitle || content.heroImage || content.ctaText) {
      blocks.push({ id: generateId(), type: "hero", title: content.title || "", subtitle: content.subtitle || "", ctaText: content.ctaText || "", ctaLink: content.ctaLink || "", bgColor: "#1e40af" });
    }
    if (content.body) {
      blocks.push({ id: generateId(), type: "text", title: content.title || "", body: content.body || "" });
    }
    if (content.sections) {
      for (const section of content.sections) {
        if (section.type === "features") {
          blocks.push({ id: generateId(), type: "features", title: section.title || "Features", items: section.items || [] });
        } else if (section.type === "stats") {
          blocks.push({ id: generateId(), type: "stats", items: section.items || [] });
        }
      }
    }
    if (content.showPlansGrid) {
      blocks.push({ id: generateId(), type: "plans", title: content.title || "Plans", subtitle: content.subtitle || "", showPlansGrid: true, footnote: content.footnote || "" });
    }
    if (content.showContactForm || content.email) {
      blocks.push({ id: generateId(), type: "contact", title: content.title || "Contact", email: content.email || "", phone: content.phone || "", address: content.address || "", showContactForm: content.showContactForm || false });
    }
    if (content.items && content.items[0]?.q) {
      blocks.push({ id: generateId(), type: "faq", title: content.title || "FAQ", items: content.items });
    }
    if (content.lastUpdated) {
      blocks.push({ id: generateId(), type: "text", title: content.title || "", body: content.body || "", lastUpdated: content.lastUpdated });
    }
  } else {
    if (content.heroTitle || content.title) {
      blocks.push({ id: generateId(), type: "app_header", title: content.heroTitle || content.title || "", showAvatar: true });
    }
    if (content.screens) {
      blocks.push({ id: generateId(), type: "app_onboarding", screens: content.screens });
    }
    if (content.showUsageWidget) {
      blocks.push({ id: generateId(), type: "app_usage_widget", showUsageWidget: true, dataLabel: "Data Usage", unit: "GB" });
    }
    if (content.quickActions) {
      blocks.push({ id: generateId(), type: "app_quick_actions", actions: content.quickActions });
    }
    if (content.promotionBanner) {
      blocks.push({ id: generateId(), type: "app_promotion", ...content.promotionBanner });
    }
    if (content.sections && Array.isArray(content.sections) && typeof content.sections[0] === "string") {
      blocks.push({ id: generateId(), type: "app_profile_sections", sections: content.sections, showAvatarUpload: content.showAvatarUpload || false });
    }
    if (content.templates) {
      blocks.push({ id: generateId(), type: "app_notifications", templates: content.templates });
    }
  }

  if (blocks.length === 0) {
    blocks.push({ id: generateId(), type: channel === "website" ? "hero" : "app_header", ...getDefaultBlockData(channel === "website" ? "hero" : "app_header") });
  }

  return blocks;
}

export function blocksToContent(blocks: ContentBlock[]): any {
  return { blocks };
}

function getBlockSummary(block: ContentBlock): string {
  switch (block.type) {
    case "hero": return block.title || "Hero Section";
    case "features": return `${(block.items || []).length} features`;
    case "stats": return `${(block.items || []).length} metrics`;
    case "text": return block.title || "Text content";
    case "faq": return `${(block.items || []).length} questions`;
    case "contact": return block.email || "Contact info";
    case "plans": return block.title || "Pricing plans";
    case "cta": return block.title || "Call to action";
    case "app_header": return block.title || "App header";
    case "app_onboarding": return `${(block.screens || []).length} screens`;
    case "app_usage_widget": return block.dataLabel || "Usage widget";
    case "app_quick_actions": return `${(block.actions || []).length} actions`;
    case "app_promotion": return block.title || "Promotion";
    case "app_profile_sections": return `${(block.sections || []).length} sections`;
    case "app_notifications": return `${(block.templates || []).length} templates`;
    case "app_security": return `${(block.options || []).length} options`;
    default: return block.type;
  }
}

function InsertPoint({ onInsert, channel }: { onInsert: (type: string) => void; channel: string }) {
  const [showPicker, setShowPicker] = useState(false);
  const blockTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;

  return (
    <div className="relative group py-1">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-px bg-border group-hover:bg-primary/30 transition-colors" />
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="w-6 h-6 rounded-full border border-dashed border-muted-foreground/30 flex items-center justify-center text-muted-foreground/50 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all opacity-0 group-hover:opacity-100 focus:opacity-100"
          data-testid="button-insert-block"
        >
          <Plus className="w-3 h-3" />
        </button>
        <div className="flex-1 h-px bg-border group-hover:bg-primary/30 transition-colors" />
      </div>
      {showPicker && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowPicker(false)} />
          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-50 w-[340px] bg-popover border rounded-md shadow-lg p-3">
            <p className="text-xs font-medium text-muted-foreground mb-2">Insert block</p>
            <div className="grid grid-cols-2 gap-1.5">
              {blockTypes.map((bt) => (
                <button
                  key={bt.type}
                  onClick={() => { onInsert(bt.type); setShowPicker(false); }}
                  className="flex items-center gap-2 p-2 rounded-md text-left hover:bg-accent transition-colors"
                  data-testid={`insert-block-${bt.type}`}
                >
                  <div className={`w-7 h-7 rounded-md ${bt.color} flex items-center justify-center shrink-0`}>
                    <bt.icon className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{bt.label}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{bt.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function HeroBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Content</p>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Headline</Label>
          <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} data-testid="input-hero-title" placeholder="Enter your main headline" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Subheading</Label>
          <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} data-testid="input-hero-subtitle" placeholder="Supporting text below the headline" />
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Button</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Button Label</Label>
            <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} placeholder="Get Started" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Button Link</Label>
            <Input value={block.ctaLink || ""} onChange={(e) => onChange({ ...block, ctaLink: e.target.value })} placeholder="/plans" />
          </div>
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Palette className="w-3 h-3" />Style
        </p>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Background Color</Label>
          <div className="flex items-center gap-2">
            <input type="color" value={block.bgColor || "#1e40af"} onChange={(e) => onChange({ ...block, bgColor: e.target.value })} className="w-9 h-9 rounded-md cursor-pointer border border-border" />
            <Input value={block.bgColor || "#1e40af"} onChange={(e) => onChange({ ...block, bgColor: e.target.value })} className="flex-1 font-mono text-sm" />
          </div>
        </div>
      </div>
    </div>
  );
}

function FeaturesBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: string[] = block.items || [];
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Section Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="Features section heading" />
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Feature Items</p>
        <div className="space-y-1.5">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2 group">
              <div className="w-5 h-5 rounded bg-emerald-500/10 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-medium text-emerald-600">{i + 1}</span>
              </div>
              <Input value={item} onChange={(e) => { const newItems = [...items]; newItems[i] = e.target.value; onChange({ ...block, items: newItems }); }} className="flex-1" data-testid={`input-feature-${i}`} />
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={() => onChange({ ...block, items: [...items, "New Feature"] })} data-testid="button-add-feature">
          <Plus className="w-3.5 h-3.5 mr-1.5" />Add Feature
        </Button>
      </div>
    </div>
  );
}

function StatsBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: { label: string; value: string }[] = block.items || [];
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Metrics</p>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2 group">
            <div className="w-5 h-5 rounded bg-violet-500/10 flex items-center justify-center shrink-0">
              <BarChart3 className="w-3 h-3 text-violet-600" />
            </div>
            <Input value={item.value} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], value: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Value" className="w-24" />
            <Input value={item.label} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], label: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Label" className="flex-1" />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, items: [...items, { label: "Label", value: "0" }] })}>
        <Plus className="w-3.5 h-3.5 mr-1.5" />Add Metric
      </Button>
    </div>
  );
}

function TextBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="Section heading" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Body Text</Label>
        <Textarea value={block.body || ""} onChange={(e) => onChange({ ...block, body: e.target.value })} className="min-h-[120px] resize-y" placeholder="Write your content here..." />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Last Updated (optional)</Label>
        <Input value={block.lastUpdated || ""} onChange={(e) => onChange({ ...block, lastUpdated: e.target.value })} placeholder="e.g., 2026-01-01" type="date" />
      </div>
    </div>
  );
}

function FaqBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: { q: string; a: string }[] = block.items || [];
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Section Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="FAQ section heading" />
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Questions</p>
        {items.map((item, i) => (
          <div key={i} className="border rounded-md p-3 space-y-2 bg-muted/20">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">Q{i + 1}</span>
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
            <Input value={item.q} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], q: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Question" />
            <Textarea value={item.a} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], a: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Answer" className="min-h-[60px] resize-y" />
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => onChange({ ...block, items: [...items, { q: "New Question?", a: "Answer here." }] })}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />Add Question
        </Button>
      </div>
    </div>
  );
}

function ContactBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="Contact section heading" />
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Contact Details</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Email</Label>
            <Input value={block.email || ""} onChange={(e) => onChange({ ...block, email: e.target.value })} placeholder="email@example.com" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Phone</Label>
            <Input value={block.phone || ""} onChange={(e) => onChange({ ...block, phone: e.target.value })} placeholder="+1 234 567 890" />
          </div>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Address</Label>
          <Input value={block.address || ""} onChange={(e) => onChange({ ...block, address: e.target.value })} placeholder="Street, City, Country" />
        </div>
      </div>
      <div className="flex items-center justify-between p-3 rounded-md bg-muted/20">
        <div>
          <p className="text-sm font-medium">Contact Form</p>
          <p className="text-xs text-muted-foreground">Show an embedded contact form below details</p>
        </div>
        <Switch checked={block.showContactForm || false} onCheckedChange={(v) => onChange({ ...block, showContactForm: v })} />
      </div>
    </div>
  );
}

function PlansBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="Pricing section heading" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} placeholder="Supporting text" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Footnote</Label>
        <Input value={block.footnote || ""} onChange={(e) => onChange({ ...block, footnote: e.target.value })} placeholder="e.g., All plans include free EU roaming" />
      </div>
      <div className="flex items-center justify-between p-3 rounded-md bg-muted/20">
        <div>
          <p className="text-sm font-medium">Dynamic Plans Grid</p>
          <p className="text-xs text-muted-foreground">Automatically loads plans from your database</p>
        </div>
        <Switch checked={block.showPlansGrid !== false} onCheckedChange={(v) => onChange({ ...block, showPlansGrid: v })} />
      </div>
    </div>
  );
}

function CtaBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Content</p>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Headline</Label>
          <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="Call to action headline" data-testid="input-cta-title" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
          <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} placeholder="Supporting message" data-testid="input-cta-subtitle" />
        </div>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
          <MousePointerClick className="w-3 h-3" />Button
        </p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Button Text</Label>
            <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} placeholder="Sign Up Now" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Button Link</Label>
            <Input value={block.ctaLink || ""} onChange={(e) => onChange({ ...block, ctaLink: e.target.value })} placeholder="/register" />
          </div>
        </div>
      </div>
    </div>
  );
}

function AppHeaderEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Greeting Text</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder='e.g., Hi, {{firstName}}' />
        <p className="text-[10px] text-muted-foreground mt-1">Use {"{{firstName}}"} to personalize the greeting</p>
      </div>
      <div className="flex items-center justify-between p-3 rounded-md bg-muted/20">
        <div>
          <p className="text-sm font-medium">User Avatar</p>
          <p className="text-xs text-muted-foreground">Show user profile picture in header</p>
        </div>
        <Switch checked={block.showAvatar !== false} onCheckedChange={(v) => onChange({ ...block, showAvatar: v })} />
      </div>
    </div>
  );
}

function AppOnboardingEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const screens: { title: string; subtitle: string }[] = block.screens || [];
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Onboarding Screens</p>
      <div className="space-y-2">
        {screens.map((screen, i) => (
          <div key={i} className="border rounded-md p-3 space-y-2 bg-muted/20">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <span className="text-[10px] font-bold text-emerald-600">{i + 1}</span>
                </div>
                <span className="text-xs font-medium">Screen {i + 1}</span>
              </div>
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, screens: screens.filter((_, j) => j !== i) })}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
            <Input value={screen.title} onChange={(e) => { const n = [...screens]; n[i] = { ...n[i], title: e.target.value }; onChange({ ...block, screens: n }); }} placeholder="Screen title" />
            <Input value={screen.subtitle} onChange={(e) => { const n = [...screens]; n[i] = { ...n[i], subtitle: e.target.value }; onChange({ ...block, screens: n }); }} placeholder="Screen description" />
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, screens: [...screens, { title: "New Screen", subtitle: "Description" }] })}>
        <Plus className="w-3.5 h-3.5 mr-1.5" />Add Screen
      </Button>
    </div>
  );
}

function AppQuickActionsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const actions: string[] = block.actions || [];
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Quick Action Buttons</p>
      <div className="space-y-1.5">
        {actions.map((action, i) => (
          <div key={i} className="flex items-center gap-2 group">
            <div className="w-5 h-5 rounded bg-cyan-500/10 flex items-center justify-center shrink-0">
              <Zap className="w-3 h-3 text-cyan-600" />
            </div>
            <Input value={action} onChange={(e) => { const n = [...actions]; n[i] = e.target.value; onChange({ ...block, actions: n }); }} className="flex-1" />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, actions: actions.filter((_, j) => j !== i) })} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, actions: [...actions, "New Action"] })}>
        <Plus className="w-3.5 h-3.5 mr-1.5" />Add Action
      </Button>
    </div>
  );
}

function AppPromotionEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder="Promotion headline" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} placeholder="Supporting message" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Button Text</Label>
        <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} placeholder="Upgrade Now" />
      </div>
    </div>
  );
}

function AppProfileEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const sections: string[] = block.sections || [];
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between p-3 rounded-md bg-muted/20">
        <div>
          <p className="text-sm font-medium">Avatar Upload</p>
          <p className="text-xs text-muted-foreground">Allow users to upload profile pictures</p>
        </div>
        <Switch checked={block.showAvatarUpload || false} onCheckedChange={(v) => onChange({ ...block, showAvatarUpload: v })} />
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Menu Sections</p>
        <div className="space-y-1.5">
          {sections.map((section, i) => (
            <div key={i} className="flex items-center gap-2 group">
              <div className="w-5 h-5 rounded bg-rose-500/10 flex items-center justify-center shrink-0">
                <span className="text-[10px] font-medium text-rose-600">{i + 1}</span>
              </div>
              <Input value={section} onChange={(e) => { const n = [...sections]; n[i] = e.target.value; onChange({ ...block, sections: n }); }} className="flex-1" />
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, sections: sections.filter((_, j) => j !== i) })} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={() => onChange({ ...block, sections: [...sections, "New Section"] })}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />Add Section
        </Button>
      </div>
    </div>
  );
}

function AppNotificationsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const templates: { trigger: string; title: string; body: string }[] = block.templates || [];
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Notification Templates</p>
      {templates.map((t, i) => (
        <div key={i} className="border rounded-md p-3 space-y-2 bg-muted/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-amber-500" />
              <span className="text-xs font-medium">Template {i + 1}</span>
            </div>
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, templates: templates.filter((_, j) => j !== i) })}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Trigger Event</Label>
            <Input value={t.trigger} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], trigger: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="e.g., payment_success" className="font-mono text-sm" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
            <Input value={t.title} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], title: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Notification title" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Body</Label>
            <Textarea value={t.body} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], body: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Notification body text" className="min-h-[60px] resize-y" />
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, templates: [...templates, { trigger: "event_name", title: "New Notification", body: "Template body text." }] })}>
        <Plus className="w-3.5 h-3.5 mr-1.5" />Add Template
      </Button>
    </div>
  );
}

function AppSecurityEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const options: string[] = block.options || [];
  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Security Options</p>
      <div className="space-y-1.5">
        {options.map((opt, i) => (
          <div key={i} className="flex items-center gap-2 group">
            <div className="w-5 h-5 rounded bg-slate-500/10 flex items-center justify-center shrink-0">
              <Shield className="w-3 h-3 text-slate-600" />
            </div>
            <Input value={opt} onChange={(e) => { const n = [...options]; n[i] = e.target.value; onChange({ ...block, options: n }); }} className="flex-1" />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, options: options.filter((_, j) => j !== i) })} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, options: [...options, "New Option"] })}>
        <Plus className="w-3.5 h-3.5 mr-1.5" />Add Option
      </Button>
    </div>
  );
}

function AppUsageWidgetEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Widget Label</Label>
        <Input value={block.dataLabel || ""} onChange={(e) => onChange({ ...block, dataLabel: e.target.value })} placeholder="e.g., Data Usage" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Unit</Label>
        <Input value={block.unit || ""} onChange={(e) => onChange({ ...block, unit: e.target.value })} placeholder="e.g., GB, MB" />
      </div>
    </div>
  );
}

function getBlockEditor(block: ContentBlock, onChange: (b: ContentBlock) => void) {
  switch (block.type) {
    case "hero": return <HeroBlockEditor block={block} onChange={onChange} />;
    case "features": return <FeaturesBlockEditor block={block} onChange={onChange} />;
    case "stats": return <StatsBlockEditor block={block} onChange={onChange} />;
    case "text": return <TextBlockEditor block={block} onChange={onChange} />;
    case "faq": return <FaqBlockEditor block={block} onChange={onChange} />;
    case "contact": return <ContactBlockEditor block={block} onChange={onChange} />;
    case "plans": return <PlansBlockEditor block={block} onChange={onChange} />;
    case "cta": return <CtaBlockEditor block={block} onChange={onChange} />;
    case "app_header": return <AppHeaderEditor block={block} onChange={onChange} />;
    case "app_onboarding": return <AppOnboardingEditor block={block} onChange={onChange} />;
    case "app_usage_widget": return <AppUsageWidgetEditor block={block} onChange={onChange} />;
    case "app_quick_actions": return <AppQuickActionsEditor block={block} onChange={onChange} />;
    case "app_promotion": return <AppPromotionEditor block={block} onChange={onChange} />;
    case "app_profile_sections": return <AppProfileEditor block={block} onChange={onChange} />;
    case "app_notifications": return <AppNotificationsEditor block={block} onChange={onChange} />;
    case "app_security": return <AppSecurityEditor block={block} onChange={onChange} />;
    default: return <p className="text-sm text-muted-foreground">Unknown block type: {block.type}</p>;
  }
}

function getBlockInfo(type: string, channel: string) {
  const allTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;
  return allTypes.find((t) => t.type === type) || { type, label: type, icon: Layout, description: "", color: "bg-slate-500" };
}

export function VisualBlockEditor({ blocks, onChange, channel }: {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  channel: string;
}) {
  const [expandedBlocks, setExpandedBlocks] = useState<Set<string>>(() => new Set(blocks.length > 0 ? [blocks[0]?.id] : []));
  const [showBottomPalette, setShowBottomPalette] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const toggleExpand = useCallback((id: string) => {
    setExpandedBlocks((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleMove = useCallback((index: number, direction: number) => {
    const newBlocks = [...blocks];
    const target = index + direction;
    if (target < 0 || target >= newBlocks.length) return;
    [newBlocks[index], newBlocks[target]] = [newBlocks[target], newBlocks[index]];
    onChange(newBlocks);
  }, [blocks, onChange]);

  const handleDelete = useCallback((id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
    setExpandedBlocks((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, [blocks, onChange]);

  const handleBlockChange = useCallback((updated: ContentBlock) => {
    onChange(blocks.map((b) => (b.id === updated.id ? updated : b)));
  }, [blocks, onChange]);

  const handleAddBlock = useCallback((type: string) => {
    const newBlock: ContentBlock = { id: generateId(), type, ...getDefaultBlockData(type) };
    onChange([...blocks, newBlock]);
    setShowBottomPalette(false);
    setExpandedBlocks((prev) => { const next = new Set(Array.from(prev)); next.add(newBlock.id); return next; });
  }, [blocks, onChange]);

  const handleInsertBlock = useCallback((index: number, type: string) => {
    const newBlock: ContentBlock = { id: generateId(), type, ...getDefaultBlockData(type) };
    const newBlocks = [...blocks];
    newBlocks.splice(index, 0, newBlock);
    onChange(newBlocks);
    setExpandedBlocks((prev) => { const next = new Set(Array.from(prev)); next.add(newBlock.id); return next; });
  }, [blocks, onChange]);

  const handleDuplicate = useCallback((block: ContentBlock) => {
    const dup: ContentBlock = { ...JSON.parse(JSON.stringify(block)), id: generateId() };
    const idx = blocks.findIndex((b) => b.id === block.id);
    const newBlocks = [...blocks];
    newBlocks.splice(idx + 1, 0, dup);
    onChange(newBlocks);
    setExpandedBlocks((prev) => { const next = new Set(Array.from(prev)); next.add(dup.id); return next; });
  }, [blocks, onChange]);

  const handleDragStart = useCallback((index: number) => {
    setDragIndex(index);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  }, []);

  const handleDrop = useCallback((targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      setDragIndex(null);
      setDragOverIndex(null);
      return;
    }
    const newBlocks = [...blocks];
    const [moved] = newBlocks.splice(dragIndex, 1);
    newBlocks.splice(targetIndex, 0, moved);
    onChange(newBlocks);
    setDragIndex(null);
    setDragOverIndex(null);
  }, [dragIndex, blocks, onChange]);

  const handleDragEnd = useCallback(() => {
    setDragIndex(null);
    setDragOverIndex(null);
  }, []);

  const blockTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;

  return (
    <div className="space-y-0" data-testid="visual-block-editor">
      {blocks.length === 0 && (
        <div className="border-2 border-dashed rounded-md p-8 text-center">
          <Layout className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium mb-1">Start building your page</p>
          <p className="text-xs text-muted-foreground mb-4">Add your first content block to get started</p>
          <Button variant="outline" onClick={() => setShowBottomPalette(true)} data-testid="button-add-block">
            <Plus className="w-4 h-4 mr-1.5" />Add Block
          </Button>
        </div>
      )}

      {blocks.map((block, index) => {
        const info = getBlockInfo(block.type, channel);
        const isExpanded = expandedBlocks.has(block.id);
        const isDragging = dragIndex === index;
        const isDragOver = dragOverIndex === index && dragIndex !== index;

        return (
          <div key={block.id}>
            {index === 0 && <InsertPoint onInsert={(type) => handleInsertBlock(0, type)} channel={channel} />}
            <div
              className={`border rounded-md transition-all ${isDragging ? "opacity-50 scale-[0.98]" : ""} ${isDragOver ? "ring-2 ring-primary ring-offset-2" : ""} ${isExpanded ? "shadow-sm" : ""}`}
              draggable
              onDragStart={() => handleDragStart(index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={() => handleDrop(index)}
              onDragEnd={handleDragEnd}
              data-testid={`block-${block.type}-${index}`}
            >
              <div
                className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer select-none rounded-t-md ${isExpanded ? "border-b" : "rounded-b-md"}`}
                onClick={() => toggleExpand(block.id)}
              >
                <div className="cursor-grab active:cursor-grabbing p-0.5" onClick={(e) => e.stopPropagation()}>
                  <GripVertical className="w-4 h-4 text-muted-foreground/40" />
                </div>
                <div className={`w-7 h-7 rounded-md ${BLOCK_COLORS[block.type] || "bg-slate-500"} flex items-center justify-center shrink-0`}>
                  <info.icon className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{info.label}</p>
                  {!isExpanded && (
                    <p className="text-[11px] text-muted-foreground truncate">{getBlockSummary(block)}</p>
                  )}
                </div>
                <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" onClick={() => handleMove(index, -1)} disabled={index === 0} data-testid={`block-move-up-${index}`} className="h-7 w-7">
                    <ChevronUp className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleMove(index, 1)} disabled={index === blocks.length - 1} data-testid={`block-move-down-${index}`} className="h-7 w-7">
                    <ChevronDown className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDuplicate(block)} className="h-7 w-7" data-testid={`block-duplicate-${index}`}>
                    <Copy className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(block.id)} data-testid={`block-delete-${index}`} className="h-7 w-7">
                    <Trash2 className="w-3.5 h-3.5 text-destructive" />
                  </Button>
                  <ChevronRight className={`w-4 h-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                </div>
              </div>
              {isExpanded && (
                <div className="p-4">
                  {getBlockEditor(block, handleBlockChange)}
                </div>
              )}
            </div>
            <InsertPoint onInsert={(type) => handleInsertBlock(index + 1, type)} channel={channel} />
          </div>
        );
      })}

      {blocks.length > 0 && (
        <>
          {showBottomPalette ? (
            <div className="border rounded-md p-4 bg-muted/5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <p className="text-sm font-medium">Choose a block type</p>
                <Button variant="ghost" size="icon" onClick={() => setShowBottomPalette(false)} className="h-7 w-7">
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {blockTypes.map((bt) => (
                  <button
                    key={bt.type}
                    onClick={() => handleAddBlock(bt.type)}
                    className="flex items-center gap-3 p-3 rounded-md text-left border bg-background hover:bg-accent transition-colors"
                    data-testid={`add-block-${bt.type}`}
                  >
                    <div className={`w-9 h-9 rounded-md ${bt.color} flex items-center justify-center shrink-0`}>
                      <bt.icon className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{bt.label}</p>
                      <p className="text-[11px] text-muted-foreground leading-tight">{bt.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <Button variant="outline" className="w-full border-dashed h-12" onClick={() => setShowBottomPalette(true)} data-testid="button-add-block">
              <Plus className="w-4 h-4 mr-2" />
              Add Block
            </Button>
          )}
        </>
      )}
    </div>
  );
}

export function AppPhonePreview({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="flex justify-center" data-testid="app-phone-preview">
      <div className="w-[300px] bg-background border-2 border-foreground/20 rounded-[2rem] p-2 shadow-lg">
        <div className="w-16 h-1 bg-foreground/20 rounded-full mx-auto mb-2" />
        <div className="bg-muted/30 rounded-[1.5rem] overflow-hidden min-h-[520px] max-h-[520px] overflow-y-auto">
          <div className="p-4 space-y-3">
            {blocks.length === 0 && (
              <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                <p className="text-sm">Add blocks to preview</p>
              </div>
            )}
            {blocks.map((block) => (
              <AppBlockPreviewItem key={block.id} block={block} />
            ))}
          </div>
        </div>
        <div className="w-10 h-1 bg-foreground/20 rounded-full mx-auto mt-2" />
      </div>
    </div>
  );
}

function AppBlockPreviewItem({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "app_header":
      return (
        <div className="flex items-center justify-between pb-2 border-b border-border/50">
          <div>
            <p className="text-sm font-semibold">{block.title || "Hello"}</p>
            <p className="text-[10px] text-muted-foreground">Welcome back</p>
          </div>
          {block.showAvatar && (
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <Users className="w-4 h-4 text-primary" />
            </div>
          )}
        </div>
      );
    case "app_onboarding":
      return (
        <div className="space-y-2">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Onboarding</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {(block.screens || []).map((s: any, i: number) => (
              <div key={i} className="min-w-[100px] border rounded-lg p-2 bg-background text-center shrink-0">
                <div className="w-6 h-6 bg-primary/10 rounded-full mx-auto mb-1">
                  <Sparkles className="w-3 h-3 text-primary m-auto mt-1.5" />
                </div>
                <p className="text-[10px] font-medium truncate">{s.title}</p>
                <p className="text-[8px] text-muted-foreground truncate">{s.subtitle}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case "app_usage_widget":
      return (
        <div className="border rounded-lg p-3 bg-background">
          <p className="text-[10px] text-muted-foreground mb-1">{block.dataLabel || "Data Usage"}</p>
          <div className="flex items-end gap-1 mb-1">
            <span className="text-lg font-bold">4.2</span>
            <span className="text-[10px] text-muted-foreground mb-0.5">/ 10 {block.unit || "GB"}</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full"><div className="h-1.5 bg-primary rounded-full w-[42%]" /></div>
        </div>
      );
    case "app_quick_actions":
      return (
        <div className="grid grid-cols-2 gap-1.5">
          {(block.actions || []).map((action: string, i: number) => (
            <div key={i} className="border rounded-lg p-2 text-center bg-background">
              <div className="w-5 h-5 bg-primary/10 rounded-md mx-auto mb-1 flex items-center justify-center">
                <Zap className="w-3 h-3 text-primary" />
              </div>
              <p className="text-[9px] font-medium truncate">{action}</p>
            </div>
          ))}
        </div>
      );
    case "app_promotion":
      return (
        <div className="rounded-lg p-3 bg-primary/10 border border-primary/20">
          <p className="text-xs font-semibold">{block.title}</p>
          <p className="text-[10px] text-muted-foreground">{block.subtitle}</p>
          {block.ctaText && (
            <div className="mt-2">
              <span className="text-[9px] bg-primary text-primary-foreground px-2 py-0.5 rounded-md">{block.ctaText}</span>
            </div>
          )}
        </div>
      );
    case "app_profile_sections":
      return (
        <div className="space-y-1">
          {block.showAvatarUpload && (
            <div className="flex justify-center pb-2">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Users className="w-5 h-5 text-muted-foreground" />
              </div>
            </div>
          )}
          {(block.sections || []).map((section: string, i: number) => (
            <div key={i} className="flex items-center gap-2 p-2 rounded-md border bg-background">
              <div className="w-4 h-4 rounded bg-muted" />
              <span className="text-[10px]">{section}</span>
            </div>
          ))}
        </div>
      );
    case "app_notifications":
      return (
        <div className="space-y-1.5">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Notifications</p>
          {(block.templates || []).map((t: any, i: number) => (
            <div key={i} className="border rounded-md p-2 bg-background">
              <div className="flex items-center gap-1 mb-0.5">
                <Bell className="w-3 h-3 text-primary" />
                <span className="text-[10px] font-medium">{t.title}</span>
              </div>
              <p className="text-[8px] text-muted-foreground">{t.body}</p>
            </div>
          ))}
        </div>
      );
    case "app_security":
      return (
        <div className="space-y-1">
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Security</p>
          {(block.options || []).map((opt: string, i: number) => (
            <div key={i} className="flex items-center justify-between p-2 rounded-md border bg-background">
              <span className="text-[10px]">{opt}</span>
              <Shield className="w-3 h-3 text-muted-foreground" />
            </div>
          ))}
        </div>
      );
    default:
      return <div className="text-[10px] text-muted-foreground p-2">Unknown: {block.type}</div>;
  }
}

export function WebsiteBlocksPreview({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="space-y-0 border rounded-md overflow-hidden bg-background" data-testid="website-blocks-preview">
      {blocks.length === 0 && (
        <div className="flex items-center justify-center h-[300px] text-muted-foreground">
          <p className="text-sm">Add blocks to see preview</p>
        </div>
      )}
      {blocks.map((block) => (
        <WebsiteBlockPreviewItem key={block.id} block={block} />
      ))}
    </div>
  );
}

function WebsiteBlockPreviewItem({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "hero":
      return (
        <div className="p-8 text-center text-white" style={{ backgroundColor: block.bgColor || "#1e40af" }}>
          <h1 className="text-2xl font-bold mb-2">{block.title || "Hero Title"}</h1>
          <p className="text-sm opacity-90 mb-4">{block.subtitle}</p>
          {block.ctaText && (
            <span className="inline-block bg-white text-black px-4 py-1.5 rounded-md text-sm font-medium">{block.ctaText}</span>
          )}
        </div>
      );
    case "features":
      return (
        <div className="p-6">
          {block.title && <h2 className="text-lg font-semibold mb-4 text-center">{block.title}</h2>}
          <div className="grid grid-cols-2 gap-3">
            {(block.items || []).map((item: string, i: number) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30">
                <Sparkles className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      );
    case "stats":
      return (
        <div className="p-6 bg-muted/20">
          <div className="flex justify-around gap-4 flex-wrap">
            {(block.items || []).map((item: any, i: number) => (
              <div key={i} className="text-center">
                <p className="text-xl font-bold">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case "text":
      return (
        <div className="p-6">
          {block.title && <h2 className="text-lg font-semibold mb-2">{block.title}</h2>}
          {block.body && <p className="text-sm text-muted-foreground leading-relaxed">{block.body}</p>}
          {block.lastUpdated && <p className="text-xs text-muted-foreground mt-2">Last updated: {block.lastUpdated}</p>}
        </div>
      );
    case "faq":
      return (
        <div className="p-6">
          {block.title && <h2 className="text-lg font-semibold mb-4">{block.title}</h2>}
          <div className="space-y-3">
            {(block.items || []).map((item: any, i: number) => (
              <div key={i} className="border rounded-md p-3">
                <p className="text-sm font-medium mb-1">{item.q}</p>
                <p className="text-xs text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      );
    case "contact":
      return (
        <div className="p-6">
          {block.title && <h2 className="text-lg font-semibold mb-3">{block.title}</h2>}
          <div className="space-y-1 text-sm">
            {block.email && <p>{block.email}</p>}
            {block.phone && <p>{block.phone}</p>}
            {block.address && <p className="text-muted-foreground">{block.address}</p>}
          </div>
          {block.showContactForm && (
            <div className="mt-4 space-y-2">
              <div className="h-8 bg-muted rounded-md" />
              <div className="h-8 bg-muted rounded-md" />
              <div className="h-16 bg-muted rounded-md" />
              <div className="h-8 bg-primary/20 rounded-md w-24" />
            </div>
          )}
        </div>
      );
    case "plans":
      return (
        <div className="p-6 text-center">
          {block.title && <h2 className="text-lg font-semibold mb-1">{block.title}</h2>}
          {block.subtitle && <p className="text-sm text-muted-foreground mb-4">{block.subtitle}</p>}
          {block.showPlansGrid && (
            <div className="grid grid-cols-3 gap-2">
              {["Basic", "Standard", "Premium"].map((name) => (
                <div key={name} className="border rounded-md p-3">
                  <p className="text-sm font-medium">{name}</p>
                  <p className="text-xs text-muted-foreground">from plans DB</p>
                </div>
              ))}
            </div>
          )}
          {block.footnote && <p className="text-xs text-muted-foreground mt-3">{block.footnote}</p>}
        </div>
      );
    case "cta":
      return (
        <div className="p-8 bg-primary/5 text-center">
          <h2 className="text-lg font-bold mb-1">{block.title}</h2>
          <p className="text-sm text-muted-foreground mb-3">{block.subtitle}</p>
          {block.ctaText && (
            <span className="inline-block bg-primary text-primary-foreground px-4 py-1.5 rounded-md text-sm font-medium">{block.ctaText}</span>
          )}
        </div>
      );
    default:
      return <div className="p-4 text-sm text-muted-foreground">Unknown block: {block.type}</div>;
  }
}