import { useState, useCallback, useRef, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChevronUp, ChevronDown, Trash2, Plus, GripVertical,
  Type, BarChart3, HelpCircle, Mail, CreditCard,
  Megaphone, Layout, Sparkles, Star, Smartphone,
  Bell, Users, Shield, Navigation, Zap, X, Copy,
  ChevronRight, Eye, EyeOff, Palette, MousePointerClick,
  Settings, Move, AlignLeft, AlignCenter, AlignRight,
  Bold, ArrowUp, ArrowDown, Layers, PanelRightOpen,
  PanelRightClose, Image, Grip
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

const BLOCK_BORDER_COLORS: Record<string, string> = {
  hero: "border-blue-500",
  features: "border-emerald-500",
  stats: "border-violet-500",
  text: "border-slate-500",
  faq: "border-amber-500",
  contact: "border-rose-500",
  plans: "border-cyan-500",
  cta: "border-orange-500",
  app_header: "border-blue-500",
  app_onboarding: "border-emerald-500",
  app_usage_widget: "border-violet-500",
  app_quick_actions: "border-cyan-500",
  app_promotion: "border-orange-500",
  app_profile_sections: "border-rose-500",
  app_notifications: "border-amber-500",
  app_security: "border-slate-500",
};

const WEBSITE_BLOCK_TYPES = [
  { type: "hero", label: "Hero", icon: Layout, description: "Banner with title & CTA", color: "bg-blue-500" },
  { type: "features", label: "Features", icon: Star, description: "Feature grid layout", color: "bg-emerald-500" },
  { type: "stats", label: "Stats", icon: BarChart3, description: "Key metrics display", color: "bg-violet-500" },
  { type: "text", label: "Text", icon: Type, description: "Rich text section", color: "bg-slate-500" },
  { type: "faq", label: "FAQ", icon: HelpCircle, description: "Questions & answers", color: "bg-amber-500" },
  { type: "contact", label: "Contact", icon: Mail, description: "Contact details & form", color: "bg-rose-500" },
  { type: "plans", label: "Plans", icon: CreditCard, description: "Pricing plans grid", color: "bg-cyan-500" },
  { type: "cta", label: "CTA", icon: Megaphone, description: "Call to action banner", color: "bg-orange-500" },
];

const APP_BLOCK_TYPES = [
  { type: "app_header", label: "Header", icon: Layout, description: "App header greeting", color: "bg-blue-500" },
  { type: "app_onboarding", label: "Onboarding", icon: Navigation, description: "Setup screens", color: "bg-emerald-500" },
  { type: "app_usage_widget", label: "Usage", icon: BarChart3, description: "Data usage display", color: "bg-violet-500" },
  { type: "app_quick_actions", label: "Actions", icon: Zap, description: "Action buttons", color: "bg-cyan-500" },
  { type: "app_promotion", label: "Promo", icon: Megaphone, description: "Promo banner", color: "bg-orange-500" },
  { type: "app_profile_sections", label: "Profile", icon: Users, description: "Profile sections", color: "bg-rose-500" },
  { type: "app_notifications", label: "Alerts", icon: Bell, description: "Notification templates", color: "bg-amber-500" },
  { type: "app_security", label: "Security", icon: Shield, description: "Security options", color: "bg-slate-500" },
];

function generateId() {
  return Math.random().toString(36).substring(2, 10);
}

function getDefaultBlockData(type: string): any {
  const defaults: Record<string, any> = {
    hero: { title: "Welcome to Our Network", subtitle: "Fast, reliable mobile service", ctaText: "Get Started", ctaLink: "/plans", bgColor: "#1e40af", padding: "lg", textAlign: "center" },
    features: { title: "Why Choose Us", items: ["Nationwide 5G Coverage", "No Hidden Fees", "24/7 Support"], columns: "3", padding: "md" },
    stats: { items: [{ label: "Customers", value: "50K+" }, { label: "Countries", value: "5" }, { label: "Uptime", value: "99.9%" }], bgColor: "#f8fafc", padding: "md" },
    text: { title: "About Us", body: "We are a next-generation mobile virtual network operator.", padding: "md", textAlign: "left" },
    faq: { title: "Frequently Asked Questions", items: [{ q: "How do I activate my SIM?", a: "Insert your SIM and follow the instructions." }], padding: "md" },
    contact: { title: "Get In Touch", email: "support@mvno.com", phone: "+44 800 123 4567", address: "London, UK", showContactForm: true, padding: "md" },
    plans: { title: "Choose Your Plan", subtitle: "Simple, transparent pricing", showPlansGrid: true, footnote: "All plans include free EU roaming.", padding: "md" },
    cta: { title: "Ready to Switch?", subtitle: "Join thousands of happy customers", ctaText: "Sign Up Now", ctaLink: "/register", bgColor: "#7c3aed", padding: "lg", textAlign: "center" },
    app_header: { title: "Hi, {{firstName}}", showAvatar: true },
    app_onboarding: { screens: [{ title: "Welcome", subtitle: "Get started with your mobile service" }, { title: "Choose a Plan", subtitle: "Pick the perfect plan" }, { title: "Activate", subtitle: "Your SIM is ready" }] },
    app_usage_widget: { showUsageWidget: true, dataLabel: "Data Usage", unit: "GB" },
    app_quick_actions: { actions: ["Top Up", "View Plans", "Support", "Refer a Friend"] },
    app_promotion: { title: "Upgrade to Premium", subtitle: "Get unlimited data for $34.99/mo", ctaText: "Upgrade Now" },
    app_profile_sections: { sections: ["Personal Details", "Billing Info", "Notification Preferences", "Security Settings"], showAvatarUpload: true },
    app_notifications: { templates: [{ trigger: "payment_success", title: "Payment Received", body: "Your payment of {{amount}} has been processed." }] },
    app_security: { options: ["Change Password", "Two-Factor Authentication", "Biometric Login", "Active Sessions"] },
  };
  return defaults[type] || {};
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

function getBlockInfo(type: string, channel: string) {
  const allTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;
  return allTypes.find((t) => t.type === type) || { type, label: type, icon: Layout, description: "", color: "bg-slate-500" };
}

const PADDING_OPTIONS = [
  { value: "none", label: "None" },
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
  { value: "xl", label: "Extra Large" },
];

const PADDING_CLASSES: Record<string, string> = {
  none: "p-0",
  sm: "p-3",
  md: "p-6",
  lg: "p-10",
  xl: "p-16",
};

function StyleControls({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const showBgColor = ["hero", "cta", "stats"].includes(block.type);
  const showTextAlign = ["hero", "cta", "text", "plans", "faq"].includes(block.type);
  const showPadding = !block.type.startsWith("app_");

  if (!showBgColor && !showTextAlign && !showPadding) return null;

  return (
    <div className="space-y-3 pt-3 border-t">
      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
        <Palette className="w-3 h-3" />Design
      </p>
      {showBgColor && (
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Background Color</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={block.bgColor || "#1e40af"}
              onChange={(e) => onChange({ ...block, bgColor: e.target.value })}
              className="w-8 h-8 rounded-md cursor-pointer border border-border shrink-0"
            />
            <Input
              value={block.bgColor || "#1e40af"}
              onChange={(e) => onChange({ ...block, bgColor: e.target.value })}
              className="flex-1 font-mono text-xs"
            />
          </div>
        </div>
      )}
      {showTextAlign && (
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Text Alignment</Label>
          <div className="flex gap-1">
            {[
              { value: "left", icon: AlignLeft },
              { value: "center", icon: AlignCenter },
              { value: "right", icon: AlignRight },
            ].map(({ value, icon: Icon }) => (
              <Button
                key={value}
                variant={(block.textAlign || "center") === value ? "default" : "outline"}
                size="icon"
                onClick={() => onChange({ ...block, textAlign: value })}
                className="h-8 w-8"
              >
                <Icon className="w-3.5 h-3.5" />
              </Button>
            ))}
          </div>
        </div>
      )}
      {showPadding && (
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Spacing</Label>
          <Select value={block.padding || "md"} onValueChange={(v) => onChange({ ...block, padding: v })}>
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PADDING_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}

function HeroEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Headline</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} data-testid="input-hero-title" placeholder="Main headline" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Subheading</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} data-testid="input-hero-subtitle" placeholder="Supporting text" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Button Text</Label>
          <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} placeholder="Get Started" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Button Link</Label>
          <Input value={block.ctaLink || ""} onChange={(e) => onChange({ ...block, ctaLink: e.target.value })} placeholder="/plans" />
        </div>
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function FeaturesEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: string[] = block.items || [];
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Section Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Columns</Label>
        <Select value={block.columns || "3"} onValueChange={(v) => onChange({ ...block, columns: v })}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2 Columns</SelectItem>
            <SelectItem value="3">3 Columns</SelectItem>
            <SelectItem value="4">4 Columns</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Features</Label>
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5 group">
            <span className="text-[10px] text-muted-foreground w-4 text-right shrink-0">{i + 1}</span>
            <Input value={item} onChange={(e) => { const n = [...items]; n[i] = e.target.value; onChange({ ...block, items: n }); }} className="flex-1 h-8 text-sm" data-testid={`input-feature-${i}`} />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })} className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0">
              <X className="w-3 h-3" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, items: [...items, "New Feature"] })} data-testid="button-add-feature">
          <Plus className="w-3 h-3 mr-1" />Add
        </Button>
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function StatsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: { label: string; value: string }[] = block.items || [];
  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Metrics</Label>
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5 group">
            <Input value={item.value} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], value: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Value" className="w-20 h-8 text-sm font-bold" />
            <Input value={item.label} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], label: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Label" className="flex-1 h-8 text-sm" />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })} className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0">
              <X className="w-3 h-3" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, items: [...items, { label: "Label", value: "0" }] })}>
          <Plus className="w-3 h-3 mr-1" />Add Metric
        </Button>
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function TextEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Body</Label>
        <Textarea value={block.body || ""} onChange={(e) => onChange({ ...block, body: e.target.value })} className="min-h-[100px] resize-y text-sm" />
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function FaqEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: { q: string; a: string }[] = block.items || [];
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Section Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div className="space-y-2">
        <Label className="text-xs text-muted-foreground">Questions</Label>
        {items.map((item, i) => (
          <div key={i} className="border rounded-md p-2.5 space-y-1.5 bg-muted/20">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-muted-foreground">Q{i + 1}</span>
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })} className="h-5 w-5">
                <X className="w-3 h-3" />
              </Button>
            </div>
            <Input value={item.q} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], q: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Question" className="h-8 text-sm" />
            <Textarea value={item.a} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], a: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Answer" className="min-h-[50px] resize-y text-sm" />
          </div>
        ))}
        <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, items: [...items, { q: "New Question?", a: "Answer here." }] })}>
          <Plus className="w-3 h-3 mr-1" />Add Question
        </Button>
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function ContactEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Email</Label>
          <Input value={block.email || ""} onChange={(e) => onChange({ ...block, email: e.target.value })} className="h-8 text-sm" />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Phone</Label>
          <Input value={block.phone || ""} onChange={(e) => onChange({ ...block, phone: e.target.value })} className="h-8 text-sm" />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Address</Label>
        <Input value={block.address || ""} onChange={(e) => onChange({ ...block, address: e.target.value })} />
      </div>
      <div className="flex items-center justify-between py-1">
        <Label className="text-xs">Show Contact Form</Label>
        <Switch checked={block.showContactForm || false} onCheckedChange={(v) => onChange({ ...block, showContactForm: v })} />
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function PlansEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Footnote</Label>
        <Input value={block.footnote || ""} onChange={(e) => onChange({ ...block, footnote: e.target.value })} />
      </div>
      <div className="flex items-center justify-between py-1">
        <Label className="text-xs">Dynamic Plans Grid</Label>
        <Switch checked={block.showPlansGrid !== false} onCheckedChange={(v) => onChange({ ...block, showPlansGrid: v })} />
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function CtaEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Headline</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} data-testid="input-cta-title" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Description</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} data-testid="input-cta-subtitle" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Button Text</Label>
          <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground mb-1 block">Button Link</Label>
          <Input value={block.ctaLink || ""} onChange={(e) => onChange({ ...block, ctaLink: e.target.value })} />
        </div>
      </div>
      <StyleControls block={block} onChange={onChange} />
    </div>
  );
}

function AppHeaderEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Greeting Text</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
        <p className="text-[10px] text-muted-foreground mt-1">Use {"{{firstName}}"} to personalize</p>
      </div>
      <div className="flex items-center justify-between py-1">
        <Label className="text-xs">Show Avatar</Label>
        <Switch checked={block.showAvatar !== false} onCheckedChange={(v) => onChange({ ...block, showAvatar: v })} />
      </div>
    </div>
  );
}

function AppOnboardingEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const screens: { title: string; subtitle: string }[] = block.screens || [];
  return (
    <div className="space-y-3">
      <Label className="text-xs text-muted-foreground">Onboarding Screens</Label>
      {screens.map((screen, i) => (
        <div key={i} className="border rounded-md p-2.5 space-y-1.5 bg-muted/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-muted-foreground">Screen {i + 1}</span>
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, screens: screens.filter((_, j) => j !== i) })} className="h-5 w-5">
              <X className="w-3 h-3" />
            </Button>
          </div>
          <Input value={screen.title} onChange={(e) => { const n = [...screens]; n[i] = { ...n[i], title: e.target.value }; onChange({ ...block, screens: n }); }} placeholder="Title" className="h-8 text-sm" />
          <Input value={screen.subtitle} onChange={(e) => { const n = [...screens]; n[i] = { ...n[i], subtitle: e.target.value }; onChange({ ...block, screens: n }); }} placeholder="Description" className="h-8 text-sm" />
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, screens: [...screens, { title: "New Screen", subtitle: "Description" }] })}>
        <Plus className="w-3 h-3 mr-1" />Add Screen
      </Button>
    </div>
  );
}

function AppUsageEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Label</Label>
        <Input value={block.dataLabel || ""} onChange={(e) => onChange({ ...block, dataLabel: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Unit</Label>
        <Input value={block.unit || ""} onChange={(e) => onChange({ ...block, unit: e.target.value })} placeholder="GB, MB" />
      </div>
    </div>
  );
}

function AppQuickActionsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const actions: string[] = block.actions || [];
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Action Buttons</Label>
      {actions.map((action, i) => (
        <div key={i} className="flex items-center gap-1.5 group">
          <Input value={action} onChange={(e) => { const n = [...actions]; n[i] = e.target.value; onChange({ ...block, actions: n }); }} className="flex-1 h-8 text-sm" />
          <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, actions: actions.filter((_, j) => j !== i) })} className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0">
            <X className="w-3 h-3" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, actions: [...actions, "New Action"] })}>
        <Plus className="w-3 h-3 mr-1" />Add Action
      </Button>
    </div>
  );
}

function AppPromotionEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground mb-1 block">Button Text</Label>
        <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} />
      </div>
    </div>
  );
}

function AppProfileEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const sections: string[] = block.sections || [];
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between py-1">
        <Label className="text-xs">Avatar Upload</Label>
        <Switch checked={block.showAvatarUpload || false} onCheckedChange={(v) => onChange({ ...block, showAvatarUpload: v })} />
      </div>
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Menu Sections</Label>
        {sections.map((section, i) => (
          <div key={i} className="flex items-center gap-1.5 group">
            <Input value={section} onChange={(e) => { const n = [...sections]; n[i] = e.target.value; onChange({ ...block, sections: n }); }} className="flex-1 h-8 text-sm" />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, sections: sections.filter((_, j) => j !== i) })} className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0">
              <X className="w-3 h-3" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, sections: [...sections, "New Section"] })}>
          <Plus className="w-3 h-3 mr-1" />Add Section
        </Button>
      </div>
    </div>
  );
}

function AppNotificationsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const templates: { trigger: string; title: string; body: string }[] = block.templates || [];
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Notification Templates</Label>
      {templates.map((t, i) => (
        <div key={i} className="border rounded-md p-2.5 space-y-1.5 bg-muted/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-medium text-muted-foreground">Template {i + 1}</span>
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, templates: templates.filter((_, j) => j !== i) })} className="h-5 w-5">
              <X className="w-3 h-3" />
            </Button>
          </div>
          <Input value={t.trigger} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], trigger: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Trigger event" className="h-8 text-sm font-mono" />
          <Input value={t.title} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], title: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Title" className="h-8 text-sm" />
          <Textarea value={t.body} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], body: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Body" className="min-h-[40px] resize-y text-sm" />
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, templates: [...templates, { trigger: "event", title: "Title", body: "Body" }] })}>
        <Plus className="w-3 h-3 mr-1" />Add Template
      </Button>
    </div>
  );
}

function AppSecurityEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const options: string[] = block.options || [];
  return (
    <div className="space-y-2">
      <Label className="text-xs text-muted-foreground">Security Options</Label>
      {options.map((opt, i) => (
        <div key={i} className="flex items-center gap-1.5 group">
          <Input value={opt} onChange={(e) => { const n = [...options]; n[i] = e.target.value; onChange({ ...block, options: n }); }} className="flex-1 h-8 text-sm" />
          <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, options: options.filter((_, j) => j !== i) })} className="h-6 w-6 opacity-0 group-hover:opacity-100 shrink-0">
            <X className="w-3 h-3" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={() => onChange({ ...block, options: [...options, "New Option"] })}>
        <Plus className="w-3 h-3 mr-1" />Add Option
      </Button>
    </div>
  );
}

function getBlockEditor(block: ContentBlock, onChange: (b: ContentBlock) => void) {
  const editors: Record<string, any> = {
    hero: HeroEditor, features: FeaturesEditor, stats: StatsEditor, text: TextEditor,
    faq: FaqEditor, contact: ContactEditor, plans: PlansEditor, cta: CtaEditor,
    app_header: AppHeaderEditor, app_onboarding: AppOnboardingEditor,
    app_usage_widget: AppUsageEditor, app_quick_actions: AppQuickActionsEditor,
    app_promotion: AppPromotionEditor, app_profile_sections: AppProfileEditor,
    app_notifications: AppNotificationsEditor, app_security: AppSecurityEditor,
  };
  const Editor = editors[block.type];
  if (!Editor) return <p className="text-sm text-muted-foreground">Unknown: {block.type}</p>;
  return <Editor block={block} onChange={onChange} />;
}

