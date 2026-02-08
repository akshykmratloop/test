import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ChevronUp, ChevronDown, Trash2, Plus, GripVertical,
  Image, Type, BarChart3, HelpCircle, Mail, CreditCard,
  Megaphone, Layout, Sparkles, Star, Smartphone,
  Bell, Users, Shield, Navigation, Zap, X
} from "lucide-react";
import type { CmsPage } from "@shared/schema";

export interface ContentBlock {
  id: string;
  type: string;
  [key: string]: any;
}

const WEBSITE_BLOCK_TYPES = [
  { type: "hero", label: "Hero Section", icon: Layout, description: "Main banner with title, subtitle, and CTA" },
  { type: "features", label: "Features", icon: Star, description: "Grid of feature items" },
  { type: "stats", label: "Statistics", icon: BarChart3, description: "Key metrics display" },
  { type: "text", label: "Text Section", icon: Type, description: "Rich text content block" },
  { type: "faq", label: "FAQ", icon: HelpCircle, description: "Frequently asked questions" },
  { type: "contact", label: "Contact", icon: Mail, description: "Contact information and form" },
  { type: "plans", label: "Plans Grid", icon: CreditCard, description: "Dynamic pricing plans" },
  { type: "cta", label: "Call to Action", icon: Megaphone, description: "Promotional CTA banner" },
];

const APP_BLOCK_TYPES = [
  { type: "app_header", label: "Header", icon: Layout, description: "App screen header" },
  { type: "app_onboarding", label: "Onboarding Screens", icon: Navigation, description: "Welcome/setup screens" },
  { type: "app_usage_widget", label: "Usage Widget", icon: BarChart3, description: "Data usage display" },
  { type: "app_quick_actions", label: "Quick Actions", icon: Zap, description: "Action buttons grid" },
  { type: "app_promotion", label: "Promotion Banner", icon: Megaphone, description: "Promotional content" },
  { type: "app_profile_sections", label: "Profile Sections", icon: Users, description: "Profile menu items" },
  { type: "app_notifications", label: "Notification Templates", icon: Bell, description: "Push notification templates" },
  { type: "app_security", label: "Security Settings", icon: Shield, description: "Security options" },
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

function BlockWrapper({ block, index, total, onMove, onDelete, children, label, icon: Icon }: {
  block: ContentBlock; index: number; total: number;
  onMove: (from: number, dir: number) => void;
  onDelete: (id: string) => void;
  children: React.ReactNode;
  label: string;
  icon: any;
}) {
  return (
    <Card data-testid={`block-${block.type}-${index}`}>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
          <Icon className="w-4 h-4 shrink-0" />
          <span className="text-sm font-medium truncate">{label}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon" onClick={() => onMove(index, -1)} disabled={index === 0} data-testid={`block-move-up-${index}`}>
            <ChevronUp className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onMove(index, 1)} disabled={index === total - 1} data-testid={`block-move-down-${index}`}>
            <ChevronDown className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(block.id)} data-testid={`block-delete-${index}`}>
            <Trash2 className="w-4 h-4 text-destructive" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function HeroBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} data-testid="input-hero-title" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} data-testid="input-hero-subtitle" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">CTA Button Text</Label>
          <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">CTA Link</Label>
          <Input value={block.ctaLink || ""} onChange={(e) => onChange({ ...block, ctaLink: e.target.value })} />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Background Color</Label>
        <div className="flex items-center gap-2">
          <input type="color" value={block.bgColor || "#1e40af"} onChange={(e) => onChange({ ...block, bgColor: e.target.value })} className="w-8 h-8 rounded cursor-pointer border-0" />
          <Input value={block.bgColor || "#1e40af"} onChange={(e) => onChange({ ...block, bgColor: e.target.value })} className="flex-1" />
        </div>
      </div>
    </div>
  );
}

function FeaturesBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: string[] = block.items || [];
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Section Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Features</Label>
        <div className="space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input value={item} onChange={(e) => { const newItems = [...items]; newItems[i] = e.target.value; onChange({ ...block, items: newItems }); }} data-testid={`input-feature-${i}`} />
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={() => onChange({ ...block, items: [...items, "New Feature"] })} data-testid="button-add-feature">
            <Plus className="w-4 h-4 mr-1" />Add Feature
          </Button>
        </div>
      </div>
    </div>
  );
}

function StatsBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: { label: string; value: string }[] = block.items || [];
  return (
    <div className="space-y-3">
      <Label className="text-xs text-muted-foreground">Statistics</Label>
      <div className="space-y-2">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <Input value={item.value} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], value: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Value" className="w-24" />
            <Input value={item.label} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], label: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Label" className="flex-1" />
            <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => onChange({ ...block, items: [...items, { label: "Label", value: "0" }] })}>
          <Plus className="w-4 h-4 mr-1" />Add Stat
        </Button>
      </div>
    </div>
  );
}

function TextBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Body</Label>
        <Textarea value={block.body || ""} onChange={(e) => onChange({ ...block, body: e.target.value })} className="min-h-[100px]" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Last Updated Date (optional)</Label>
        <Input value={block.lastUpdated || ""} onChange={(e) => onChange({ ...block, lastUpdated: e.target.value })} placeholder="e.g., 2026-01-01" />
      </div>
    </div>
  );
}

function FaqBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const items: { q: string; a: string }[] = block.items || [];
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Section Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <Card key={i}>
            <CardContent className="p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label className="text-xs text-muted-foreground">Question {i + 1}</Label>
                <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, items: items.filter((_, j) => j !== i) })}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <Input value={item.q} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], q: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Question" />
              <Textarea value={item.a} onChange={(e) => { const n = [...items]; n[i] = { ...n[i], a: e.target.value }; onChange({ ...block, items: n }); }} placeholder="Answer" className="min-h-[60px]" />
            </CardContent>
          </Card>
        ))}
        <Button variant="outline" size="sm" onClick={() => onChange({ ...block, items: [...items, { q: "New Question?", a: "Answer here." }] })}>
          <Plus className="w-4 h-4 mr-1" />Add Question
        </Button>
      </div>
    </div>
  );
}

function ContactBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Email</Label>
          <Input value={block.email || ""} onChange={(e) => onChange({ ...block, email: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Phone</Label>
          <Input value={block.phone || ""} onChange={(e) => onChange({ ...block, phone: e.target.value })} />
        </div>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Address</Label>
        <Input value={block.address || ""} onChange={(e) => onChange({ ...block, address: e.target.value })} />
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={block.showContactForm || false} onCheckedChange={(v) => onChange({ ...block, showContactForm: v })} />
        <Label className="text-sm">Show Contact Form</Label>
      </div>
    </div>
  );
}

function PlansBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Footnote</Label>
        <Input value={block.footnote || ""} onChange={(e) => onChange({ ...block, footnote: e.target.value })} />
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={block.showPlansGrid !== false} onCheckedChange={(v) => onChange({ ...block, showPlansGrid: v })} />
        <Label className="text-sm">Show Dynamic Plans Grid</Label>
      </div>
    </div>
  );
}

function CtaBlockEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Button Text</Label>
          <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} />
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Button Link</Label>
          <Input value={block.ctaLink || ""} onChange={(e) => onChange({ ...block, ctaLink: e.target.value })} />
        </div>
      </div>
    </div>
  );
}

function AppHeaderEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Greeting Text</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} placeholder='e.g., Hi, {{firstName}}' />
      </div>
      <div className="flex items-center gap-2">
        <Switch checked={block.showAvatar !== false} onCheckedChange={(v) => onChange({ ...block, showAvatar: v })} />
        <Label className="text-sm">Show User Avatar</Label>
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
        <Card key={i}>
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline" className="text-xs">Screen {i + 1}</Badge>
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, screens: screens.filter((_, j) => j !== i) })}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <Input value={screen.title} onChange={(e) => { const n = [...screens]; n[i] = { ...n[i], title: e.target.value }; onChange({ ...block, screens: n }); }} placeholder="Screen title" />
            <Input value={screen.subtitle} onChange={(e) => { const n = [...screens]; n[i] = { ...n[i], subtitle: e.target.value }; onChange({ ...block, screens: n }); }} placeholder="Screen subtitle" />
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, screens: [...screens, { title: "New Screen", subtitle: "Description" }] })}>
        <Plus className="w-4 h-4 mr-1" />Add Screen
      </Button>
    </div>
  );
}

function AppQuickActionsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const actions: string[] = block.actions || [];
  return (
    <div className="space-y-3">
      <Label className="text-xs text-muted-foreground">Quick Action Buttons</Label>
      {actions.map((action, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={action} onChange={(e) => { const n = [...actions]; n[i] = e.target.value; onChange({ ...block, actions: n }); }} />
          <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, actions: actions.filter((_, j) => j !== i) })}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, actions: [...actions, "New Action"] })}>
        <Plus className="w-4 h-4 mr-1" />Add Action
      </Button>
    </div>
  );
}

function AppPromotionEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Title</Label>
        <Input value={block.title || ""} onChange={(e) => onChange({ ...block, title: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Subtitle</Label>
        <Input value={block.subtitle || ""} onChange={(e) => onChange({ ...block, subtitle: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Button Text</Label>
        <Input value={block.ctaText || ""} onChange={(e) => onChange({ ...block, ctaText: e.target.value })} />
      </div>
    </div>
  );
}

function AppProfileEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const sections: string[] = block.sections || [];
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Switch checked={block.showAvatarUpload || false} onCheckedChange={(v) => onChange({ ...block, showAvatarUpload: v })} />
        <Label className="text-sm">Show Avatar Upload</Label>
      </div>
      <Label className="text-xs text-muted-foreground">Profile Sections</Label>
      {sections.map((section, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={section} onChange={(e) => { const n = [...sections]; n[i] = e.target.value; onChange({ ...block, sections: n }); }} />
          <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, sections: sections.filter((_, j) => j !== i) })}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, sections: [...sections, "New Section"] })}>
        <Plus className="w-4 h-4 mr-1" />Add Section
      </Button>
    </div>
  );
}

function AppNotificationsEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const templates: { trigger: string; title: string; body: string }[] = block.templates || [];
  return (
    <div className="space-y-3">
      <Label className="text-xs text-muted-foreground">Notification Templates</Label>
      {templates.map((t, i) => (
        <Card key={i}>
          <CardContent className="p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Badge variant="outline" className="text-xs">Template {i + 1}</Badge>
              <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, templates: templates.filter((_, j) => j !== i) })}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <Input value={t.trigger} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], trigger: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Trigger (e.g., payment_success)" />
            <Input value={t.title} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], title: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Notification title" />
            <Textarea value={t.body} onChange={(e) => { const n = [...templates]; n[i] = { ...n[i], body: e.target.value }; onChange({ ...block, templates: n }); }} placeholder="Notification body" className="min-h-[60px]" />
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, templates: [...templates, { trigger: "event_name", title: "New Notification", body: "Template body text." }] })}>
        <Plus className="w-4 h-4 mr-1" />Add Template
      </Button>
    </div>
  );
}

function AppSecurityEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  const options: string[] = block.options || [];
  return (
    <div className="space-y-3">
      <Label className="text-xs text-muted-foreground">Security Options</Label>
      {options.map((opt, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={opt} onChange={(e) => { const n = [...options]; n[i] = e.target.value; onChange({ ...block, options: n }); }} />
          <Button variant="ghost" size="icon" onClick={() => onChange({ ...block, options: options.filter((_, j) => j !== i) })}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => onChange({ ...block, options: [...options, "New Option"] })}>
        <Plus className="w-4 h-4 mr-1" />Add Option
      </Button>
    </div>
  );
}

function AppUsageWidgetEditor({ block, onChange }: { block: ContentBlock; onChange: (b: ContentBlock) => void }) {
  return (
    <div className="space-y-3">
      <div>
        <Label className="text-xs text-muted-foreground">Label</Label>
        <Input value={block.dataLabel || ""} onChange={(e) => onChange({ ...block, dataLabel: e.target.value })} />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Unit</Label>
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
  return allTypes.find((t) => t.type === type) || { label: type, icon: Layout, description: "" };
}

export function VisualBlockEditor({ blocks, onChange, channel }: {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  channel: string;
}) {
  const [showAddBlock, setShowAddBlock] = useState(false);

  const handleMove = useCallback((index: number, direction: number) => {
    const newBlocks = [...blocks];
    const target = index + direction;
    if (target < 0 || target >= newBlocks.length) return;
    [newBlocks[index], newBlocks[target]] = [newBlocks[target], newBlocks[index]];
    onChange(newBlocks);
  }, [blocks, onChange]);

  const handleDelete = useCallback((id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
  }, [blocks, onChange]);

  const handleBlockChange = useCallback((updated: ContentBlock) => {
    onChange(blocks.map((b) => (b.id === updated.id ? updated : b)));
  }, [blocks, onChange]);

  const handleAddBlock = useCallback((type: string) => {
    const newBlock: ContentBlock = { id: generateId(), type, ...getDefaultBlockData(type) };
    onChange([...blocks, newBlock]);
    setShowAddBlock(false);
  }, [blocks, onChange]);

  const blockTypes = channel === "website" ? WEBSITE_BLOCK_TYPES : APP_BLOCK_TYPES;

  return (
    <div className="space-y-3" data-testid="visual-block-editor">
      {blocks.map((block, index) => {
        const info = getBlockInfo(block.type, channel);
        return (
          <BlockWrapper
            key={block.id}
            block={block}
            index={index}
            total={blocks.length}
            onMove={handleMove}
            onDelete={handleDelete}
            label={info.label}
            icon={info.icon}
          >
            {getBlockEditor(block, handleBlockChange)}
          </BlockWrapper>
        );
      })}

      {showAddBlock ? (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">Add Block</CardTitle>
              <Button variant="ghost" size="icon" onClick={() => setShowAddBlock(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {blockTypes.map((bt) => (
                <Button
                  key={bt.type}
                  variant="outline"
                  className="h-auto p-3 flex flex-col items-start gap-1 text-left"
                  onClick={() => handleAddBlock(bt.type)}
                  data-testid={`add-block-${bt.type}`}
                >
                  <div className="flex items-center gap-2">
                    <bt.icon className="w-4 h-4" />
                    <span className="text-sm font-medium">{bt.label}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{bt.description}</span>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Button variant="outline" className="w-full border-dashed" onClick={() => setShowAddBlock(true)} data-testid="button-add-block">
          <Plus className="w-4 h-4 mr-2" />
          Add Block
        </Button>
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