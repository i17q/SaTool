import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/components/Layout";
import { Link } from "wouter";
import { 
  ClipboardList, 
  CheckCircle, 
  Star, 
  Trophy, 
  Flame,
  Target,
  Rocket,
  Eye,
  Search,
  Shield,
  Code,
  MessageCircle,
  Network,
  X,
  Award
} from "lucide-react";

export default function TasksPage() {
  const { user, addPoints } = useAuth();
  const { language } = useLanguage();

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center gap-3 mb-8">
        <ClipboardList className="w-8 h-8 text-primary" />
        <h1 className="text-3xl md:text-4xl font-bold text-foreground">
          {language === 'ar' ? '📋 المهام' : '📋 Tasks'}
        </h1>
      </div>

      <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-12 text-center">
        <div className="text-6xl mb-4">🚧</div>
        <h2 className="text-2xl font-bold text-foreground mb-2">
          {language === 'ar' ? 'قيد التطوير' : 'Under Development'}
        </h2>
        <p className="text-muted-foreground">
          {language === 'ar' 
            ? 'صفحة المهام قيد التطوير حالياً، سيتم إطلاقها قريباً' 
            : 'The tasks page is currently under development, will be launched soon'}
        </p>
      </div>
    </div>
  );
}