function CanvasBlockPreview({ block, isSelected, onClick, onInlineEdit, channel }: {
  block: ContentBlock;
  isSelected: boolean;
  onClick: () => void;
  onInlineEdit: (field: string, value: string) => void;
  channel: string;
}) {
  const info = getBlockInfo(block.type, channel);
  const borderColor = BLOCK_BORDER_COLORS[block.type] || "border-slate-500";
  const padding = PADDING_CLASSES[block.padding || "md"] || "p-6";

  const handleTextEdit = (field: string) => (e: React.FocusEvent<HTMLElement>) => {
    const newValue = e.currentTarget.textContent || "";
    if (newValue !== (block[field] || "")) {
      onInlineEdit(field, newValue);
    }
  };

  const editableClass = isSelected ? " outline-none focus:ring-1 focus:ring-primary/40 rounded px-0.5 -mx-0.5 cursor-text" : "";

  const editableProps = (field: string) => ({
    contentEditable: isSelected,
    suppressContentEditableWarning: true,
    onBlur: handleTextEdit(field),
  });

  if (block.type === "hero") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={`${padding} text-center text-white`} style={{ backgroundColor: block.bgColor || "#1e40af", textAlign: (block.textAlign as any) || "center" }}>
          <h1 className={`text-2xl font-bold mb-2${editableClass}`} {...editableProps("title")}>{block.title || "Hero Title"}</h1>
          <p className={`text-sm opacity-90 mb-4${editableClass}`} {...editableProps("subtitle")}>{block.subtitle}</p>
          {block.ctaText && (
            <span className="inline-block bg-white/95 text-black px-5 py-2 rounded-md text-sm font-medium">{block.ctaText}</span>
          )}
        </div>
      </div>
    );
  }

  if (block.type === "features") {
    const cols = block.columns === "4" ? "grid-cols-4" : block.columns === "2" ? "grid-cols-2" : "grid-cols-3";
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={padding}>
          {block.title && <h2 className={`text-lg font-semibold mb-4 text-center${editableClass}`} {...editableProps("title")}>{block.title}</h2>}
          <div className={`grid ${cols} gap-3`}>
            {(block.items || []).map((item: string, i: number) => (
              <div key={i} className="flex items-center gap-2 p-3 rounded-md bg-muted/30">
                <Sparkles className="w-4 h-4 text-primary shrink-0" />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (block.type === "stats") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={`${padding} bg-muted/20`} style={block.bgColor ? { backgroundColor: block.bgColor } : undefined}>
          <div className="flex justify-around gap-4 flex-wrap">
            {(block.items || []).map((item: any, i: number) => (
              <div key={i} className="text-center">
                <p className="text-2xl font-bold">{item.value}</p>
                <p className="text-xs text-muted-foreground">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (block.type === "text") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={padding} style={{ textAlign: (block.textAlign as any) || "left" }}>
          {block.title && <h2 className={`text-lg font-semibold mb-2${editableClass}`} {...editableProps("title")}>{block.title}</h2>}
          {block.body && <p className={`text-sm text-muted-foreground leading-relaxed${editableClass}`} {...editableProps("body")}>{block.body}</p>}
        </div>
      </div>
    );
  }

  if (block.type === "faq") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={padding}>
          {block.title && <h2 className={`text-lg font-semibold mb-4${editableClass}`} {...editableProps("title")}>{block.title}</h2>}
          <div className="space-y-2">
            {(block.items || []).map((item: any, i: number) => (
              <div key={i} className="border rounded-md p-3">
                <p className="text-sm font-medium mb-1">{item.q}</p>
                <p className="text-xs text-muted-foreground">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (block.type === "contact") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={padding}>
          {block.title && <h2 className={`text-lg font-semibold mb-3${editableClass}`} {...editableProps("title")}>{block.title}</h2>}
          <div className="space-y-1 text-sm">
            {block.email && <p>{block.email}</p>}
            {block.phone && <p>{block.phone}</p>}
            {block.address && <p className="text-muted-foreground">{block.address}</p>}
          </div>
          {block.showContactForm && (
            <div className="mt-4 space-y-2">
              <div className="h-9 bg-muted rounded-md" />
              <div className="h-9 bg-muted rounded-md" />
              <div className="h-20 bg-muted rounded-md" />
              <div className="h-9 bg-primary/20 rounded-md w-28" />
            </div>
          )}
        </div>
      </div>
    );
  }

  if (block.type === "plans") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={`${padding} text-center`}>
          {block.title && <h2 className={`text-lg font-semibold mb-1${editableClass}`} {...editableProps("title")}>{block.title}</h2>}
          {block.subtitle && <p className={`text-sm text-muted-foreground mb-4${editableClass}`} {...editableProps("subtitle")}>{block.subtitle}</p>}
          {block.showPlansGrid && (
            <div className="grid grid-cols-3 gap-3">
              {["Basic", "Standard", "Premium"].map((name) => (
                <div key={name} className="border rounded-md p-4">
                  <p className="text-sm font-medium">{name}</p>
                  <p className="text-xs text-muted-foreground">from plans DB</p>
                </div>
              ))}
            </div>
          )}
          {block.footnote && <p className="text-xs text-muted-foreground mt-3">{block.footnote}</p>}
        </div>
      </div>
    );
  }

  if (block.type === "cta") {
    return (
      <div
        className={`relative group cursor-pointer transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
        onClick={onClick}
        data-testid={`canvas-block-${block.id}`}
      >
        {isSelected && (
          <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
            {info.label}
          </div>
        )}
        <div className={`${padding} text-white`} style={{ backgroundColor: block.bgColor || "#7c3aed", textAlign: (block.textAlign as any) || "center" }}>
          <h2 className={`text-xl font-bold mb-1${editableClass}`} {...editableProps("title")}>{block.title}</h2>
          <p className={`text-sm opacity-90 mb-4${editableClass}`} {...editableProps("subtitle")}>{block.subtitle}</p>
          {block.ctaText && (
            <span className="inline-block bg-white/95 text-black px-5 py-2 rounded-md text-sm font-medium">{block.ctaText}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative group cursor-pointer p-4 transition-all ${isSelected ? `ring-2 ${borderColor} ring-offset-1` : "hover:ring-1 hover:ring-muted-foreground/30"}`}
      onClick={onClick}
      data-testid={`canvas-block-${block.id}`}
    >
      {isSelected && (
        <div className={`absolute -top-3 left-3 z-10 px-2 py-0.5 rounded-t-md text-[10px] font-medium text-white ${BLOCK_COLORS[block.type]}`}>
          {info.label}
        </div>
      )}
      <p className="text-sm text-muted-foreground">{info.label} block</p>
    </div>
  );
}

function WidgetPalette({ channel, onAdd }: { channel: string; onAdd: (type: string) => void }) {
  const blockTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;
  return (
    <div className="space-y-1">
      {blockTypes.map((bt) => (
        <button
          key={bt.type}
          onClick={() => onAdd(bt.type)}
          className="flex items-center gap-2.5 w-full p-2 rounded-md text-left hover:bg-accent transition-colors"
          data-testid={`add-block-${bt.type}`}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData("block-type", bt.type);
            e.dataTransfer.effectAllowed = "copy";
          }}
        >
          <div className={`w-7 h-7 rounded-md ${bt.color} flex items-center justify-center shrink-0`}>
            <bt.icon className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium">{bt.label}</p>
            <p className="text-[10px] text-muted-foreground leading-tight truncate">{bt.description}</p>
          </div>
        </button>
      ))}
    </div>
  );
}

function BlockActionBar({ block, index, total, onMove, onDuplicate, onDelete }: {
  block: ContentBlock;
  index: number;
  total: number;
  onMove: (dir: number) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="absolute -top-3 right-3 z-10 flex items-center gap-0.5 bg-background border rounded-md shadow-sm px-1 py-0.5">
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onMove(-1); }} disabled={index === 0} data-testid={`block-move-up-${index}`}>
        <ArrowUp className="w-3 h-3" />
      </Button>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onMove(1); }} disabled={index === total - 1} data-testid={`block-move-down-${index}`}>
        <ArrowDown className="w-3 h-3" />
      </Button>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onDuplicate(); }} data-testid={`block-duplicate-${index}`}>
        <Copy className="w-3 h-3" />
      </Button>
      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); onDelete(); }} data-testid={`block-delete-${index}`}>
        <Trash2 className="w-3 h-3 text-destructive" />
      </Button>
    </div>
  );
}

