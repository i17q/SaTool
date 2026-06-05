import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import PointsSystem from "@/components/PointsSystem";

export default function PointsPage() {
  const { user } = useAuth();
  const [currentPoints, setCurrentPoints] = useState(0);

  useEffect(() => {
    const loadPoints = () => {
      if (user) {
        const points = localStorage.getItem(`user_points_${user.id}`);
        if (points) {
          setCurrentPoints(parseInt(points));
        } else {
          setCurrentPoints(user.points || 0);
        }
      }
    };
    
    loadPoints();
    const interval = setInterval(loadPoints, 1000);
    return () => clearInterval(interval);
  }, [user]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold">نظام النقاط والإنجازات</h1>
        <p className="text-muted-foreground mt-2">تعلم، اكتسب نقاط، وارتق في المستويات</p>
        {user && (
          <div className="mt-4 inline-flex items-center gap-2 bg-primary/20 border border-primary/30 rounded-full px-6 py-2">
            <span className="text-2xl font-bold text-primary">{currentPoints}</span>
            <span className="text-muted-foreground">نقطة</span>
          </div>
        )}
      </div>
      <PointsSystem />
    </div>
  );
}