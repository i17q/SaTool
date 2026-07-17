import MaintenanceManager from "@/components/admin/MaintenanceManager";
import { Shield } from "lucide-react";

export default function AdminMaintenancePage() {
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-8 h-8 text-red-400" />
        <h1 className="text-3xl font-bold">⚙️ إدارة الصيانة</h1>
      </div>
      
      <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-6">
        <p className="text-red-400 text-sm flex items-center gap-2">
          ⚠️ تحكم في حالة الصيانة للموقع والأقسام المختلفة
        </p>
      </div>
      
      <MaintenanceManager />
    </div>
  );
}