function CanvasInsertLine({ onInsert, onDragDrop, channel }: {
  onInsert: (type: string) => void;
  onDragDrop: (type: string) => void;
  channel: string;
}) {
  const [showPicker, setShowPicker] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const blockTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;

  return (
    <div
      className={`relative group py-1 ${isDragOver ? "py-3" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("block-type");
        if (type) onDragDrop(type);
        setIsDragOver(false);
      }}
    >
      <div className="flex items-center gap-2">
        <div className={`flex-1 h-px transition-colors ${isDragOver ? "bg-primary h-0.5" : "bg-transparent group-hover:bg-border"}`} />
        <button
          onClick={() => setShowPicker(!showPicker)}
          className={`w-5 h-5 rounded-full border border-dashed flex items-center justify-center transition-all ${isDragOver ? "border-primary text-primary bg-primary/5 opacity-100" : "border-muted-foreground/20 text-muted-foreground/30 hover:border-primary hover:text-primary hover:bg-primary/5 opacity-0 group-hover:opacity-100 focus:opacity-100"}`}
          data-testid="button-insert-block"
        >
          <Plus className="w-2.5 h-2.5" />
        </button>
        <div className={`flex-1 h-px transition-colors ${isDragOver ? "bg-primary h-0.5" : "bg-transparent group-hover:bg-border"}`} />
      </div>
      {isDragOver && (
        <p className="text-[10px] text-primary text-center mt-1 font-medium">Drop here</p>
      )}
      {showPicker && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowPicker(false)} />
          <div className="absolute left-1/2 -translate-x-1/2 top-full mt-1 z-50 w-[280px] bg-popover border rounded-md shadow-lg p-2">
            <div className="grid grid-cols-2 gap-1">
              {blockTypes.map((bt) => (
                <button
                  key={bt.type}
                  onClick={() => { onInsert(bt.type); setShowPicker(false); }}
                  className="flex items-center gap-2 p-1.5 rounded-md text-left hover:bg-accent transition-colors"
                  data-testid={`insert-block-${bt.type}`}
                >
                  <div className={`w-6 h-6 rounded ${bt.color} flex items-center justify-center shrink-0`}>
                    <bt.icon className="w-3 h-3 text-white" />
                  </div>
                  <span className="text-xs font-medium">{bt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function VisualBlockEditor({ blocks, onChange, channel }: {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  channel: string;
}) {
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(blocks.length > 0 ? blocks[0]?.id : null);
  const [showWidgetPanel, setShowWidgetPanel] = useState(true);
  const [dragBlockIndex, setDragBlockIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || null;
  const selectedIndex = blocks.findIndex((b) => b.id === selectedBlockId);

  const handleBlockChange = useCallback((updated: ContentBlock) => {
    onChange(blocks.map((b) => (b.id === updated.id ? updated : b)));
  }, [blocks, onChange]);

  const handleInlineEdit = useCallback((blockId: string, field: string, value: string) => {
    onChange(blocks.map((b) => (b.id === blockId ? { ...b, [field]: value } : b)));
  }, [blocks, onChange]);

  const handleAddBlock = useCallback((type: string) => {
    const newBlock: ContentBlock = { id: generateId(), type, ...getDefaultBlockData(type) };
    onChange([...blocks, newBlock]);
    setSelectedBlockId(newBlock.id);
  }, [blocks, onChange]);

  const handleInsertBlock = useCallback((index: number, type: string) => {
    const newBlock: ContentBlock = { id: generateId(), type, ...getDefaultBlockData(type) };
    const newBlocks = [...blocks];
    newBlocks.splice(index, 0, newBlock);
    onChange(newBlocks);
    setSelectedBlockId(newBlock.id);
  }, [blocks, onChange]);

  const handleMove = useCallback((index: number, direction: number) => {
    const newBlocks = [...blocks];
    const target = index + direction;
    if (target < 0 || target >= newBlocks.length) return;
    [newBlocks[index], newBlocks[target]] = [newBlocks[target], newBlocks[index]];
    onChange(newBlocks);
  }, [blocks, onChange]);

  const handleDelete = useCallback((id: string) => {
    const newBlocks = blocks.filter((b) => b.id !== id);
    onChange(newBlocks);
    if (selectedBlockId === id) {
      setSelectedBlockId(newBlocks.length > 0 ? newBlocks[0].id : null);
    }
  }, [blocks, onChange, selectedBlockId]);

  const handleDuplicate = useCallback((block: ContentBlock) => {
    const dup: ContentBlock = { ...JSON.parse(JSON.stringify(block)), id: generateId() };
    const idx = blocks.findIndex((b) => b.id === block.id);
    const newBlocks = [...blocks];
    newBlocks.splice(idx + 1, 0, dup);
    onChange(newBlocks);
    setSelectedBlockId(dup.id);
  }, [blocks, onChange]);

  const handleBlockDragStart = useCallback((index: number) => {
    setDragBlockIndex(index);
  }, []);

  const handleBlockDragOver = useCallback((e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes("block-type")) return;
    setDragOverIndex(index);
  }, []);

  const handleBlockDrop = useCallback((targetIndex: number) => {
    if (dragBlockIndex === null || dragBlockIndex === targetIndex) {
      setDragBlockIndex(null);
      setDragOverIndex(null);
      return;
    }
    const newBlocks = [...blocks];
    const [moved] = newBlocks.splice(dragBlockIndex, 1);
    newBlocks.splice(targetIndex, 0, moved);
    onChange(newBlocks);
    setDragBlockIndex(null);
    setDragOverIndex(null);
  }, [dragBlockIndex, blocks, onChange]);

  const handleBlockDragEnd = useCallback(() => {
    setDragBlockIndex(null);
    setDragOverIndex(null);
  }, []);

  return (
    <div className="flex gap-0 h-full" data-testid="visual-block-editor">
      {showWidgetPanel && (
        <div className="w-[200px] shrink-0 border-r bg-muted/5 flex flex-col">
          <div className="p-3 border-b flex items-center justify-between gap-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-3 h-3" />Widgets
            </p>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowWidgetPanel(false)}>
              <PanelRightClose className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="p-2 overflow-y-auto flex-1">
            <WidgetPalette channel={channel} onAdd={handleAddBlock} />
          </div>
          <div className="p-2 border-t">
            <p className="text-[10px] text-muted-foreground text-center">Drag or click to add</p>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        {!showWidgetPanel && (
          <div className="p-1.5 border-b flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setShowWidgetPanel(true)} className="h-7 text-xs">
              <PanelRightOpen className="w-3.5 h-3.5 mr-1" />Widgets
            </Button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          <div
            className="min-h-full bg-muted/10"
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes("block-type")) {
                e.preventDefault();
              }
            }}
            onDrop={(e) => {
              const type = e.dataTransfer.getData("block-type");
              if (type) {
                handleAddBlock(type);
              }
            }}
          >
            {blocks.length === 0 ? (
              <div className="flex items-center justify-center h-full min-h-[400px]">
                <div className="text-center p-8">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-muted/50 flex items-center justify-center mb-4">
                    <Layout className="w-8 h-8 text-muted-foreground/40" />
                  </div>
                  <p className="text-sm font-medium mb-1">Start designing your page</p>
                  <p className="text-xs text-muted-foreground mb-4">
                    {showWidgetPanel ? "Drag a widget from the left panel or click one to add it" : "Open the widgets panel to start adding content"}
                  </p>
                  {!showWidgetPanel && (
                    <Button variant="outline" size="sm" onClick={() => setShowWidgetPanel(true)} data-testid="button-add-block">
                      <Plus className="w-3.5 h-3.5 mr-1.5" />Add Widget
                    </Button>
                  )}
                </div>
              </div>
            ) : (
              <div className="border-b">
                {blocks.map((block, index) => {
                  const isSelected = block.id === selectedBlockId;
                  const isDragging = dragBlockIndex === index;
                  const isDragOver = dragOverIndex === index && dragBlockIndex !== index;

                  return (
                    <div key={block.id}>
                      {index === 0 && (
                        <CanvasInsertLine
                          onInsert={(type) => handleInsertBlock(0, type)}
                          onDragDrop={(type) => handleInsertBlock(0, type)}
                          channel={channel}
                        />
                      )}
                      <div
                        className={`relative ${isDragging ? "opacity-40" : ""} ${isDragOver ? "ring-2 ring-primary ring-offset-2" : ""}`}
                        draggable
                        onDragStart={() => handleBlockDragStart(index)}
                        onDragOver={(e) => handleBlockDragOver(e, index)}
                        onDrop={() => handleBlockDrop(index)}
                        onDragEnd={handleBlockDragEnd}
                        data-testid={`block-${block.type}-${index}`}
                      >
                        {isSelected && (
                          <BlockActionBar
                            block={block}
                            index={index}
                            total={blocks.length}
                            onMove={(dir) => handleMove(index, dir)}
                            onDuplicate={() => handleDuplicate(block)}
                            onDelete={() => handleDelete(block.id)}
                          />
                        )}
                        <CanvasBlockPreview
                          block={block}
                          isSelected={isSelected}
                          onClick={() => setSelectedBlockId(block.id)}
                          onInlineEdit={(field, value) => handleInlineEdit(block.id, field, value)}
                          channel={channel}
                        />
                      </div>
                      <CanvasInsertLine
                        onInsert={(type) => handleInsertBlock(index + 1, type)}
                        onDragDrop={(type) => handleInsertBlock(index + 1, type)}
                        channel={channel}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedBlock && (
        <div className="w-[280px] shrink-0 border-l bg-background flex flex-col">
          <div className="p-3 border-b flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className={`w-6 h-6 rounded ${BLOCK_COLORS[selectedBlock.type] || "bg-slate-500"} flex items-center justify-center shrink-0`}>
                {(() => {
                  const info = getBlockInfo(selectedBlock.type, channel);
                  return <info.icon className="w-3 h-3 text-white" />;
                })()}
              </div>
              <p className="text-sm font-medium truncate">
                {getBlockInfo(selectedBlock.type, channel).label}
              </p>
            </div>
            <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => setSelectedBlockId(null)}>
              <X className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {getBlockEditor(selectedBlock, handleBlockChange)}
          </div>
        </div>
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
      {blocks.map((block) => {
        const padding = PADDING_CLASSES[block.padding || "md"] || "p-6";
        if (block.type === "hero") {
          return (
            <div key={block.id} className={`${padding} text-center text-white`} style={{ backgroundColor: block.bgColor || "#1e40af", textAlign: (block.textAlign as any) || "center" }}>
              <h1 className="text-2xl font-bold mb-2">{block.title || "Hero Title"}</h1>
              <p className="text-sm opacity-90 mb-4">{block.subtitle}</p>
              {block.ctaText && <span className="inline-block bg-white text-black px-4 py-1.5 rounded-md text-sm font-medium">{block.ctaText}</span>}
            </div>
          );
        }
        if (block.type === "features") {
          const cols = block.columns === "4" ? "grid-cols-4" : block.columns === "2" ? "grid-cols-2" : "grid-cols-3";
          return (
            <div key={block.id} className={padding}>
              {block.title && <h2 className="text-lg font-semibold mb-4 text-center">{block.title}</h2>}
              <div className={`grid ${cols} gap-3`}>
                {(block.items || []).map((item: string, i: number) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-muted/30">
                    <Sparkles className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-sm">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        }
        if (block.type === "stats") {
          return (
            <div key={block.id} className={`${padding} bg-muted/20`} style={block.bgColor ? { backgroundColor: block.bgColor } : undefined}>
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
        }
        if (block.type === "text") {
          return (
            <div key={block.id} className={padding} style={{ textAlign: (block.textAlign as any) || "left" }}>
              {block.title && <h2 className="text-lg font-semibold mb-2">{block.title}</h2>}
              {block.body && <p className="text-sm text-muted-foreground leading-relaxed">{block.body}</p>}
              {block.lastUpdated && <p className="text-xs text-muted-foreground mt-2">Last updated: {block.lastUpdated}</p>}
            </div>
          );
        }
        if (block.type === "faq") {
          return (
            <div key={block.id} className={padding}>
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
        }
        if (block.type === "contact") {
          return (
            <div key={block.id} className={padding}>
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
        }
        if (block.type === "plans") {
          return (
            <div key={block.id} className={`${padding} text-center`}>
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
        }
        if (block.type === "cta") {
          return (
            <div key={block.id} className={`${padding} text-white`} style={{ backgroundColor: block.bgColor || "#7c3aed", textAlign: (block.textAlign as any) || "center" }}>
              <h2 className="text-lg font-bold mb-1">{block.title}</h2>
              <p className="text-sm opacity-90 mb-3">{block.subtitle}</p>
              {block.ctaText && <span className="inline-block bg-white text-black px-4 py-1.5 rounded-md text-sm font-medium">{block.ctaText}</span>}
            </div>
          );
        }
        return <div key={block.id} className="p-4 text-sm text-muted-foreground">Unknown: {block.type}</div>;
      })}
    </div>
  );
}